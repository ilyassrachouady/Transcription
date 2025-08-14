import { useState, useEffect, useRef, useCallback } from 'react';

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

interface WebSocketHook {
  connectionStatus: ConnectionStatus;
  lastMessage: MessageEvent | null;
  sendMessage: (message: WebSocketMessage | ArrayBuffer) => void;
  disconnect: () => void;
  connect: () => void;
}

export const useWebSocket = (url: string): WebSocketHook => {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [lastMessage, setLastMessage] = useState<MessageEvent | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const connectionTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5; // Increased for better reliability
  const isConnectingRef = useRef(false);
  const shouldReconnectRef = useRef(true);
  const requestIdCounterRef = useRef(0); // Add request ID counter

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
      return;
    }

    if (socket?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      isConnectingRef.current = true;
      setConnectionStatus('connecting');
      
      console.log('Creating new WebSocket connection to:', url);
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';  // Optimized for audio streaming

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
      }, 3000); // Reduced timeout for faster recovery

      ws.onopen = () => {
        clearTimeout(connectionTimeout);
        if (ws.readyState === WebSocket.OPEN) {
          console.log('🌐 WebSocket connected - optimized for real-time audio');
          setConnectionStatus('connected');
          setSocket(ws);
          reconnectAttemptsRef.current = 0;
          isConnectingRef.current = false;

          // Send initial handshake with a unique request ID
          const requestId = Date.now().toString();
          try {
            ws.send(JSON.stringify({
              type: 'client_ready',
              requestId,
              timestamp: Date.now()
            }));
            console.log('Sent client_ready message');
          } catch (error) {
            console.error('Failed to send client_ready message:', error);
          }
        } else {
          console.warn('WebSocket connected but not in OPEN state');
        }
      };

      ws.onmessage = (event) => {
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

  const sendMessage = useCallback((message: WebSocketMessage | ArrayBuffer) => {
    if (!socket) {
      console.warn('No WebSocket instance available');
      return;
    }

    if (socket.readyState !== WebSocket.OPEN) {
      if (!(message instanceof ArrayBuffer)) {
        console.warn('WebSocket is not connected (state:', socket.readyState, '), message not sent:', message.type);
      }
      // Attempt to reconnect if not connected
      if (socket.readyState === WebSocket.CLOSED) {
        console.log('Attempting to reconnect before sending message...');
        connect();
      }
      return;
    }

    try {
      if (message instanceof ArrayBuffer) {
        // For audio data, send directly
        socket.send(message);
      } else {
        // For control messages, add request ID and timestamp
        const messageWithId = {
          ...message,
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
    disconnect,
    connect
  };
};