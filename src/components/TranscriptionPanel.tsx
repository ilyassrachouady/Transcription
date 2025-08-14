import React from 'react';
import { MessageSquare, Hash, Zap } from 'lucide-react';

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

interface TranscriptionPanelProps {
  transcriptions: Transcription[];
  isRecording: boolean;
  partialResult?: string;
}

const TranscriptionPanel: React.FC<TranscriptionPanelProps> = ({ transcriptions, isRecording, partialResult }) => {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getLanguageFlag = (language: string) => {
    const flags = {
      'en': '🇺🇸',
      'ar': '🇸🇦',
      'fr': '🇫🇷'
    };
    return flags[language as keyof typeof flags] || '🌐';
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 h-96 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <MessageSquare className="w-5 h-5 text-blue-400" />
          <h2 className="text-lg font-semibold">Live Transcription</h2>
        </div>
        <div className="text-sm text-gray-400">
          {transcriptions.length} segments
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 scrollbar-thin scrollbar-thumb-gray-600">
        {transcriptions.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Start recording to see Vosk transcriptions</p>
              <p className="text-sm mt-1">Real-time offline speech recognition</p>
            </div>
          </div>
        ) : (
          transcriptions.map((transcription, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border transition-all ${
                transcription.highlighted
                  ? 'bg-yellow-900/30 border-yellow-600'
                  : 'bg-gray-700/50 border-gray-600'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs">{getLanguageFlag(transcription.language)}</span>
                  <span className="text-xs text-gray-400">
                    {formatTime(transcription.timestamp)}
                  </span>
                  {transcription.command && (
                    <div className="flex items-center space-x-1 px-2 py-1 bg-blue-600 rounded-full text-xs">
                      <Zap className="w-3 h-3" />
                      <span>{transcription.command.command}</span>
                    </div>
                  )}
                </div>
              </div>
              
              <p className={`text-sm leading-relaxed ${
                transcription.highlighted ? 'text-yellow-200' : 'text-gray-200'
              }`}>
                {transcription.text}
              </p>

              {transcription.keywords && transcription.keywords.length > 0 && (
                <div className="flex items-center space-x-2 mt-2">
                  <Hash className="w-3 h-3 text-gray-400" />
                  <div className="flex flex-wrap gap-1">
                    {transcription.keywords.map((keyword, kIndex) => (
                      <span
                        key={kIndex}
                        className="px-2 py-1 bg-gray-600 text-xs rounded-full"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        
        {isRecording && (
          <div className="flex flex-col space-y-2 p-4 bg-red-900/20 border border-red-600 rounded-lg">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm text-red-300">Vosk listening...</span>
            </div>
            {partialResult && (
              <p className="text-sm text-gray-300 italic">{partialResult}</p>
            )}
          </div>
        )}
        
        <div id="transcription-end" />
      </div>
    </div>
  );
};

export default TranscriptionPanel;