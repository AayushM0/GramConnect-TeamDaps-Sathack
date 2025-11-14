"""
Create a test audio file and test transcription
"""

import numpy as np
import soundfile as sf
import os
from speech_to_text import MultilingualSTT

def create_test_audio(filename="test_audio.wav", duration=3, sample_rate=16000):
    """Create a simple test audio file with a tone"""
    print(f"Creating test audio file: {filename}")
    print(f"Duration: {duration} seconds, Sample rate: {sample_rate} Hz")
    
    # Generate a simple sine wave tone (440 Hz - A note)
    t = np.linspace(0, duration, int(sample_rate * duration))
    frequency = 440  # Hz
    audio = 0.3 * np.sin(2 * np.pi * frequency * t)
    
    # Add some silence at the beginning and end
    silence = np.zeros(int(0.5 * sample_rate))
    audio = np.concatenate([silence, audio, silence])
    
    # Save as WAV file
    sf.write(filename, audio, sample_rate)
    print(f"Created: {filename} ({os.path.getsize(filename)} bytes)")
    return filename


def test_with_generated_audio():
    """Test with a generated audio file"""
    print("="*60)
    print("TESTING WITH GENERATED AUDIO")
    print("="*60)
    
    # Create test audio
    audio_file = create_test_audio()
    
    try:
        # Initialize model
        print("\nLoading Whisper model (tiny)...")
        stt = MultilingualSTT(model_size='tiny')
        
        # Try to transcribe (this will likely detect silence or noise)
        print("\nAttempting transcription...")
        print("Note: This is a tone, not speech, so transcription may be empty or detect noise")
        
        result = stt.transcribe_file(audio_file, language=None)
        
        print("\n" + "-"*60)
        print("RESULT:")
        print("-"*60)
        print(f"Text: {result.get('text', 'N/A')}")
        if 'language' in result:
            from speech_to_text import LANGUAGE_NAMES
            lang_name = LANGUAGE_NAMES.get(result['language'], result['language'])
            print(f"Detected Language: {lang_name}")
        print("-"*60)
        
        print("\n[INFO] This was a tone, not speech.")
        print("For real testing, use an audio file with actual speech.")
        
        return True
        
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_with_user_audio():
    """Guide user to test with their own audio"""
    print("\n" + "="*60)
    print("TO TEST WITH YOUR OWN AUDIO FILE")
    print("="*60)
    print("\n1. Place an audio file (.wav, .mp3, .m4a, etc.) in this directory")
    print("2. Run one of these commands:")
    print("\n   Auto-detect language:")
    print("   python speech_to_text.py your_audio.wav")
    print("\n   Specify language (Hindi):")
    print("   python speech_to_text.py your_audio.wav -l hindi")
    print("\n   Specify language (Telugu):")
    print("   python speech_to_text.py your_audio.wav -l telugu")
    print("\n   Save to file:")
    print("   python speech_to_text.py your_audio.wav -o output.txt")
    print("\n   JSON output with timestamps:")
    print("   python speech_to_text.py your_audio.wav -j -o output.json")
    print("\n3. Or use interactive mode (real-time recording):")
    print("   python interactive_transcribe.py -l hindi")


if __name__ == '__main__':
    print("="*60)
    print("AUDIO TRANSCRIPTION TEST")
    print("="*60)
    
    # Test with generated audio
    test_with_generated_audio()
    
    # Show instructions for real audio
    test_with_user_audio()
    
    print("\n" + "="*60)
    print("TEST COMPLETE")
    print("="*60)

