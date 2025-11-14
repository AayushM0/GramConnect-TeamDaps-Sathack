import React, { useState } from 'react';
import VoiceAgent from '../agent/VoiceAgent';

const VoiceAgentDemo = () => {
  const [inputText, setInputText] = useState('');

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Route Agent Demo</h1>
          <p className="text-gray-600">Test the voice agent by entering text, using speech-to-text, or recording audio</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Enter your command</h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="e.g., 'Show me my complaints' or 'Create a new complaint'"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
            <button
              onClick={() => setInputText('')}
              className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition duration-200 font-medium"
            >
              Clear
            </button>
          </div>
        </div>

        <VoiceAgent sttText={inputText} />
        
        <div className="mt-10 bg-blue-50 rounded-xl p-6 border border-blue-100">
          <h3 className="text-lg font-semibold text-blue-800 mb-3">How to use</h3>
          <ul className="list-disc pl-5 space-y-2 text-blue-700">
            <li>Enter a natural language command in the input field above</li>
            <li>Use the "Start Voice Input" button for real-time speech recognition</li>
            <li>Use the "Record Audio" button to record and transcribe audio clips</li>
            <li>The AI Route Agent will analyze your command and suggest relevant routes</li>
            <li>Try commands like "Show me my complaints", "Create a new complaint", or "Login to my account"</li>
            <li>Click "Go to Page" to navigate to the suggested route</li>
          </ul>
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h4 className="font-semibold text-yellow-800 mb-2">Supported Navigation Commands</h4>
            <ul className="list-disc pl-5 space-y-1 text-yellow-700 text-sm">
              <li>"Go to dashboard" → User Dashboard</li>
              <li>"Go to admin dashboard" → Admin Dashboard</li>
              <li>"Show my complaints" → User Dashboard</li>
              <li>"Login to my account" → Login Page</li>
              <li>"Register new account" → Registration Page</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceAgentDemo;