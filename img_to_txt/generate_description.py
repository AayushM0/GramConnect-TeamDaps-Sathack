"""
JanMitra Description Generation Script
Generates textual descriptions of civic issue images using BLIP captioning model
"""

import os
import json
import argparse
from typing import Dict, Union
import torch
from PIL import Image
from transformers import AutoProcessor, AutoModelForVision2Seq


def load_captioning_model(model_name: str, device: str = 'cuda'):
    """
    Load BLIP image captioning model and processor.
    
    Args:
        model_name: HuggingFace model name (e.g., Salesforce/blip-image-captioning-base)
        device: Device to load model on
    
    Returns:
        model, processor
    """
    print(f"Loading captioning model: {model_name}")
    
    processor = AutoProcessor.from_pretrained(model_name)
    model = AutoModelForVision2Seq.from_pretrained(model_name)
    
    # Move model to device
    device_obj = torch.device(device if torch.cuda.is_available() else 'cpu')
    model = model.to(device_obj)
    model.eval()
    
    print(f"Model loaded on device: {device_obj}")
    
    return model, processor, device_obj


def generate_description(
    image_path: str,
    model: AutoModelForVision2Seq,
    processor: AutoProcessor,
    device: torch.device,
    max_length: int = 50,
    num_beams: int = 5,
    prompt: Union[str, None] = None
) -> Dict:
    """
    Generate a description for a civic issue image.
    
    Args:
        image_path: Path to the input image
        model: BLIP captioning model
        processor: BLIP processor
        device: Device to run inference on
        max_length: Maximum length of generated caption
        num_beams: Number of beams for beam search
        prompt: Optional text prompt to guide generation
    
    Returns:
        Dictionary with generated description
    """
    # Load image
    image = Image.open(image_path).convert('RGB')
    
    # Preprocess image (and optional prompt)
    if prompt:
        inputs = processor(images=image, text=prompt, return_tensors="pt")
    else:
        inputs = processor(images=image, return_tensors="pt")
    
    # Move to device
    inputs = {k: v.to(device) for k, v in inputs.items()}
    
    # Generate caption
    with torch.no_grad():
        output_ids = model.generate(
            **inputs,
            max_length=max_length,
            num_beams=num_beams,
            early_stopping=True
        )
    
    # Decode the generated caption
    caption = processor.batch_decode(output_ids, skip_special_tokens=True)[0]
    
    result = {
        'image_path': image_path,
        'description': caption,
        'model': model.config.name_or_path if hasattr(model.config, 'name_or_path') else 'unknown',
        'parameters': {
            'max_length': max_length,
            'num_beams': num_beams,
            'prompt': prompt
        }
    }
    
    return result


def batch_generate_descriptions(
    image_paths: list,
    model: AutoModelForVision2Seq,
    processor: AutoProcessor,
    device: torch.device,
    max_length: int = 50,
    num_beams: int = 5
) -> list:
    """
    Generate descriptions for multiple images.
    
    Args:
        image_paths: List of paths to input images
        model: BLIP captioning model
        processor: BLIP processor
        device: Device to run inference on
        max_length: Maximum length of generated caption
        num_beams: Number of beams for beam search
    
    Returns:
        List of dictionaries with generated descriptions
    """
    results = []
    
    for image_path in image_paths:
        if not os.path.exists(image_path):
            print(f"Warning: Image not found at {image_path}, skipping...")
            continue
        
        result = generate_description(
            image_path, model, processor, device, max_length, num_beams
        )
        results.append(result)
        print(f"✓ Generated description for: {image_path}")
    
    return results


def main():
    parser = argparse.ArgumentParser(description='Generate civic issue descriptions')
    parser.add_argument('--image', type=str, default=None,
                        help='Path to single input image')
    parser.add_argument('--images', type=str, nargs='+', default=None,
                        help='Paths to multiple input images')
    parser.add_argument('--model_name', type=str, 
                        default='Salesforce/blip-image-captioning-large',
                        help='HuggingFace model name for captioning')
    parser.add_argument('--device', type=str, default='cuda',
                        choices=['cuda', 'cpu'],
                        help='Device to run inference on')
    parser.add_argument('--max_length', type=int, default=50,
                        help='Maximum length of generated caption')
    parser.add_argument('--num_beams', type=int, default=5,
                        help='Number of beams for beam search')
    parser.add_argument('--prompt', type=str, default=None,
                        help='Optional text prompt to guide generation')
    parser.add_argument('--config', type=str, default=None,
                        help='Path to config.json to load parameters')
    parser.add_argument('--output', type=str, default=None,
                        help='Path to save description results (JSON)')
    args = parser.parse_args()
    
    # Load config if provided
    if args.config:
        with open(args.config, 'r') as f:
            config = json.load(f)
        
        # Override args with config values
        if 'model' in config and 'captioner_name' in config['model']:
            args.model_name = config['model']['captioner_name']
        
        if 'inference' in config:
            if 'caption_max_length' in config['inference']:
                args.max_length = config['inference']['caption_max_length']
            if 'caption_num_beams' in config['inference']:
                args.num_beams = config['inference']['caption_num_beams']
            if 'device' in config['inference']:
                args.device = config['inference']['device']
    
    # Check if image(s) provided
    if not args.image and not args.images:
        print("Error: Please provide either --image or --images argument")
        return
    
    # Load model
    model, processor, device = load_captioning_model(args.model_name, args.device)
    
    # Generate descriptions
    results = []
    if args.image:
        # Single image
        if not os.path.exists(args.image):
            print(f"Error: Image not found at {args.image}")
            return
        
        print(f"\nGenerating description for: {args.image}")
        result = generate_description(
            args.image,
            model,
            processor,
            device,
            max_length=args.max_length,
            num_beams=args.num_beams,
            prompt=args.prompt
        )
        
        # Print result
        print("\n" + "="*50)
        print("DESCRIPTION")
        print("="*50)
        print(f"Image: {result['image_path']}")
        print(f"Description: {result['description']}")
        print("="*50)
        
        results = [result]
    
    elif args.images:
        # Multiple images
        print(f"\nGenerating descriptions for {len(args.images)} images...")
        results = batch_generate_descriptions(
            args.images,
            model,
            processor,
            device,
            max_length=args.max_length,
            num_beams=args.num_beams
        )
        
        # Print results
        print("\n" + "="*50)
        print("DESCRIPTIONS")
        print("="*50)
        for result in results:
            print(f"\nImage: {result['image_path']}")
            print(f"Description: {result['description']}")
        print("="*50)
    
    # Save to file if specified
    if args.output:
        with open(args.output, 'w') as f:
            json.dump(results, f, indent=2)
        print(f"\nResults saved to: {args.output}")
    
    return results


if __name__ == "__main__":
    main()