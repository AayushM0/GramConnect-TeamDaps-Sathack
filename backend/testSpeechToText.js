import { transcribeAudio } from './src/utils/audioProcessing.js';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test with a sample audio file
const testAudioPath = path.join(__dirname, '..', 'Spch_to_txt', 'test_audio.wav');

console.log('Testing speech-to-text with audio file:', testAudioPath);

transcribeAudio(testAudioPath)
  .then(result => {
    console.log('Transcription result:', result);
  })
  .catch(error => {
    console.error('Error transcribing audio:', error);
  });