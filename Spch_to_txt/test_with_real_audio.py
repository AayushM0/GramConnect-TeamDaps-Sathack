"""
Test the model with real audio files using direct audio array processing
"""

import soundfile as sf
import numpy as np
from speech_to_text import MultilingualSTT

def test_audio_file(audio_file, language=None):
    """Test transcription on a real audio file"""
    print("="*60)
    print(f"TESTING AUDIO FILE: {audio_file}")
    print("="*60)
    
    try:
        # Load audio file using soundfile (no FFmpeg needed)
        print(f"\nLoading audio file: {audio_file}")
        audio_array, sample_rate = sf.read(audio_file)
        
        print(f"Audio loaded:")
        print(f"  - Duration: {len(audio_array) / sample_rate:.2f} seconds")
        print(f"  - Sample rate: {sample_rate} Hz")
        print(f"  - Shape: {audio_array.shape}")
        print(f"  - Data type: {audio_array.dtype}")
        
        # Initialize model
        print("\nLoading Whisper model (base)...")
        stt = MultilingualSTT(model_size='base')
        
        # Transcribe
        print("\nTranscribing...")
        if language:
            from speech_to_text import LANGUAGE_NAMES
            lang_name = LANGUAGE_NAMES.get(language, language)
            print(f"Language: {lang_name}")
        else:
            print("Language: Auto-detect")
        
        result = stt.transcribe_audio_array(audio_array, sample_rate, language=language)
        
        # Display results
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
            print("\nSegments with timestamps:")
            for i, segment in enumerate(result['segments'][:5]):  # Show first 5
                start = segment.get('start', 0)
                end = segment.get('end', 0)
                text = segment.get('text', '').strip()
                print(f"  [{start:.2f}s - {end:.2f}s]: {text}")
            if len(result['segments']) > 5:
                print(f"  ... and {len(result['segments']) - 5} more segments")
        
        return True
        
    except FileNotFoundError:
        print(f"Error: Audio file not found: {audio_file}")
        return False
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """Test multiple audio files"""
    print("="*60)
    print("MULTILINGUAL SPEECH-TO-TEXT MODEL TEST")
    print("="*60)
    
    # Test files
    audio_files = [
        "OSR_in_000_0062_16k.wav",
        "sample-0.wav",
        "test_audio.wav"
    ]
    
    # Find available files
    import os
    available_files = [f for f in audio_files if os.path.exists(f)]
    
    if not available_files:
        print("\nNo audio files found for testing.")
        print("Available files should be: OSR_in_000_0062_16k.wav, sample-0.wav, or test_audio.wav")
        return
    
    print(f"\nFound {len(available_files)} audio file(s) to test:")
    for f in available_files:
        print(f"  - {f}")
    
    # Test first available file with auto-detect
    test_file = available_files[0]
    print(f"\n{'='*60}")
    print(f"Testing: {test_file}")
    print(f"{'='*60}")
    
    success = test_audio_file(test_file, language=None)
    
    if success:
        print("\n" + "="*60)
        print("[SUCCESS] MODEL TEST PASSED!")
        print("="*60)
        print("\nThe model is working correctly!")
        print("\nYou can now use it with:")
        print(f"  python speech_to_text.py {test_file} -l hindi")
        print(f"  python speech_to_text.py {test_file} -l telugu")
        print(f"  python speech_to_text.py {test_file} -j -o output.json")
    else:
        print("\n" + "="*60)
        print("[FAILED] Model test encountered errors")
        print("="*60)


if __name__ == '__main__':
    main()

