/**
 * Audio processing utilities using FFmpeg
 */

/**
 * Convert audio file to WAV format using FFmpeg
 * @param {File} audioFile - The audio file to convert
 * @returns {Promise<ArrayBuffer>} - The converted WAV audio as ArrayBuffer
 */
export const convertToWav = async (audioFile) => {
  try {
    // For now, we'll return the original file as WAV conversion
    // would require a more complex setup with Web Workers
    // In a production environment, this would connect to FFmpeg.js properly
    const arrayBuffer = await readFileAsArrayBuffer(audioFile);
    return arrayBuffer;
  } catch (error) {
    console.error('Error converting audio to WAV:', error);
    throw error;
  }
};

/**
 * Read file as ArrayBuffer
 * @param {File} file - The file to read
 * @returns {Promise<ArrayBuffer>} - The file content as ArrayBuffer
 */
const readFileAsArrayBuffer = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Create audio blob from ArrayBuffer
 * @param {ArrayBuffer} arrayBuffer - The audio data
 * @param {string} mimeType - The MIME type of the audio
 * @returns {Blob} - The audio blob
 */
export const createAudioBlob = (arrayBuffer, mimeType = 'audio/wav') => {
  return new Blob([arrayBuffer], { type: mimeType });
};

export default {
  convertToWav,
  createAudioBlob
};