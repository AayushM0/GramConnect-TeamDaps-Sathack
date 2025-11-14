"""
JanMitra Domain Prediction Script
Classifies civic issue images into one of 4 domains:
electricity, water_supply, healthcare, education
"""

import os
import json
import argparse
from typing import Dict, Tuple
import torch
from PIL import Image
from torchvision import transforms
from transformers import ViTForImageClassification


def load_model_and_config(model_dir: str) -> Tuple[ViTForImageClassification, dict, dict]:
    """Load trained model, label mapping, and preprocessing config."""
    
    # Load model
    model = ViTForImageClassification.from_pretrained(model_dir)
    model.eval()
    
    # Load label mapping
    label_file = os.path.join(model_dir, 'label_mapping.json')
    with open(label_file, 'r') as f:
        label_mapping = json.load(f)
    # Convert string keys to integers
    label_mapping = {int(k): v for k, v in label_mapping.items()}
    
    # Load preprocessing config
    preprocess_file = os.path.join(model_dir, 'preprocessing.json')
    with open(preprocess_file, 'r') as f:
        preprocess_config = json.load(f)
    
    return model, label_mapping, preprocess_config


def get_preprocessing_transform(preprocess_config: dict):
    """Create preprocessing transform from config."""
    image_size = preprocess_config['image_size']
    mean = preprocess_config['mean']
    std = preprocess_config['std']
    
    transform = transforms.Compose([
        transforms.Resize((image_size, image_size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=mean, std=std)
    ])
    
    return transform


def predict_image(
    image_path: str,
    model: ViTForImageClassification,
    label_mapping: dict,
    transform: transforms.Compose,
    device: str = 'cuda'
) -> Dict:
    """
    Predict the domain of a civic issue image.
    
    Args:
        image_path: Path to the input image
        model: Trained ViT model
        label_mapping: Dictionary mapping class indices to labels
        transform: Image preprocessing transform
        device: Device to run inference on
    
    Returns:
        Dictionary with prediction results
    """
    # Load and preprocess image
    image = Image.open(image_path).convert('RGB')
    input_tensor = transform(image).unsqueeze(0)  # Add batch dimension
    
    # Move to device
    device = torch.device(device if torch.cuda.is_available() else 'cpu')
    model = model.to(device)
    input_tensor = input_tensor.to(device)
    
    # Inference
    with torch.no_grad():
        outputs = model(pixel_values=input_tensor)
        logits = outputs.logits
        
        # Get probabilities
        probabilities = torch.nn.functional.softmax(logits, dim=-1)
        confidence, predicted_idx = torch.max(probabilities, dim=-1)
        
        predicted_idx = predicted_idx.item()
        confidence = confidence.item()
    
    # Get predicted label
    predicted_label = label_mapping[predicted_idx]
    
    # Get all class probabilities
    all_probabilities = {
        label_mapping[i]: float(probabilities[0][i].item())
        for i in range(len(label_mapping))
    }
    
    result = {
        'image_path': image_path,
        'predicted_domain': predicted_label,
        'confidence': round(confidence, 4),
        'all_probabilities': all_probabilities
    }
    
    return result


def main():
    parser = argparse.ArgumentParser(description='Predict civic issue domain')
    parser.add_argument('--image', type=str, required=True,
                        help='Path to input image')
    parser.add_argument('--model_dir', type=str, default='./janmitra_classifier',
                        help='Path to trained model directory')
    parser.add_argument('--device', type=str, default='cuda',
                        choices=['cuda', 'cpu'],
                        help='Device to run inference on')
    parser.add_argument('--output', type=str, default=None,
                        help='Path to save prediction results (JSON)')
    args = parser.parse_args()
    
    # Check if image exists
    if not os.path.exists(args.image):
        print(f"Error: Image not found at {args.image}")
        return
    
    # Check if model directory exists
    if not os.path.exists(args.model_dir):
        print(f"Error: Model directory not found at {args.model_dir}")
        print("Please train the model first using train_classifier.py")
        return
    
    print("Loading model...")
    model, label_mapping, preprocess_config = load_model_and_config(args.model_dir)
    transform = get_preprocessing_transform(preprocess_config)
    
    print(f"Predicting domain for: {args.image}")
    result = predict_image(
        args.image,
        model,
        label_mapping,
        transform,
        device=args.device
    )
    
    # Print results
    print("\n" + "="*50)
    print("PREDICTION RESULTS")
    print("="*50)
    print(f"Image: {result['image_path']}")
    print(f"Predicted Domain: {result['predicted_domain']}")
    print(f"Confidence: {result['confidence']:.2%}")
    print("\nAll Probabilities:")
    for domain, prob in result['all_probabilities'].items():
        print(f"  {domain}: {prob:.2%}")
    print("="*50)
    
    # Save to file if specified
    if args.output:
        with open(args.output, 'w') as f:
            json.dump(result, f, indent=2)
        print(f"\nResults saved to: {args.output}")
    
    # Return result for programmatic use
    return result


if __name__ == "__main__":
    main()
