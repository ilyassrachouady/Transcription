import React, { useState } from 'react';
import { X, Download, FileText, Hash, Globe } from 'lucide-react';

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

interface ExportModalProps {
  transcriptions: Transcription[];
  summaries: Summary[];
  onClose: () => void;
}

const ExportModal: React.FC<ExportModalProps> = ({ transcriptions, summaries, onClose }) => {
  const [exportFormat, setExportFormat] = useState<'txt' | 'markdown' | 'notion'>('markdown');

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const generateContent = () => {
    const title = `AI Transcription Session - ${new Date().toLocaleDateString()}`;
    
    switch (exportFormat) {
      case 'txt':
        let txtContent = `${title}\n${'='.repeat(title.length)}\n\n`;
        
        if (summaries.length > 0) {
          txtContent += 'SUMMARY\n-------\n';
          summaries.forEach((summary, index) => {
            txtContent += `${index + 1}. ${summary.text}\n`;
          });
          txtContent += '\n';
        }
        
        txtContent += 'TRANSCRIPTION\n-------------\n';
        transcriptions.forEach((t, index) => {
          txtContent += `[${formatTime(t.timestamp)}] `;
          if (t.highlighted) txtContent += '*** ';
          txtContent += `${t.text}`;
          if (t.keywords && t.keywords.length > 0) {
            txtContent += ` (Keywords: ${t.keywords.join(', ')})`;
          }
          txtContent += '\n';
        });
        
        return txtContent;

      case 'markdown':
        let mdContent = `# ${title}\n\n`;
        
        if (summaries.length > 0) {
          mdContent += '## Summary\n\n';
          summaries.forEach((summary, index) => {
            mdContent += `${index + 1}. ${summary.text}\n`;
          });
          mdContent += '\n';
        }
        
        mdContent += '## Transcription\n\n';
        transcriptions.forEach((t, index) => {
          mdContent += `**${formatTime(t.timestamp)}**\n\n`;
          if (t.highlighted) {
            mdContent += `> **${t.text}**\n\n`;
          } else {
            mdContent += `${t.text}\n\n`;
          }
          if (t.keywords && t.keywords.length > 0) {
            mdContent += `*Keywords: ${t.keywords.map(k => `\`${k}\``).join(', ')}*\n\n`;
          }
        });
        
        return mdContent;

      case 'notion':
        // Notion-compatible markdown format
        let notionContent = `# ${title}\n\n`;
        
        if (summaries.length > 0) {
          notionContent += '## 📝 Summary\n\n';
          summaries.forEach((summary, index) => {
            notionContent += `- ${summary.text}\n`;
          });
          notionContent += '\n';
        }
        
        notionContent += '## 🎤 Transcription\n\n';
        transcriptions.forEach((t, index) => {
          notionContent += `### ${formatTime(t.timestamp)}\n\n`;
          if (t.highlighted) {
            notionContent += `> 🔥 **${t.text}**\n\n`;
          } else {
            notionContent += `${t.text}\n\n`;
          }
          if (t.keywords && t.keywords.length > 0) {
            notionContent += `🏷️ **Tags:** ${t.keywords.map(k => `\`${k}\``).join(', ')}\n\n`;
          }
          notionContent += '---\n\n';
        });
        
        return notionContent;

      default:
        return '';
    }
  };

  const downloadContent = () => {
    const content = generateContent();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const filename = `transcription-${new Date().toISOString().split('T')[0]}.${
      exportFormat === 'markdown' || exportFormat === 'notion' ? 'md' : 'txt'
    }`;
    
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generateContent());
      // You could add a toast notification here
      console.log('Content copied to clipboard');
    } catch (error) {
      console.error('Failed to copy content:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl p-6 w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold flex items-center space-x-2">
            <Download className="w-6 h-6 text-blue-400" />
            <span>Export Transcription</span>
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Format Selection */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-300 mb-3">Export Format</h3>
          <div className="flex space-x-3">
            {[
              { id: 'txt', label: 'Plain Text', icon: FileText },
              { id: 'markdown', label: 'Markdown', icon: Hash },
              { id: 'notion', label: 'Notion', icon: Globe }
            ].map((format) => (
              <button
                key={format.id}
                onClick={() => setExportFormat(format.id as any)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
                  exportFormat === format.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-gray-700 border-gray-600 hover:bg-gray-600'
                }`}
              >
                <format.icon className="w-4 h-4" />
                <span className="text-sm">{format.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Preview */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-300 mb-3">Preview</h3>
          <div className="bg-gray-900 rounded-lg p-4 h-60 overflow-auto font-mono text-sm">
            <pre className="whitespace-pre-wrap text-gray-200">
              {generateContent()}
            </pre>
          </div>
        </div>

        {/* Export Options */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={downloadContent}
            className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors"
          >
            <Download className="w-5 h-5" />
            <span>Download File</span>
          </button>
          
          <button
            onClick={copyToClipboard}
            className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium transition-colors"
          >
            <Hash className="w-5 h-5" />
            <span>Copy to Clipboard</span>
          </button>
        </div>

        {/* Stats */}
        <div className="mt-6 pt-4 border-t border-gray-700 grid grid-cols-3 gap-4 text-center text-sm">
          <div>
            <div className="text-gray-400">Transcriptions</div>
            <div className="font-semibold text-blue-400">{transcriptions.length}</div>
          </div>
          <div>
            <div className="text-gray-400">Summaries</div>
            <div className="font-semibold text-green-400">{summaries.length}</div>
          </div>
          <div>
            <div className="text-gray-400">Highlighted</div>
            <div className="font-semibold text-yellow-400">
              {transcriptions.filter(t => t.highlighted).length}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;