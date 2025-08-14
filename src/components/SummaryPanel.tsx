import React from 'react';
import { FileText, Clock, TrendingUp } from 'lucide-react';

interface Summary {
  text: string;
  timestamp: number;
}

interface SummaryPanelProps {
  summaries: Summary[];
}

const SummaryPanel: React.FC<SummaryPanelProps> = ({ summaries }) => {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getLatestSummary = () => {
    return summaries[summaries.length - 1];
  };

  const latestSummary = getLatestSummary();

  return (
    <div className="bg-gray-800 rounded-xl p-6 h-96 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-green-400" />
          <h2 className="text-lg font-semibold">AI Summary</h2>
        </div>
        <div className="text-sm text-gray-400">
          Auto-updated
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {latestSummary ? (
          <div className="space-y-4">
            {/* Latest Summary */}
            <div className="p-4 bg-green-900/20 border border-green-600 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-sm font-medium text-green-300">Current Summary</span>
                <span className="text-xs text-gray-400">
                  {formatTime(latestSummary.timestamp)}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-gray-200">
                {latestSummary.text}
              </p>
            </div>

            {/* Summary History */}
            {summaries.length > 1 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-gray-300 flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>Previous Summaries</span>
                </h3>
                <div className="max-h-40 overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-gray-600">
                  {summaries.slice(0, -1).reverse().map((summary, index) => (
                    <div key={index} className="p-3 bg-gray-700/50 rounded-lg">
                      <div className="text-xs text-gray-400 mb-1">
                        {formatTime(summary.timestamp)}
                      </div>
                      <p className="text-xs leading-relaxed text-gray-300">
                        {summary.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>AI summaries will appear here</p>
              <p className="text-sm mt-1">Generated every 30-60 seconds</p>
            </div>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="mt-4 pt-4 border-t border-gray-700">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-sm font-medium text-gray-300">Total</div>
            <div className="text-lg font-bold text-blue-400">{summaries.length}</div>
          </div>
          <div>
            <div className="text-sm font-medium text-gray-300">Updated</div>
            <div className="text-lg font-bold text-green-400">
              {latestSummary ? '✓' : '⋯'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummaryPanel;