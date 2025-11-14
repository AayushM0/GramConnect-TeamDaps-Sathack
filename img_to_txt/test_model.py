#!/usr/bin/env python3
"""
Test script to verify the BLIP model is working correctly
"""

import torch
from PIL import Image
import requests
from transformers import AutoProcessor, AutoModelForVision2Seq
from io import BytesIO

def test_model_loading():
    """Test that we can load the model and processor"""
    print("Testing model loading...")
    
    try:
        # Load model and processor
        processor = AutoProcessor.from_pretrained("Salesforce/blip-image-captioning-large")
        model = AutoModelForVision2Seq.from_pretrained("Salesforce/blip-image-captioning-large")
        
        print("OK Model and processor loaded successfully")
        print(f"  Model type: {type(model)}")
        print(f"  Processor type: {type(processor)}")
        
        return processor, model
    except Exception as e:
        print(f"ERROR Error loading model: {e}")
        return None, None

def test_with_sample_image(processor, model):
    """Test the model with a sample image"""
    if processor is None or model is None:
        print("Skipping image test due to model loading failure")
        return
    
    try:
        print("\nTesting with sample image...")
        
        # Download a sample image
        url = "http://images.cocodataset.org/val2017/000000039769.jpg"
        response = requests.get(url)
        image = Image.open(BytesIO(response.content))
        print("OK Sample image downloaded")
        
        # Process the image
        inputs = processor(images=image, return_tensors="pt")
        print("OK Image processed successfully")
        
        # Generate caption (with reduced max_length for faster testing)
        with torch.no_grad():
            output_ids = model.generate(**inputs, max_length=20, num_beams=3)
        
        # Decode the output
        caption = processor.batch_decode(output_ids, skip_special_tokens=True)[0]
        print(f"OK Caption generated: {caption}")
        
    except Exception as e:
        print(f"ERROR Error testing with sample image: {e}")

def main():
    print("BLIP Model Test Script")
    print("=" * 30)
    
    # Test model loading
    processor, model = test_model_loading()
    
    # Test with sample image
    test_with_sample_image(processor, model)
    
    print("\nTest completed!")

if __name__ == "__main__":
    main()