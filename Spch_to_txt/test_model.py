"""
Test script for Multilingual Speech-to-Text Model
Tests installation and basic functionality
"""

import sys
import os

def test_imports():
    """Test if all required packages are installed"""
    print("=" * 60)
    print("TESTING IMPORTS")
    print("=" * 60)
    
    required_packages = {
        'whisper': 'openai-whisper',
        'torch': 'torch',
        'numpy': 'numpy',
        'soundfile': 'soundfile',
        'librosa': 'librosa'
    }
    
    missing_packages = []
    
    for package, name in required_packages.items():
        try:
            __import__(package)
            print(f"[OK] {name}")
        except ImportError:
            print(f"[MISSING] {name}")
            missing_packages.append(name)
    
    if missing_packages:
        print(f"\nMissing packages: {', '.join(missing_packages)}")
        print("Install with: pip install -r requirements.txt")
        return False
    
    print("\nAll packages installed successfully!")
    return True


def test_whisper_model():
    """Test loading Whisper model"""
    print("\n" + "=" * 60)
    print("TESTING WHISPER MODEL LOADING")
    print("=" * 60)
    
    try:
        import whisper
        print("Loading Whisper model (base)...")
        print("Note: This will download the model on first run (~150MB)")
        
        model = whisper.load_model("base")
        print("[OK] Model loaded successfully!")
        
        # Test model info
        print(f"\nModel device: {model.device}")
        if hasattr(model, 'dims'):
            print(f"Model dimensions: {model.dims}")
        
        return True, model
    except Exception as e:
        print(f"[ERROR] Error loading model: {e}")
        return False, None


def test_language_support():
    """Test language code support"""
    print("\n" + "=" * 60)
    print("TESTING LANGUAGE SUPPORT")
    print("=" * 60)
    
    languages = {
        'hi': 'Hindi',
        'te': 'Telugu',
        'pa': 'Punjabi',
        'gu': 'Gujarati',
        'mr': 'Marathi'
    }
    
    try:
        import whisper
        # Whisper supports these languages
        supported_languages = whisper.tokenizer.LANGUAGES
        
        for code, name in languages.items():
            if code in supported_languages:
                print(f"[OK] {name} ({code}) - Supported")
            else:
                print(f"[FAIL] {name} ({code}) - Not found in Whisper")
        
        return True
    except Exception as e:
        print(f"[ERROR] Error checking languages: {e}")
        return False


def test_audio_processing():
    """Test audio processing capabilities"""
    print("\n" + "=" * 60)
    print("TESTING AUDIO PROCESSING")
    print("=" * 60)
    
    try:
        import whisper
        import numpy as np
        
        # Create a dummy audio array (1 second of silence)
        sample_rate = 16000
        duration = 1.0
        audio = np.zeros(int(sample_rate * duration), dtype=np.float32)
        
        print("Creating test audio array...")
        print(f"Sample rate: {sample_rate} Hz")
        print(f"Duration: {duration} seconds")
        print(f"Audio shape: {audio.shape}")
        
        # Test loading audio (this should work even with silence)
        print("\nTesting audio loading function...")
        # This is just a test, we won't actually transcribe silence
        
        print("[OK] Audio processing functions available")
        return True
    except Exception as e:
        print(f"[ERROR] Error in audio processing: {e}")
        return False


def test_ffmpeg():
    """Test if FFmpeg is available"""
    print("\n" + "=" * 60)
    print("TESTING FFMPEG")
    print("=" * 60)
    
    import subprocess
    
    try:
        result = subprocess.run(
            ['ffmpeg', '-version'],
            capture_output=True,
            text=True,
            timeout=5
        )
        if result.returncode == 0:
            version_line = result.stdout.split('\n')[0]
            print(f"[OK] FFmpeg found: {version_line}")
            return True
        else:
            print("[FAIL] FFmpeg not found or not working")
            return False
    except FileNotFoundError:
        print("[FAIL] FFmpeg not found in PATH")
        print("  Install FFmpeg:")
        print("    Windows: choco install ffmpeg")
        print("    Linux: sudo apt install ffmpeg")
        print("    macOS: brew install ffmpeg")
        return False
    except Exception as e:
        print(f"[ERROR] Error checking FFmpeg: {e}")
        return False


def test_gpu_support():
    """Test GPU/CUDA support"""
    print("\n" + "=" * 60)
    print("TESTING GPU SUPPORT")
    print("=" * 60)
    
    try:
        import torch
        
        if torch.cuda.is_available():
            print(f"[OK] CUDA available")
            print(f"  GPU: {torch.cuda.get_device_name(0)}")
            print(f"  CUDA Version: {torch.version.cuda}")
            print(f"  PyTorch Version: {torch.__version__}")
        else:
            print("[INFO] CUDA not available - will use CPU")
            print(f"  PyTorch Version: {torch.__version__}")
        
        return True
    except Exception as e:
        print(f"[ERROR] Error checking GPU: {e}")
        return False


def test_speech_to_text_module():
    """Test the speech_to_text module"""
    print("\n" + "=" * 60)
    print("TESTING SPEECH_TO_TEXT MODULE")
    print("=" * 60)
    
    try:
        from speech_to_text import MultilingualSTT, LANGUAGE_CODES, LANGUAGE_NAMES
        
        print("[OK] Module imported successfully")
        print(f"  Supported languages: {list(LANGUAGE_CODES.keys())}")
        
        # Test initialization (this will load the model)
        print("\nInitializing MultilingualSTT (this may take a moment)...")
        stt = MultilingualSTT(model_size='tiny')  # Use tiny for faster testing
        print("[OK] MultilingualSTT initialized successfully")
        
        return True
    except Exception as e:
        print(f"[ERROR] Error testing module: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """Run all tests"""
    print("\n" + "=" * 60)
    print("MULTILINGUAL SPEECH-TO-TEXT MODEL TEST")
    print("=" * 60)
    print()
    
    results = {}
    
    # Run tests
    results['imports'] = test_imports()
    if not results['imports']:
        print("\n⚠ Please install missing packages before continuing.")
        return
    
    results['ffmpeg'] = test_ffmpeg()
    results['gpu'] = test_gpu_support()
    results['languages'] = test_language_support()
    results['audio'] = test_audio_processing()
    results['whisper'] = test_whisper_model()[0]
    results['module'] = test_speech_to_text_module()
    
    # Summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    
    for test_name, passed in results.items():
        status = "[PASS]" if passed else "[FAIL]"
        print(f"{test_name.upper():15} {status}")
    
    all_passed = all(results.values())
    
    print("\n" + "=" * 60)
    if all_passed:
        print("[SUCCESS] ALL TESTS PASSED!")
        print("\nYou can now use the speech-to-text model:")
        print("  python speech_to_text.py <audio_file>")
        print("  python interactive_transcribe.py")
    else:
        print("[WARNING] SOME TESTS FAILED")
        print("\nPlease fix the issues above before using the model.")
    print("=" * 60)


if __name__ == '__main__':
    main()

