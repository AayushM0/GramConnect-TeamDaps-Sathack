"""
Example usage of the Multilingual Speech-to-Text converter
"""

from speech_to_text import MultilingualSTT

def example_basic_transcription():
    """Example: Basic transcription with auto-detection"""
    print("Example 1: Basic transcription with auto-detection")
    print("-" * 60)
    
    stt = MultilingualSTT(model_size='base')
    
    # Replace with your audio file path
    audio_file = "example_audio.wav"
    
    try:
        result = stt.transcribe_file(audio_file)
        print(f"Transcription: {result['text']}")
        print(f"Detected language: {result.get('language', 'unknown')}")
    except FileNotFoundError:
        print(f"Audio file not found: {audio_file}")
        print("Please provide a valid audio file path.")


def example_specific_language():
    """Example: Transcription in a specific language"""
    print("\nExample 2: Transcription in Hindi")
    print("-" * 60)
    
    stt = MultilingualSTT(model_size='base')
    
    audio_file = "hindi_audio.wav"
    
    try:
        result = stt.transcribe_file(audio_file, language='hi')
        print(f"Transcription: {result['text']}")
    except FileNotFoundError:
        print(f"Audio file not found: {audio_file}")
        print("Please provide a valid audio file path.")


def example_language_detection():
    """Example: Language detection only"""
    print("\nExample 3: Language detection")
    print("-" * 60)
    
    stt = MultilingualSTT(model_size='base')
    
    audio_file = "unknown_language_audio.wav"
    
    try:
        lang_code, lang_name = stt.get_detected_language(audio_file)
        print(f"Detected language: {lang_name} ({lang_code})")
    except FileNotFoundError:
        print(f"Audio file not found: {audio_file}")
        print("Please provide a valid audio file path.")


def example_multiple_languages():
    """Example: Process multiple languages"""
    print("\nExample 4: Processing multiple languages")
    print("-" * 60)
    
    stt = MultilingualSTT(model_size='base')
    
    languages = {
        'hindi': 'hi',
        'telugu': 'te',
        'punjabi': 'pa',
        'gujarati': 'gu',
        'marathi': 'mr'
    }
    
    audio_files = {
        'hi': 'hindi_audio.wav',
        'te': 'telugu_audio.wav',
        'pa': 'punjabi_audio.wav',
        'gu': 'gujarati_audio.wav',
        'mr': 'marathi_audio.wav'
    }
    
    for lang_name, lang_code in languages.items():
        audio_file = audio_files.get(lang_code)
        if audio_file:
            try:
                result = stt.transcribe_file(audio_file, language=lang_code)
                print(f"\n{lang_name.capitalize()}: {result['text'][:100]}...")
            except FileNotFoundError:
                print(f"\n{lang_name.capitalize()}: Audio file not found")


if __name__ == '__main__':
    print("=" * 60)
    print("MULTILINGUAL SPEECH-TO-TEXT - USAGE EXAMPLES")
    print("=" * 60)
    
    example_basic_transcription()
    example_specific_language()
    example_language_detection()
    example_multiple_languages()
    
    print("\n" + "=" * 60)
    print("For command-line usage, run:")
    print("  python speech_to_text.py <audio_file> -l <language>")
    print("=" * 60)

