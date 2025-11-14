import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

/**
 * Transcribe audio file using the speech-to-text module
 * @param {string} audioPath - Path to the audio file
 * @returns {Promise<string>} - Transcribed text
 */
export const transcribeAudio = (audioPath) => {
  return new Promise((resolve, reject) => {
    try {
      // Get the absolute path to the Spch_to_txt directory
      const speechToTextDir = path.join(process.cwd(), '..', 'Spch_to_txt');
      const scriptPath = path.join(speechToTextDir, 'speech_to_text.py');
      
      console.log('Executing speech-to-text script:', scriptPath);
      console.log('Audio path:', audioPath);
      console.log('Working directory:', speechToTextDir);
      
      // Check if the audio file exists
      if (!fs.existsSync(audioPath)) {
        reject(new Error(`Audio file not found: ${audioPath}`));
        return;
      }
      
      // Check if the script exists
      if (!fs.existsSync(scriptPath)) {
        reject(new Error(`Speech-to-text script not found: ${scriptPath}`));
        return;
      }
      
      // Spawn Python process
      const python = spawn('python', [
        scriptPath,
        audioPath,
        '--model', 'base',
        '--json'
      ], {
        cwd: speechToTextDir
      });
      
      let stdout = '';
      let stderr = '';
      
      python.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      python.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      python.on('close', (code) => {
        if (code !== 0) {
          console.error('Speech-to-text script error:', stderr);
          reject(new Error(`Speech-to-text script exited with code ${code}: ${stderr}`));
          return;
        }
        
        try {
          // Parse the JSON output
          const lines = stdout.split('\n');
          let jsonOutput = '';
          let inJson = false;
          
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].trim() === '{') {
              inJson = true;
            }
            
            if (inJson) {
              jsonOutput += lines[i] + '\n';
            }
            
            if (lines[i].trim() === '}') {
              inJson = false;
            }
          }
          
          if (jsonOutput) {
            const result = JSON.parse(jsonOutput);
            console.log('Transcription result:', result.text);
            resolve(result.text);
          } else {
            reject(new Error('Could not extract transcription from script output'));
          }
        } catch (parseError) {
          console.error('Error parsing script output:', parseError);
          console.log('Raw output:', stdout);
          reject(new Error(`Failed to parse script output: ${parseError.message}`));
        }
      });
      
      python.on('error', (error) => {
        console.error('Failed to start Python process:', error);
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });
    } catch (error) {
      reject(new Error(`Failed to transcribe audio: ${error.message}`));
    }
  });
};

export default {
  transcribeAudio
};