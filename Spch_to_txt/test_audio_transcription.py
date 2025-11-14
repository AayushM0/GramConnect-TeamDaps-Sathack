"""
Test the multilingual speech-to-text model on an audio file
"""

import os
import sys
import urllib.request
from pathlib import Path

def download_sample_audio():
    """Download a sample audio file for testing"""
    print("Downloading sample audio file for testing...")
    
    # Using a sample audio file from a public source
    # This is a short English sample - we'll test with it first
    sample_url = "https://www2.cs.uic.edu/~i101/SoundFiles/StarWars60.wav"
    output_file = "test_audio.wav"
    
    try:
        print(f"Downloading from: {sample_url}")
        urllib.request.urlretrieve(sample_url, output_file)
        print(f"Downloaded: {output_file}")
        return output_file
    except Exception as e:
        print(f"Error downloading sample: {e}")
        return None


def test_transcription(audio_file, language=None):
    """Test transcription on an audio file"""
    print("\n" + "="*60)
    print("TESTING TRANSCRIPTION")
    print("="*60)
    
    try:
        from speech_to_text import MultilingualSTT
        
        # Initialize with tiny model for faster testing
        print("Loading model (tiny for speed)...")
        stt = MultilingualSTT(model_size='tiny')
        
        # Test transcription
        print(f"\nTranscribing: {audio_file}")
        if language:
            print(f"Language: {language}")
        else:
            print("Language: Auto-detect")
        
        result = stt.transcribe_file(audio_file, language=language)
        
        print("\n" + "-"*60)
        print("TRANSCRIPTION RESULT:")
        print("-"*60)
        print(result['text'])
        print("-"*60)
        
        if 'language' in result:
            from speech_to_text import LANGUAGE_NAMES
            lang_name = LANGUAGE_NAMES.get(result['language'], result['language'])
            print(f"\nDetected Language: {lang_name} ({result['language']})")
        
        if 'segments' in result and result['segments']:
            print(f"\nNumber of segments: {len(result['segments'])}")
            print("\nFirst few segments:")
            for i, segment in enumerate(result['segments'][:3]):
                print(f"  [{segment.get('start', 0):.2f}s - {segment.get('end', 0):.2f}s]: {segment.get('text', '')[:50]}")
        
        return True
        
    except FileNotFoundError as e:
        print(f"Error: Audio file not found: {e}")
        return False
    except Exception as e:
        print(f"Error during transcription: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_language_detection(audio_file):
    """Test language detection"""
    print("\n" + "="*60)
    print("TESTING LANGUAGE DETECTION")
    print("="*60)
    
    try:
        from speech_to_text import MultilingualSTT
        
        stt = MultilingualSTT(model_size='tiny')
        lang_code, lang_name = stt.get_detected_language(audio_file)
        
        print(f"Detected Language: {lang_name} ({lang_code})")
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False


def main():
    """Main test function"""
    print("="*60)
    print("AUDIO TRANSCRIPTION TEST")
    print("="*60)
    
    # Check for existing audio files
    audio_extensions = ['.wav', '.mp3', '.m4a', '.flac', '.ogg']
    audio_files = []
    
    for ext in audio_extensions:
        audio_files.extend(Path('.').glob(f'*{ext}'))
        audio_files.extend(Path('.').glob(f'*{ext.upper()}'))
    
    if audio_files:
        print(f"\nFound {len(audio_files)} audio file(s):")
        for f in audio_files:
            print(f"  - {f}")
        test_file = str(audio_files[0])
    else:
        print("\nNo audio files found in current directory.")
        print("Attempting to download a sample audio file...")
        test_file = download_sample_audio()
        
        if not test_file:
            print("\n" + "="*60)
            print("NO AUDIO FILE AVAILABLE")
            print("="*60)
            print("\nTo test the model, you can:")
            print("1. Place an audio file (.wav, .mp3, .m4a, etc.) in this directory")
            print("2. Run: python speech_to_text.py <your_audio_file>")
            print("3. Use interactive mode: python interactive_transcribe.py")
            print("\nExample:")
            print("  python speech_to_text.py your_audio.wav -l hindi")
            return
    
    if not os.path.exists(test_file):
        print(f"Error: Audio file not found: {test_file}")
        return
    
    # Test 1: Auto-detect language and transcribe
    print(f"\nUsing audio file: {test_file}")
    success = test_transcription(test_file, language=None)
    
    if success:
        # Test 2: Language detection only
        test_language_detection(test_file)
        
        print("\n" + "="*60)
        print("TEST COMPLETED SUCCESSFULLY!")
        print("="*60)
        print("\nYou can now use the model with:")
        print(f"  python speech_to_text.py {test_file}")
        print(f"  python speech_to_text.py {test_file} -l hindi")
        print(f"  python speech_to_text.py {test_file} -j -o output.json")
    else:
        print("\n" + "="*60)
        print("TEST FAILED")
        print("="*60)
        print("\nPlease check:")
        print("1. FFmpeg is installed (required for audio processing)")
        print("2. Audio file format is supported")
        print("3. Audio file is not corrupted")


if __name__ == '__main__':
    main()

