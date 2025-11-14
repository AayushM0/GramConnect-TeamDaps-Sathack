"""
Multilingual Speech-to-Text Converter
Supports: Hindi, Telugu, Punjabi, Gujarati, and Marathi
"""

import os
import sys
import argparse
import json
from pathlib import Path
import whisper
import torch
import soundfile as sf
import numpy as np

# Language mapping
LANGUAGE_CODES = {
    'hindi': 'hi',
    'telugu': 'te',
    'punjabi': 'pa',
    'gujarati': 'gu',
    'marathi': 'mr'
}

LANGUAGE_NAMES = {
    'hi': 'Hindi',
    'te': 'Telugu',
    'pa': 'Punjabi',
    'gu': 'Gujarati',
    'mr': 'Marathi'
}

class MultilingualSTT:
    def __init__(self, model_size='base'):
        """
        Initialize the multilingual speech-to-text model.
        
        Args:
            model_size: Whisper model size ('tiny', 'base', 'small', 'medium', 'large')
                       Larger models are more accurate but slower
        """
        print(f"Loading Whisper model ({model_size})...")
        self.model = whisper.load_model(model_size)
        print("Model loaded successfully!")
        
    def transcribe_file(self, audio_path, language=None, auto_detect=True):
        """
        Transcribe an audio file.
        
        Args:
            audio_path: Path to audio file
            language: Language code (hi, te, pa, gu, mr) or None for auto-detect
            auto_detect: If True and language is None, auto-detect language
            
        Returns:
            Dictionary with transcription results
        """
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
        
        print(f"Transcribing audio file: {audio_path}")
        
        # Load audio
        audio = whisper.load_audio(audio_path)
        
        # Transcribe
        if auto_detect and language is None:
            print("Auto-detecting language...")
            result = self.model.transcribe(audio_path, language=None)
        else:
            if language:
                print(f"Transcribing in {LANGUAGE_NAMES.get(language, language)}...")
                result = self.model.transcribe(audio_path, language=language)
            else:
                result = self.model.transcribe(audio_path)
        
        return result
    
    def transcribe_audio_array(self, audio_array, sample_rate, language=None):
        """
        Transcribe audio from numpy array.
        
        Args:
            audio_array: NumPy array of audio samples
            sample_rate: Sample rate of audio
            language: Language code (hi, te, pa, gu, mr) or None for auto-detect
            
        Returns:
            Dictionary with transcription results
        """
        # Ensure audio is float32 and normalized
        audio_array = np.asarray(audio_array, dtype=np.float32)
        if audio_array.max() > 1.0:
            audio_array = audio_array / 32768.0  # Normalize if int16
        
        # Whisper expects 16kHz sample rate
        if sample_rate != 16000:
            import librosa
            audio_array = librosa.resample(audio_array, orig_sr=sample_rate, target_sr=16000)
            sample_rate = 16000
        
        if language:
            result = self.model.transcribe(audio_array, language=language)
        else:
            result = self.model.transcribe(audio_array)
        
        return result
    
    def get_detected_language(self, audio_path):
        """
        Detect the language of an audio file.
        
        Args:
            audio_path: Path to audio file
            
        Returns:
            Detected language code and name
        """
        audio = whisper.load_audio(audio_path)
        mel = whisper.log_mel_spectrogram(audio).to(self.model.device)
        
        # Detect language
        _, probs = self.model.detect_language(mel)
        detected_lang = max(probs, key=probs.get)
        
        return detected_lang, LANGUAGE_NAMES.get(detected_lang, detected_lang)


def main():
    parser = argparse.ArgumentParser(
        description='Multilingual Speech-to-Text Converter (Hindi, Telugu, Punjabi, Gujarati, Marathi)'
    )
    parser.add_argument(
        'audio_file',
        type=str,
        help='Path to audio file (wav, mp3, m4a, etc.)'
    )
    parser.add_argument(
        '-l', '--language',
        type=str,
        choices=['hindi', 'telugu', 'punjabi', 'gujarati', 'marathi', 'auto'],
        default='auto',
        help='Language to use for transcription (default: auto-detect)'
    )
    parser.add_argument(
        '-m', '--model',
        type=str,
        choices=['tiny', 'base', 'small', 'medium', 'large'],
        default='base',
        help='Whisper model size (default: base)'
    )
    parser.add_argument(
        '-o', '--output',
        type=str,
        help='Output file path for transcription (default: print to console)'
    )
    parser.add_argument(
        '-j', '--json',
        action='store_true',
        help='Output results as JSON'
    )
    parser.add_argument(
        '-d', '--detect',
        action='store_true',
        help='Only detect language, do not transcribe'
    )
    
    args = parser.parse_args()
    
    # Initialize model
    stt = MultilingualSTT(model_size=args.model)
    
    # Language detection only
    if args.detect:
        lang_code, lang_name = stt.get_detected_language(args.audio_file)
        print(f"Detected language: {lang_name} ({lang_code})")
        return
    
    # Determine language code
    if args.language == 'auto':
        language = None
    else:
        language = LANGUAGE_CODES[args.language]
    
    # Transcribe
    result = stt.transcribe_file(args.audio_file, language=language)
    
    # Output results
    if args.json:
        output_data = {
            'text': result['text'],
            'language': result.get('language', 'unknown'),
            'segments': result.get('segments', [])
        }
        output = json.dumps(output_data, indent=2, ensure_ascii=False)
    else:
        output = result['text']
    
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            f.write(output)
        print(f"\nTranscription saved to: {args.output}")
    else:
        print("\n" + "="*60)
        print("TRANSCRIPTION RESULT")
        print("="*60)
        print(output)
        print("="*60)
        
        if not args.json:
            print(f"\nDetected language: {LANGUAGE_NAMES.get(result.get('language', 'unknown'), 'unknown')}")


if __name__ == '__main__':
    main()

