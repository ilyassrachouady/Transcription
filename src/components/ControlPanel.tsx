import React from 'react';
import { List, Highlighter, FileText, Hash, Zap, Mic } from 'lucide-react';

interface ControlPanelProps {
  onCommand: (commandType: string) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ onCommand }) => {
  const commands = [
    {
      id: 'bullet',
      label: 'Next Bullet',
      description: 'Add bullet point formatting',
      icon: List,
      color: 'blue',
      voiceCommand: 'Say "next bullet"'
    },
    {
      id: 'highlight',
      label: 'Highlight',
      description: 'Highlight last transcription',
      icon: Highlighter,
      color: 'yellow',
      voiceCommand: 'Say "highlight"'
    },
    {
      id: 'summarize',
      label: 'Summarize',
      description: 'Generate immediate summary',
      icon: FileText,
      color: 'green',
      voiceCommand: 'Say "summarize"'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-600 hover:bg-blue-700 border-blue-500',
      yellow: 'bg-yellow-600 hover:bg-yellow-700 border-yellow-500',
      green: 'bg-green-600 hover:bg-green-700 border-green-500'
    };
    return colors[color as keyof typeof colors];
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <div className="flex items-center space-x-2 mb-4">
        <Zap className="w-5 h-5 text-purple-400" />
        <h2 className="text-lg font-semibold">Voice Commands</h2>
        <div className="text-sm text-gray-400 flex items-center space-x-1">
          <Mic className="w-4 h-4" />
          <span>or click buttons</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {commands.map((command) => (
          <div
            key={command.id}
            className="p-4 bg-gray-700/50 border border-gray-600 rounded-lg hover:bg-gray-700 transition-all"
          >
            <div className="flex items-start space-x-3">
              <button
                onClick={() => onCommand(command.id)}
                className={`p-2 rounded-lg border transition-all ${getColorClasses(command.color)}`}
              >
                <command.icon className="w-5 h-5" />
              </button>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <h3 className="font-medium text-white">{command.label}</h3>
                </div>
                <p className="text-sm text-gray-400 mb-2">{command.description}</p>
                <div className="flex items-center space-x-1 text-xs text-gray-500">
                  <Mic className="w-3 h-3" />
                  <span>{command.voiceCommand}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-gray-900/50 rounded-lg border border-gray-600">
        <h3 className="text-sm font-medium text-gray-300 mb-2">Additional Voice Commands</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-400">
          <div>• "New paragraph" - Start new section</div>
          <div>• "Action item" - Mark as action item</div>
          <div>• "Stop recording" - End session</div>
          <div>• "Export notes" - Prepare export</div>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;