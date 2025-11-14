import React, { useState, useEffect } from 'react';
import axios from 'axios';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import { convertToWav, createAudioBlob } from '../utils/audioProcessing';
import { useNavigate } from 'react-router-dom';

const AutoExecuteAgent = ({ sttText }) => {
  const [analysisResult, setAnalysisResult] = useState(null);
  const [executionResult, setExecutionResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [missingParams, setMissingParams] = useState([]);
  const [collectedParams, setCollectedParams] = useState({});

  const [typedText, setTypedText] = useState("");      // user typing
  const [debouncedText, setDebouncedText] = useState(""); // processed text after stop typing
  
  const navigate = useNavigate();
  
  // Speech recognition hook
  const {
    isListening,
    transcript,
    isSupported,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);

  // ⏳ Debounce effect (triggers AFTER user stops typing)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedText(typedText);
    }, 1000); // Wait 1000ms after user stops typing

    return () => clearTimeout(timer); // cleanup
  }, [typedText]);

  // Auto-execute when debounced text updates
  useEffect(() => {
    if (debouncedText) {
      autoExecute(debouncedText);
    }
  }, [debouncedText]);

  // Also auto-execute when sttText updates from voice
  useEffect(() => {
    if (sttText) {
      autoExecute(sttText);
      setTypedText(sttText);
    }
  }, [sttText]);
  
  // Handle transcript changes from speech recognition
  useEffect(() => {
    if (transcript) {
      setTypedText(transcript);
    }
  }, [transcript]);

  const autoExecute = async (text) => {
    if (!text) return;

    setLoading(true);
    setError(null);
    setExecutionResult(null);
    setMissingParams([]);
    setCollectedParams({});

    try {
      // Send to agent for automatic execution
      const response = await axios.post('/agent/execute', { query: text });
      
      // Handle the response
      if (response.data.action === 'login_success') {
        // Store token and navigate to dashboard
        localStorage.setItem('token', response.data.data.token);
        navigate('/dashboard');
      } else if (response.data.action === 'signup_success') {
        // Show success message and suggest login
        alert('Account created successfully! Please login.');
        navigate('/login');
      } else if (response.data.action === 'missing_params') {
        // Store missing parameters for user input
        setMissingParams(response.data.missingParams);
      } else if (response.data.action === 'login_failed' || response.data.action === 'signup_failed') {
        // Show error message
        setError(response.data.message || 'Operation failed');
      }
      
      setExecutionResult(response.data);
    } catch (err) {
      console.error('Error executing text:', err);
      setError('Failed to process your request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle parameter input changes
  const handleParamChange = (param, value) => {
    setCollectedParams(prev => ({
      ...prev,
      [param]: value
    }));
  };

  // Submit collected parameters
  const submitParameters = async () => {
    if (!debouncedText && !sttText) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Send to agent with collected parameters
      const response = await axios.post('/agent/execute', {
        query: debouncedText || sttText,
        context: collectedParams
      });
      
      // Handle the response
      if (response.data.action === 'login_success') {
        // Store token and navigate to dashboard
        localStorage.setItem('token', response.data.data.token);
        navigate('/dashboard');
      } else if (response.data.action === 'signup_success') {
        // Show success message and suggest login
        alert('Account created successfully! Please login.');
        navigate('/login');
      } else if (response.data.action === 'missing_params') {
        // Store missing parameters for user input
        setMissingParams(response.data.missingParams);
      } else if (response.data.action === 'login_failed' || response.data.action === 'signup_failed') {
        // Show error message
        setError(response.data.message || 'Operation failed');
      }
      
      setExecutionResult(response.data);
      setMissingParams([]);
    } catch (err) {
      console.error('Error executing with parameters:', err);
      setError('Failed to process your request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Start audio recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      setMediaRecorder(recorder);
      setAudioChunks([]);
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          setAudioChunks(chunks => [...chunks, event.data]);
        }
      };
      
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        await processAudioFile(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Failed to access microphone. Please check permissions.');
    }
  };
  
  // Stop audio recording
  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };
  
  // Process audio file for transcription
  const processAudioFile = async (audioBlob) => {
    try {
      setLoading(true);
      setError(null);
      
      // Convert to WAV format using FFmpeg
      const arrayBuffer = await audioBlob.arrayBuffer();
      const wavBuffer = await convertToWav(new File([arrayBuffer], 'recording.webm'));
      const wavBlob = createAudioBlob(wavBuffer, 'audio/wav');
      
      // Create FormData for upload
      const formData = new FormData();
      formData.append('audio', wavBlob, 'recording.wav');
      
      // Send to backend for transcription
      const response = await axios.post('/api/audio/transcribe', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      // Set the transcribed text
      if (response.data.transcription) {
        setTypedText(response.data.transcription);
      }
    } catch (err) {
      console.error('Error processing audio:', err);
      setError('Failed to process audio. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
      <h3 className="text-xl font-bold mb-4">AI Auto Execute Agent</h3>

      {/* 🌟 User Typing Input */}
      <input
        type="text"
        value={typedText}
        onChange={(e) => setTypedText(e.target.value)}
        placeholder="Type your request (e.g., 'Login with email user@example.com and password password123')..."
        className="w-full border rounded-lg p-3 mb-4"
      />
      
      {/* Speech Controls */}
      <div className="flex flex-wrap gap-3 mb-4">
        {isSupported && (
          <button
            onClick={isListening ? stopListening : startListening}
            className={`px-4 py-2 rounded-lg font-medium transition duration-200 ${
              isListening 
                ? 'bg-red-500 hover:bg-red-600 text-white' 
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            }`}
          >
            {isListening ? 'Stop Listening' : 'Start Voice Input'}
          </button>
        )}
        
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={`px-4 py-2 rounded-lg font-medium transition duration-200 ${
            isRecording 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          {isRecording ? 'Stop Recording' : 'Record Audio'}
        </button>
        
        <button
          onClick={() => {
            resetTranscript();
            setTypedText('');
            setAnalysisResult(null);
            setExecutionResult(null);
            setMissingParams([]);
            setCollectedParams({});
          }}
          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-medium transition duration-200"
        >
          Clear
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          <span className="ml-3 text-gray-600">Processing your request...</span>
        </div>
      )}
      
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}
      
      {/* Missing Parameters Form */}
      {missingParams.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <h4 className="font-semibold text-yellow-800 mb-2">Missing Information</h4>
          <p className="text-yellow-700 mb-3">Please provide the following information:</p>
          <div className="space-y-3">
            {missingParams.map((param) => (
              <div key={param}>
                <label className="block text-sm font-medium text-gray-700 capitalize">
                  {param}
                </label>
                <input
                  type={param === 'password' ? 'password' : param === 'email' ? 'email' : 'text'}
                  placeholder={param}
                  value={collectedParams[param] || ''}
                  onChange={(e) => handleParamChange(param, e.target.value)}
                  className="w-full border rounded-lg p-2 mt-1"
                />
              </div>
            ))}
            <button
              onClick={submitParameters}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-lg transition duration-200"
            >
              Submit Information
            </button>
          </div>
        </div>
      )}
      
      {executionResult && !loading && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
          <h4 className="font-semibold text-green-800 mb-2">Result</h4>
          <p className="text-green-700">{executionResult.message}</p>
          {executionResult.data && (
            <div className="mt-2 text-sm text-green-600">
              <pre>{JSON.stringify(executionResult.data, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
      
      {!executionResult && !loading && !error && (
        <div className="text-center py-8 text-gray-500">
          <p>Speak or enter a command to automatically process your request</p>
          <p className="text-sm mt-2">Examples:</p>
          <p className="text-sm">"Login with email user@example.com and password password123"</p>
          <p className="text-sm">"Signup with name John Doe, email john@example.com, password secure123, phone 1234567890"</p>
        </div>
      )}
    </div>
  );
};

export default AutoExecuteAgent;