# Setup Guide

## Quick Start

### 1. Install FFmpeg

**Windows:**
- Download from https://ffmpeg.org/download.html
- Extract and add to PATH, OR
- Use Chocolatey: `choco install ffmpeg`

**Linux:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

### 2. Install Python Dependencies

```bash
pip install -r requirements.txt
```

**Note:** This will install:
- OpenAI Whisper (speech recognition)
- PyTorch (deep learning framework)
- Audio processing libraries

### 3. Test Installation

```bash
# Test with a sample audio file
python speech_to_text.py your_audio.wav
```

## Model Download

Whisper will automatically download the model on first use. The default `base` model is ~150MB.

To use a different model size:
- `tiny`: ~75MB, fastest, basic accuracy
- `base`: ~150MB, default, good balance
- `small`: ~500MB, better accuracy
- `medium`: ~1.5GB, very good accuracy
- `large`: ~3GB, best accuracy

## GPU Support (Optional)

For faster processing with NVIDIA GPUs:

1. Install CUDA toolkit
2. PyTorch will automatically detect and use GPU
3. Check GPU usage: `python -c "import torch; print(torch.cuda.is_available())"`

## Troubleshooting

### FFmpeg Error
```
Error: ffmpeg not found
```
**Solution:** Install FFmpeg and ensure it's in your PATH.

### Memory Error
```
RuntimeError: CUDA out of memory
```
**Solution:** Use a smaller model (`-m tiny` or `-m base`) or process shorter audio files.

### Import Error
```
ModuleNotFoundError: No module named 'whisper'
```
**Solution:** Install dependencies: `pip install -r requirements.txt`

### Audio Format Not Supported
```
Error: Unable to process audio file
```
**Solution:** Convert audio to WAV format or ensure FFmpeg supports your format.

## Next Steps

1. Try transcribing an audio file:
   ```bash
   python speech_to_text.py audio.wav
   ```

2. Try interactive mode (requires microphone):
   ```bash
   python interactive_transcribe.py
   ```

3. See examples:
   ```bash
   python example_usage.py
   ```

