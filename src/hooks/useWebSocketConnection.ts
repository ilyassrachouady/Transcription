import { useState, useEffect, useRef, useCallback } from 'react';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

interface WebSocketHook {
  connectionStatus: ConnectionStatus;
  lastMessage: MessageEvent | null;
  sendMessage: (message: unknown) => void;
  disconnect: () => void;
}

export function useWebSocketConnection(url: string): WebSocketHook {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [lastMessage, setLastMessage] = useState<MessageEvent | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const connectionTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const isConnectingRef = useRef(false);
  const shouldReconnectRef = useRef(true);

  const cleanup = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
    }
    if (socket) {
      try {
        socket.close(1000, 'Cleanup');
      } catch (error) {
        console.error('Error closing socket:', error);
      }
    }
    setSocket(null);
    setConnectionStatus('disconnected');
    isConnectingRef.current = false;
  }, [socket]);

  const connect = useCallback(() => {
    if (isConnectingRef.current || !shouldReconnectRef.current) {
      console.log('Already connecting or reconnection disabled');
      return;
    }

    if (socket?.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    try {
      isConnectingRef.current = true;
      setConnectionStatus('connecting');
      console.log('Connecting to WebSocket...', url);
      
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';  // For audio streaming

      // Set a connection timeout
      const connectionTimeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          console.error('WebSocket connection timed out');
          ws.close();
          setConnectionStatus('disconnected');
          isConnectingRef.current = false;
          
          // Attempt immediate reconnect on timeout
          if (shouldReconnectRef.current) {
            console.log('Attempting immediate reconnect after timeout...');
            setTimeout(connect, 100);
          }
        }
      }, 3000);

      connectionTimeoutRef.current = connectionTimeout;

      ws.onopen = () => {
        clearTimeout(connectionTimeout);
        console.log('WebSocket connection established');
        
        if (ws.readyState === WebSocket.OPEN) {
          console.log('🌐 WebSocket connected - ready for audio streaming');
          setConnectionStatus('connected');
          setSocket(ws);
          reconnectAttemptsRef.current = 0;
          isConnectingRef.current = false;

          // Send initial handshake
          try {
            ws.send(JSON.stringify({
              type: 'client_ready',
              requestId: Date.now().toString(),
              timestamp: Date.now()
            }));
            console.log('Sent client_ready message');
          } catch (error) {
            console.error('Failed to send client_ready message:', error);
          }
        } else {
          console.warn('WebSocket connected but not in OPEN state:', ws.readyState);
        }
      };

      ws.onmessage = (event) => {
        console.log('Received message:', typeof event.data === 'string' ? event.data.slice(0, 100) + '...' : 'Binary data');
        setLastMessage(event);
      };

      ws.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setConnectionStatus('disconnected');
        setSocket(null);
        isConnectingRef.current = false;
        
        if (shouldReconnectRef.current && event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current++;
          const timeout = Math.min(1000 * reconnectAttemptsRef.current, 5000);
          
          console.log(`Attempting to reconnect in ${timeout}ms (attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts})`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            if (shouldReconnectRef.current) {
              connect();
            }
          }, timeout);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          console.log('Max reconnection attempts reached');
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        ws.close();
      };

    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
      setConnectionStatus('disconnected');
      isConnectingRef.current = false;
    }
  }, [url, socket]);

  const sendMessage = useCallback((message: unknown) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      console.warn('WebSocket is not connected, message not sent');
      // Attempt to reconnect if not connected
      if (!socket || socket.readyState === WebSocket.CLOSED) {
        console.log('Attempting to reconnect before sending message...');
        connect();
      }
      return;
    }

    try {
      if (message instanceof ArrayBuffer) {
        socket.send(message);
      } else {
        const messageWithId = {
          ...(typeof message === 'object' ? message : { data: message }),
          requestId: Date.now().toString(),
          timestamp: Date.now()
        };
        socket.send(JSON.stringify(messageWithId));
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      if (error instanceof Error && error.message.includes('closed')) {
        console.log('Connection was closed, attempting to reconnect...');
        connect();
      }
    }
  }, [socket, connect]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    cleanup();
  }, [cleanup]);

  useEffect(() => {
    shouldReconnectRef.current = true;
    connect();

    return () => {
      shouldReconnectRef.current = false;
      cleanup();
    };
  }, [url, connect, cleanup]);

  return {
    connectionStatus,
    lastMessage,
    sendMessage,
    disconnect
  };
}