import React, { useState } from 'react';
import LoadingSpinner from './LoadingSpinner';
import ResultCard from './ResultCard';

const NewsDetector = () => {
  const [newsText, setNewsText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newsText.trim()) {
      setError('Please enter news content to analyze');
      return;
    }

    setIsAnalyzing(true);
    setError('');
    setResult(null);

    try {
      // Call the actual API
      const response = await fetch('http://localhost:3001/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: newsText }),
      });

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.error('API Error:', err);
      setError('Failed to analyze content. Please try again.');
    }

    setIsAnalyzing(false);
  };

  const handleClear = () => {
    setNewsText('');
    setResult(null);
    setError('');
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-10">
        <h2 className="text-4xl font-bold text-gray-900 mb-4">
          Detect Fake News with AI
        </h2>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Paste news content below and our advanced AI will analyze its credibility, 
          cross-reference sources, and provide a detailed authenticity report.
        </p>
      </div>

      {/* Input Form */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="newsText" className="block text-sm font-medium text-gray-700 mb-2">
              News Content
            </label>
            <textarea
              id="newsText"
              value={newsText}
              onChange={(e) => setNewsText(e.target.value)}
              placeholder="Paste the news article, headline, or social media post you want to verify..."
              className="w-full h-40 px-4 py-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              disabled={isAnalyzing}
            />
            <div className="mt-2 flex justify-between items-center">
              <span className="text-sm text-gray-500">
                {newsText.length} characters
              </span>
              {newsText.length > 5000 && (
                <span className="text-sm text-warning-600">
                  Long content may take more time to analyze
                </span>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-danger-50 border border-danger-200 text-danger-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={isAnalyzing || !newsText.trim()}
              className="flex-1 bg-primary-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isAnalyzing ? 'Analyzing...' : 'Analyze Content'}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={isAnalyzing}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Clear
            </button>
          </div>
        </form>
      </div>

      {/* Loading State */}
      {isAnalyzing && <LoadingSpinner />}

      {/* Results */}
      {result && !isAnalyzing && <ResultCard result={result} />}

      {/* Info Cards */}
      <div className="grid md:grid-cols-3 gap-6 mt-12">
        <div className="bg-white rounded-lg p-6 shadow-md">
          <div className="text-primary-600 mb-4">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">AI-Powered Analysis</h3>
          <p className="text-gray-600">Advanced machine learning algorithms analyze content patterns and cross-reference with trusted sources.</p>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-md">
          <div className="text-primary-600 mb-4">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Source Verification</h3>
          <p className="text-gray-600">Automatically checks credibility of sources and compares with known reliable news outlets.</p>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-md">
          <div className="text-primary-600 mb-4">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Detailed Reports</h3>
          <p className="text-gray-600">Get comprehensive analysis with credibility scores, source references, and potential warning signs.</p>
        </div>
      </div>
    </div>
  );
};

export default NewsDetector;