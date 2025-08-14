import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Square, Play, Download, Globe, Zap, FileText, Hash } from 'lucide-react';
import AudioProcessor from './components/AudioProcessor';
import TranscriptionPanel from './components/TranscriptionPanel';
import SummaryPanel from './components/SummaryPanel';
import ControlPanel from './components/ControlPanel';
import ExportModal from './components/ExportModal';
import { useWebSocketConnection } from './hooks/useWebSocketConnection';
import { useLocalStorage } from './hooks/useLocalStorage';

interface Transcription {
  text: string;
  timestamp: number;
  keywords?: string[];
  command?: {
    command: string;
    text: string;
  };
  language: string;
  highlighted?: boolean;
}

interface Summary {
  text: string;
  timestamp: number;
}

function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptions, setTranscriptions] = useLocalStorage<Transcription[]>('transcriptions', []);
  const [summaries, setSummaries] = useLocalStorage<Summary[]>('summaries', []);
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [showExportModal, setShowExportModal] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [partialResult, setPartialResult] = useState<string>('');

  const audioProcessorRef = useRef<any>(null);

  // WebSocket connection
  const WEBSOCKET_URL = import.meta.env.VITE_WEBSOCKET_URL || 'ws://localhost:3001/ws';
  const { sendMessage, lastMessage, connectionStatus } = useWebSocketConnection(WEBSOCKET_URL);

  // Handle incoming WebSocket messages
  useEffect(() => {
    if (lastMessage?.data) {
      const data = JSON.parse(lastMessage.data);
      
      switch (data.type) {
        case 'partial_transcription':
          setPartialResult(data.text || '');
          break;
          
        case 'transcription':
          setPartialResult(''); // Clear partial result when we get a final transcription
          const newTranscription: Transcription = {
            text: data.text,
            timestamp: data.timestamp,
            keywords: data.keywords,
            command: data.command,
            language: currentLanguage,
            highlighted: false
          };
          
          setTranscriptions(prev => [...prev, newTranscription]);
          
          // Auto-scroll to latest transcription
          setTimeout(() => {
            const element = document.getElementById('transcription-end');
            element?.scrollIntoView({ behavior: 'smooth' });
          }, 100);
          break;

        case 'summary':
          const newSummary: Summary = {
            text: data.text,
            timestamp: data.timestamp
          };
          setSummaries(prev => [...prev, newSummary]);
          break;

        case 'command_processed':
          if (data.command) {
            handleVoiceCommand(data.command);
          }
          break;

        case 'session_data':
          // Handle export data
          handleExportData(data.data);
          break;
      }
    }
  }, [lastMessage, currentLanguage, setTranscriptions, setSummaries]);

  const startRecording = useCallback(async () => {
    try {
      if (connectionStatus !== 'connected') {
        throw new Error('WebSocket is not connected. Please wait for connection or refresh the page.');
      }
      
      setProcessingStatus('recording');
      setIsRecording(true);
      
      // Send initial recording start message
      sendMessage({
        type: 'start_recording',
        language: currentLanguage,
        timestamp: Date.now()
      });
      
      if (audioProcessorRef.current) {
        await audioProcessorRef.current.startRecording();
      }
    } catch (error) {
      console.error('Error starting recording:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to start recording. Please try again.';
      alert(errorMessage);
      setProcessingStatus('idle');
      setIsRecording(false);
    }
  }, []);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    setProcessingStatus('idle');
    
    if (audioProcessorRef.current) {
      audioProcessorRef.current.stopRecording();
    }
  }, []);

  const handleAudioData = useCallback((audioData: ArrayBuffer) => {
    if (connectionStatus !== 'connected') {
      console.warn('WebSocket not connected, cannot send audio data');
      return;
    }

    setProcessingStatus('processing');
    
    try {
      // Convert Float32Array to base64 for transmission
      const audioArray = new Float32Array(audioData);
      
      // Convert to 16-bit PCM for Vosk
      const pcmData = new Int16Array(audioArray.length);
      for (let i = 0; i < audioArray.length; i++) {
        // Convert Float32 to Int16
        const s = Math.max(-1, Math.min(1, audioArray[i]));
        pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      
      // Convert to base64
      const bytes = new Uint8Array(pcmData.buffer);
      const base64Audio = btoa(
        new Uint8Array(bytes)
          .reduce((data, byte) => data + String.fromCharCode(byte), '')
      );
      
      console.log('Sending audio chunk:', {
        sampleRate: 16000,
        channels: 1,
        bytesPerSample: 2,
        samples: audioArray.length
      });
      
      sendMessage({
        type: 'audio_data',
        audioData: base64Audio,
        language: currentLanguage
      });
    } catch (error) {
      console.error('Error processing audio data:', error);
    }

    // Reset processing status after a delay
    setTimeout(() => {
      setProcessingStatus(isRecording ? 'recording' : 'idle');
    }, 100);
  }, [sendMessage, currentLanguage, isRecording]);

  const handleLanguageChange = (language: string) => {
    setCurrentLanguage(language);
    sendMessage({
      type: 'set_language',
      language
    });
  };

  const handleVoiceCommand = (command: { command: string; text: string }) => {
    switch (command.command) {
      case 'NEXT_BULLET':
        // Add bullet point formatting
        setTranscriptions(prev => [
          ...prev,
          {
            text: `• ${command.text.replace(/next bullet/i, '').trim()}`,
            timestamp: Date.now(),
            language: currentLanguage,
            highlighted: false
          }
        ]);
        break;
        
      case 'HIGHLIGHT':
        // Highlight the last transcription
        setTranscriptions(prev => 
          prev.map((t, index) => 
            index === prev.length - 1 ? { ...t, highlighted: true } : t
          )
        );
        break;
        
      case 'SUMMARIZE':
        // Request immediate summary
        sendMessage({
          type: 'voice_command',
          command: 'generate_summary'
        });
        break;
    }
  };

  const handleManualCommand = (commandType: string) => {
    const lastTranscription = transcriptions[transcriptions.length - 1];
    if (!lastTranscription) return;

    switch (commandType) {
      case 'bullet':
        setTranscriptions(prev => 
          prev.map((t, index) => 
            index === prev.length - 1 
              ? { ...t, text: `• ${t.text}` }
              : t
          )
        );
        break;
        
      case 'highlight':
        setTranscriptions(prev => 
          prev.map((t, index) => 
            index === prev.length - 1 
              ? { ...t, highlighted: true }
              : t
          )
        );
        break;
        
      case 'summarize':
        sendMessage({
          type: 'voice_command',
          command: 'generate_summary'
        });
        break;
    }
  };

  const handleExportData = (sessionData: any) => {
    // This would be called when export data is received
    console.log('Export data received:', sessionData);
  };

  const clearSession = () => {
    setTranscriptions([]);
    setSummaries([]);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">AI Transcription</h1>
              <p className="text-sm text-gray-400">Real-time voice-to-text with AI summaries</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Language selector */}
            <select
              value={currentLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="ar">العربية</option>
              <option value="fr">Français</option>
            </select>

            {/* Connection status */}
            <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs ${
              connectionStatus === 'connected' ? 'bg-green-600' : 'bg-red-600'
            }`}>
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
              <span>{connectionStatus}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main recording controls */}
        <div className="lg:col-span-3">
          <div className="bg-gray-800 rounded-xl p-6 mb-6">
            <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
              <div className="flex items-center space-x-4">
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={connectionStatus !== 'connected'}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
                    isRecording
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-600 disabled:cursor-not-allowed'
                  }`}
                >
                  {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  <span>{isRecording ? 'Stop Recording' : 'Start Recording'}</span>
                </button>

                <div className={`px-3 py-1 rounded-full text-xs flex items-center space-x-2 ${
                  processingStatus === 'recording' ? 'bg-red-600' :
                  processingStatus === 'processing' ? 'bg-yellow-600' : 'bg-gray-600'
                }`}>
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  <span>{processingStatus}</span>
                </div>
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => setShowExportModal(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Export</span>
                </button>
                
                <button
                  onClick={clearSession}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Transcription Panel */}
        <div className="lg:col-span-2">
          <TranscriptionPanel 
            transcriptions={transcriptions}
            isRecording={isRecording}
            partialResult={partialResult}
          />
        </div>

        {/* Summary Panel */}
        <div className="lg:col-span-1">
          <SummaryPanel summaries={summaries} />
        </div>

        {/* Control Panel */}
        <div className="lg:col-span-3">
          <ControlPanel onCommand={handleManualCommand} />
        </div>
      </main>

      {/* Audio Processor Component */}
      <AudioProcessor
        ref={audioProcessorRef}
        onAudioData={handleAudioData}
        isRecording={isRecording}
      />

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          transcriptions={transcriptions}
          summaries={summaries}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </div>
  );
}

export default App;