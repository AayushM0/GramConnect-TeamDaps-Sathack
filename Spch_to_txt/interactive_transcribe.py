"""
Interactive Multilingual Speech-to-Text with Real-time Recording
Supports: Hindi, Telugu, Punjabi, Gujarati, and Marathi
"""

import whisper
import sounddevice as sd
import numpy as np
import argparse
import sys
from pathlib import Path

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


class InteractiveSTT:
    def __init__(self, model_size='base'):
        """Initialize the speech-to-text model."""
        print(f"Loading Whisper model ({model_size})...")
        self.model = whisper.load_model(model_size)
        print("Model loaded successfully!")
        self.sample_rate = 16000
        
    def record_audio(self, duration=5):
        """
        Record audio from microphone.
        
        Args:
            duration: Recording duration in seconds
            
        Returns:
            NumPy array of audio samples
        """
        print(f"\nRecording for {duration} seconds... Speak now!")
        audio = sd.rec(
            int(duration * self.sample_rate),
            samplerate=self.sample_rate,
            channels=1,
            dtype='float32'
        )
        sd.wait()  # Wait until recording is finished
        print("Recording finished!")
        return audio.flatten()
    
    def transcribe_audio(self, audio_array, language=None):
        """
        Transcribe audio array.
        
        Args:
            audio_array: NumPy array of audio samples
            language: Language code or None for auto-detect
            
        Returns:
            Transcription result dictionary
        """
        if language:
            print(f"Transcribing in {LANGUAGE_NAMES.get(language, language)}...")
            result = self.model.transcribe(audio_array, language=language)
        else:
            print("Auto-detecting language and transcribing...")
            result = self.model.transcribe(audio_array)
        
        return result
    
    def interactive_mode(self, language=None, duration=5):
        """
        Run interactive transcription mode.
        
        Args:
            language: Language code or None for auto-detect
            duration: Recording duration in seconds
        """
        print("\n" + "="*60)
        print("INTERACTIVE SPEECH-TO-TEXT")
        print("="*60)
        print("Press Ctrl+C to exit")
        print(f"Recording duration: {duration} seconds")
        if language:
            print(f"Language: {LANGUAGE_NAMES.get(language, language)}")
        else:
            print("Language: Auto-detect")
        print("="*60)
        
        try:
            while True:
                # Record audio
                audio = self.record_audio(duration)
                
                # Transcribe
                result = self.transcribe_audio(audio, language)
                
                # Display result
                print("\n" + "-"*60)
                print("TRANSCRIPTION:")
                print("-"*60)
                print(result['text'])
                if 'language' in result:
                    detected_lang = LANGUAGE_NAMES.get(result['language'], result['language'])
                    print(f"\nDetected language: {detected_lang}")
                print("-"*60)
                print("\nPress Enter to record again, or Ctrl+C to exit...")
                input()
                
        except KeyboardInterrupt:
            print("\n\nExiting...")
            sys.exit(0)


def main():
    parser = argparse.ArgumentParser(
        description='Interactive Multilingual Speech-to-Text with Real-time Recording'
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
        '-d', '--duration',
        type=int,
        default=5,
        help='Recording duration in seconds (default: 5)'
    )
    
    args = parser.parse_args()
    
    # Check if sounddevice is available
    try:
        import sounddevice as sd
    except ImportError:
        print("Error: sounddevice is required for interactive mode.")
        print("Install it with: pip install sounddevice")
        sys.exit(1)
    
    # Initialize model
    stt = InteractiveSTT(model_size=args.model)
    
    # Determine language code
    if args.language == 'auto':
        language = None
    else:
        language = LANGUAGE_CODES[args.language]
    
    # Run interactive mode
    stt.interactive_mode(language=language, duration=args.duration)


if __name__ == '__main__':
    main()

