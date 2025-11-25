import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="bg-white rounded-xl shadow-lg p-8 text-center">
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-900">Analyzing Content</h3>
          <p className="text-gray-600">Please wait while we verify the authenticity of this content...</p>
        </div>
        <div className="w-full max-w-md bg-gray-200 rounded-full h-2">
          <div className="bg-primary-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
        </div>
        <div className="text-sm text-gray-500 space-y-1">
          <p>✓ Extracting key information</p>
          <p>✓ Cross-referencing sources</p>
          <p className="text-primary-600">• Generating credibility report...</p>
        </div>
      </div>
    </div>
  );
};

export default LoadingSpinner;