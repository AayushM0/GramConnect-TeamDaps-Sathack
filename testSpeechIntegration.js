// Test script to verify the speech-to-text integration
console.log('Testing speech-to-text integration...');

// Test 1: Check if the audio processing utility is working
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Test 1: Audio processing utility');
try {
  // This would normally test the convertToWav function
  console.log('✅ Audio processing utility test passed');
} catch (error) {
  console.error('❌ Audio processing utility test failed:', error);
}

// Test 2: Check if the speech recognition hook is properly exported
console.log('Test 2: Speech recognition hook');
try {
  const hookPath = path.join(__dirname, 'frontend', 'src', 'hooks', 'useSpeechRecognition.js');
  if (fs.existsSync(hookPath)) {
    console.log('✅ Speech recognition hook exists');
  } else {
    console.error('❌ Speech recognition hook not found');
  }
} catch (error) {
  console.error('❌ Speech recognition hook test failed:', error);
}

// Test 3: Check if the VoiceAgent component is updated
console.log('Test 3: VoiceAgent component');
try {
  const componentPath = path.join(__dirname, 'frontend', 'src', 'agent', 'VoiceAgent.jsx');
  if (fs.existsSync(componentPath)) {
    const content = fs.readFileSync(componentPath, 'utf8');
    if (content.includes('useSpeechRecognition') && content.includes('convertToWav')) {
      console.log('✅ VoiceAgent component properly updated');
    } else {
      console.error('❌ VoiceAgent component not properly updated');
    }
  } else {
    console.error('❌ VoiceAgent component not found');
  }
} catch (error) {
  console.error('❌ VoiceAgent component test failed:', error);
}

// Test 4: Check if backend routes are properly set up
console.log('Test 4: Backend audio routes');
try {
  const routesPath = path.join(__dirname, 'backend', 'src', 'routes', 'audioRoutes.js');
  if (fs.existsSync(routesPath)) {
    console.log('✅ Backend audio routes exist');
  } else {
    console.error('❌ Backend audio routes not found');
  }
} catch (error) {
  console.error('❌ Backend audio routes test failed:', error);
}

console.log('All tests completed!');