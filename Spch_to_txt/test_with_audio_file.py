"""
Test the model with actual audio files using direct loading
"""

import soundfile as sf
import numpy as np
from speech_to_text import MultilingualSTT
import os

def test_audio_file(audio_file, language=None):
    """Test transcription on an audio file by loading it directly"""
    print("="*60)
    print(f"TESTING MODEL WITH: {audio_file}")
    print("="*60)
    
    if not os.path.exists(audio_file):
        print(f"Error: File not found: {audio_file}")
        return False
    
    try:
        # Load audio file directly using soundfile
        print(f"\nLoading audio file: {audio_file}")
        audio_array, sample_rate = sf.read(audio_file)
        print(f"Audio loaded: {len(audio_array)} samples, {sample_rate} Hz")
        
        # Convert to mono if stereo
        if len(audio_array.shape) > 1:
            audio_array = np.mean(audio_array, axis=1)
            print("Converted stereo to mono")
        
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
        print(result.get('text', '(empty)'))
        print("-"*60)
        
        if 'language' in result:
            from speech_to_text import LANGUAGE_NAMES
            detected_lang = LANGUAGE_NAMES.get(result['language'], result['language'])
            print(f"\nDetected Language: {detected_lang} ({result['language']})")
        
        if 'segments' in result and result['segments']:
            print(f"\nSegments: {len(result['segments'])}")
            print("\nFirst 3 segments with timestamps:")
            for i, seg in enumerate(result['segments'][:3]):
                start = seg.get('start', 0)
                end = seg.get('end', 0)
                text = seg.get('text', '').strip()
                print(f"  [{start:.2f}s - {end:.2f}s]: {text[:80]}")
        
        print("\n" + "="*60)
        print("[SUCCESS] Model is working correctly!")
        print("="*60)
        
        return True
        
    except Exception as e:
        print(f"\nError: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """Test with available audio files"""
    print("\n" + "="*60)
    print("MULTILINGUAL SPEECH-TO-TEXT MODEL CHECK")
    print("="*60)
    
    # Check for audio files
    audio_files = []
    for ext in ['.wav', '.mp3', '.m4a', '.flac']:
        if os.path.exists(f'sample-0{ext}'):
            audio_files.append(f'sample-0{ext}')
        if os.path.exists(f'test_audio{ext}'):
            audio_files.append(f'test_audio{ext}')
    
    if not audio_files:
        print("\nNo audio files found. Looking for sample-0.wav or test_audio.wav")
        return
    
    print(f"\nFound {len(audio_files)} audio file(s)")
    
    # Test with first available file
    test_file = audio_files[0]
    
    # Test 1: Auto-detect
    print("\n" + "="*60)
    print("TEST 1: AUTO-DETECT LANGUAGE")
    print("="*60)
    test_audio_file(test_file, language=None)
    
    # Test 2: Try with Hindi
    print("\n" + "="*60)
    print("TEST 2: SPECIFY HINDI LANGUAGE")
    print("="*60)
    test_audio_file(test_file, language='hi')
    
    # Test 3: Try with Telugu
    print("\n" + "="*60)
    print("TEST 3: SPECIFY TELUGU LANGUAGE")
    print("="*60)
    test_audio_file(test_file, language='te')


if __name__ == '__main__':
    main()

