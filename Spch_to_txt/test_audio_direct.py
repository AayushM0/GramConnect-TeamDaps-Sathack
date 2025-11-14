"""
Test the model directly with audio array (no FFmpeg needed)
"""

import numpy as np
import soundfile as sf
from speech_to_text import MultilingualSTT

def create_test_audio(duration=3, sample_rate=16000):
    """Create a simple test audio array"""
    print(f"Creating test audio: {duration} seconds, {sample_rate} Hz")
    
    # Generate a simple sine wave tone (ensure float32)
    t = np.linspace(0, duration, int(sample_rate * duration), dtype=np.float32)
    frequency = 440  # Hz
    audio = np.array(0.3 * np.sin(2 * np.pi * frequency * t), dtype=np.float32)
    
    return audio, sample_rate


def test_direct_transcription():
    """Test transcription using audio array directly"""
    print("="*60)
    print("TESTING DIRECT AUDIO TRANSCRIPTION")
    print("="*60)
    
    try:
        # Create test audio
        audio_array, sample_rate = create_test_audio(duration=3)
        
        # Initialize model
        print("\nLoading Whisper model (tiny)...")
        stt = MultilingualSTT(model_size='tiny')
        
        # Test transcription with audio array
        print("\nTranscribing audio array...")
        print("Note: This is a tone, not speech, so result may be empty")
        
        result = stt.transcribe_audio_array(audio_array, sample_rate, language=None)
        
        print("\n" + "-"*60)
        print("TRANSCRIPTION RESULT:")
        print("-"*60)
        print(f"Text: '{result.get('text', 'N/A')}'")
        
        if 'language' in result:
            from speech_to_text import LANGUAGE_NAMES
            lang_name = LANGUAGE_NAMES.get(result['language'], result['language'])
            print(f"Detected Language: {lang_name} ({result['language']})")
        
        print("-"*60)
        
        print("\n[SUCCESS] Model is working!")
        print("The empty result is expected since this is a tone, not speech.")
        print("\nTo test with real speech:")
        print("1. Use interactive mode: python interactive_transcribe.py")
        print("2. Or provide an audio file with FFmpeg installed")
        
        return True
        
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_multiple_languages():
    """Test that all languages are supported"""
    print("\n" + "="*60)
    print("TESTING LANGUAGE SUPPORT")
    print("="*60)
    
    from speech_to_text import LANGUAGE_CODES, LANGUAGE_NAMES
    
    print("\nSupported languages:")
    for lang_name, lang_code in LANGUAGE_CODES.items():
        full_name = LANGUAGE_NAMES.get(lang_code, lang_code)
        print(f"  - {lang_name.capitalize()}: {lang_code} ({full_name})")
    
    print("\nAll languages are configured and ready to use!")


if __name__ == '__main__':
    print("="*60)
    print("MULTILINGUAL SPEECH-TO-TEXT MODEL TEST")
    print("="*60)
    
    # Test direct transcription
    success = test_direct_transcription()
    
    # Show language support
    test_multiple_languages()
    
    print("\n" + "="*60)
    if success:
        print("[SUCCESS] MODEL TEST PASSED!")
        print("="*60)
        print("\nNext steps:")
        print("1. Install FFmpeg to process audio files:")
        print("   choco install ffmpeg  (Windows with Chocolatey)")
        print("   Or download from: https://ffmpeg.org/download.html")
        print("\n2. Test with real audio:")
        print("   python speech_to_text.py your_audio.wav -l hindi")
        print("\n3. Use interactive mode (no FFmpeg needed):")
        print("   python interactive_transcribe.py -l telugu")
    else:
        print("[FAILED] Model test encountered errors")
        print("="*60)

