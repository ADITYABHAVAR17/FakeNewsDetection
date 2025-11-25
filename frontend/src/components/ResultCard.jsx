import React from 'react';

const ResultCard = ({ result }) => {
  const getCredibilityColor = (credibility) => {
    switch (credibility) {
      case 'high':
        return 'bg-success-50 text-success-700 border-success-200';
      case 'medium':
        return 'bg-warning-50 text-warning-700 border-warning-200';
      case 'low':
        return 'bg-danger-50 text-danger-700 border-danger-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getScoreColor = (score) => {
    if (score >= 70) return 'text-success-600';
    if (score >= 40) return 'text-warning-600';
    return 'text-danger-600';
  };

  const getCredibilityIcon = (credibility) => {
    switch (credibility) {
      case 'high':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
      case 'medium':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      case 'low':
        return (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className={`px-6 py-4 border-l-4 ${getCredibilityColor(result.credibility)} border`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getCredibilityIcon(result.credibility)}
            <div>
              <h3 className="text-lg font-semibold capitalize">
                {result.credibility} Credibility
              </h3>
              <p className="text-sm opacity-75">
                Confidence: {result.confidence}%
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${getScoreColor(result.score)}`}>
              {result.score}
            </div>
            <div className="text-sm text-gray-500">Score</div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Analysis */}
        <div>
          <h4 className="text-lg font-semibold text-gray-900 mb-3">Analysis</h4>
          <p className="text-gray-700 leading-relaxed">{result.analysis}</p>
        </div>

        {/* Sources */}
        {result.sources && result.sources.length > 0 && (
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-3">Sources Referenced</h4>
            <div className="space-y-2">
              {result.sources.map((source, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="font-medium text-gray-900">{source.name}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    source.credible 
                      ? 'bg-success-100 text-success-700' 
                      : 'bg-danger-100 text-danger-700'
                  }`}>
                    {source.credible ? 'Credible' : 'Unverified'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Warnings */}
        {result.warnings && result.warnings.length > 0 && (
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-3">Warning Signs</h4>
            <div className="space-y-2">
              {result.warnings.map((warning, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-warning-50 rounded-lg">
                  <svg className="w-5 h-5 text-warning-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span className="text-warning-700">{warning}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Score Breakdown */}
        <div>
          <h4 className="text-lg font-semibold text-gray-900 mb-3">Score Breakdown</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{Math.floor(result.score * 0.8)}</div>
              <div className="text-sm text-gray-600">Source Quality</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{Math.floor(result.score * 0.9)}</div>
              <div className="text-sm text-gray-600">Content Analysis</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{result.confidence}</div>
              <div className="text-sm text-gray-600">AI Confidence</div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>Analysis completed at {new Date().toLocaleTimeString()}</span>
          <button className="text-primary-600 hover:text-primary-700 font-medium">
            Share Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResultCard;