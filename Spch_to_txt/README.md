# Multilingual Speech-to-Text Converter

A Python application for converting speech to text in multiple Indian languages: **Hindi, Telugu, Punjabi, Gujarati, and Marathi**.

## Features

- 🎤 Support for 5 Indian languages (Hindi, Telugu, Punjabi, Gujarati, Marathi)
- 🔍 Automatic language detection
- 📁 Process audio files (WAV, MP3, M4A, etc.)
- 🎯 Manual language selection
- 📊 JSON output with timestamps
- ⚡ Multiple model sizes for speed/accuracy tradeoff

## Installation

### Prerequisites

- Python 3.8 or higher
- FFmpeg (required for audio processing)

#### Install FFmpeg

**Windows:**
```bash
# Using chocolatey
choco install ffmpeg

# Or download from https://ffmpeg.org/download.html
```

**Linux:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

### Install Python Dependencies

```bash
pip install -r requirements.txt
```

**Note:** The first time you run the script, Whisper will automatically download the model (base model is ~150MB).

## Usage

### Basic Usage

Transcribe an audio file with automatic language detection:

```bash
python speech_to_text.py audio_file.wav
```

### Specify Language

Transcribe in a specific language:

```bash
python speech_to_text.py audio_file.wav -l hindi
python speech_to_text.py audio_file.wav -l telugu
python speech_to_text.py audio_file.wav -l punjabi
python speech_to_text.py audio_file.wav -l gujarati
python speech_to_text.py audio_file.wav -l marathi
```

### Choose Model Size

Use a different model size for better accuracy (slower) or faster processing:

```bash
# Tiny model (fastest, least accurate)
python speech_to_text.py audio_file.wav -m tiny

# Base model (default, balanced)
python speech_to_text.py audio_file.wav -m base

# Small model (better accuracy)
python speech_to_text.py audio_file.wav -m small

# Medium model (good accuracy)
python speech_to_text.py audio_file.wav -m medium

# Large model (best accuracy, slowest)
python speech_to_text.py audio_file.wav -m large
```

### Save Output to File

```bash
python speech_to_text.py audio_file.wav -o output.txt
```

### JSON Output with Timestamps

```bash
python speech_to_text.py audio_file.wav -j -o output.json
```

### Detect Language Only

```bash
python speech_to_text.py audio_file.wav -d
```

## Command Line Options

```
positional arguments:
  audio_file            Path to audio file (wav, mp3, m4a, etc.)

optional arguments:
  -h, --help           Show help message
  -l, --language       Language: hindi, telugu, punjabi, gujarati, marathi, auto (default: auto)
  -m, --model          Model size: tiny, base, small, medium, large (default: base)
  -o, --output         Output file path for transcription
  -j, --json           Output results as JSON with timestamps
  -d, --detect         Only detect language, do not transcribe
```

## Supported Audio Formats

- WAV
- MP3
- M4A
- FLAC
- OGG
- And any format supported by FFmpeg

## Language Codes

| Language | Code |
|----------|------|
| Hindi    | hi   |
| Telugu   | te   |
| Punjabi  | pa   |
| Gujarati | gu   |
| Marathi  | mr   |

## Examples

### Example 1: Transcribe Hindi audio
```bash
python speech_to_text.py hindi_audio.mp3 -l hindi -o hindi_transcript.txt
```

### Example 2: Auto-detect and transcribe with JSON output
```bash
python speech_to_text.py audio.wav -j -o result.json
```

### Example 3: Use large model for better accuracy
```bash
python speech_to_text.py audio.wav -m large -l telugu
```

## Model Sizes and Performance

| Model | Parameters | VRAM | Speed | Accuracy |
|-------|-----------|------|-------|----------|
| tiny  | 39M       | ~1GB | Fastest | Basic |
| base  | 74M       | ~1GB | Fast | Good |
| small | 244M      | ~2GB | Medium | Better |
| medium| 769M      | ~5GB | Slow | Very Good |
| large | 1550M     | ~10GB| Slowest | Best |

## Troubleshooting

### FFmpeg not found
If you get an error about FFmpeg, make sure it's installed and in your PATH.

### CUDA/GPU Support
If you have an NVIDIA GPU, PyTorch will automatically use it for faster processing. Make sure you have CUDA installed.

### Memory Issues
If you run out of memory, try using a smaller model (tiny or base) or process shorter audio files.

## License

This project uses OpenAI Whisper, which is licensed under the MIT License.

## Acknowledgments

- OpenAI Whisper for the speech recognition model
- Support for Indian languages through Whisper's multilingual capabilities

