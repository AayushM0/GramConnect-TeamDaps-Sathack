"""
JanMitra Complete Pipeline
Integrated pipeline that combines domain classification and description generation
for civic issue images
"""

import os
import json
import argparse
from typing import Dict, Union
import torch
from PIL import Image
from torchvision import transforms
from transformers import (
    ViTForImageClassification,
    AutoProcessor,
    AutoModelForVision2Seq
)


class JanMitraPipeline:
    """Complete pipeline for civic issue image analysis."""
    
    def __init__(
        self,
        classifier_dir: str,
        captioner_name: str,
        device: str = 'cuda',
        config: dict | None = None
    ):
        """
        Initialize the JanMitra pipeline.
        
        Args:
            classifier_dir: Path to trained classifier model directory
            captioner_name: HuggingFace model name for captioning
            device: Device to run inference on
            config: Optional configuration dictionary
        """
        self.device = torch.device(device if torch.cuda.is_available() else 'cpu')
        self.config = config or {}
        
        print("Loading JanMitra Pipeline...")
        print(f"Device: {self.device}")
        
        # Load classifier
        self._load_classifier(classifier_dir)
        
        # Load captioner
        self._load_captioner(captioner_name)
        
        print("✓ Pipeline loaded successfully!")
    
    def _load_classifier(self, classifier_dir: str):
        """Load the domain classifier."""
        print(f"Loading classifier from: {classifier_dir}")
        
        # Load model
        self.classifier = ViTForImageClassification.from_pretrained(classifier_dir)
        self.classifier = self.classifier.to(self.device)
        self.classifier.eval()
        
        # Load label mapping
        label_file = os.path.join(classifier_dir, 'label_mapping.json')
        with open(label_file, 'r') as f:
            label_mapping = json.load(f)
        self.label_mapping = {int(k): v for k, v in label_mapping.items()}
        
        # Load preprocessing config
        preprocess_file = os.path.join(classifier_dir, 'preprocessing.json')
        with open(preprocess_file, 'r') as f:
            preprocess_config = json.load(f)
        
        # Create preprocessing transform
        image_size = preprocess_config['image_size']
        mean = preprocess_config['mean']
        std = preprocess_config['std']
        
        self.classifier_transform = transforms.Compose([
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=mean, std=std)
        ])
        
        print("✓ Classifier loaded")
    
    def _load_captioner(self, captioner_name: str):
        """Load the image captioning model."""
        print(f"Loading captioner: {captioner_name}")
        
        self.captioner_processor = AutoProcessor.from_pretrained(captioner_name)
        self.captioner = AutoModelForVision2Seq.from_pretrained(captioner_name)
        self.captioner = self.captioner.to(self.device)
        self.captioner.eval()
        
        print("✓ Captioner loaded")
    
    def predict_domain(self, image: Image.Image) -> Dict:
        """
        Predict the domain of a civic issue image.
        
        Args:
            image: PIL Image
        
        Returns:
            Dictionary with domain prediction results
        """
        # Preprocess image
        input_tensor = self.classifier_transform(image).unsqueeze(0)
        input_tensor = input_tensor.to(self.device)
        
        # Inference
        with torch.no_grad():
            outputs = self.classifier(pixel_values=input_tensor)
            logits = outputs.logits
            
            # Get probabilities
            probabilities = torch.nn.functional.softmax(logits, dim=-1)
            confidence, predicted_idx = torch.max(probabilities, dim=-1)
            
            predicted_idx = int(predicted_idx.item())
            confidence = confidence.item()
        
        # Get predicted label
        predicted_label = self.label_mapping[predicted_idx]
        
        # Get all class probabilities
        all_probabilities = {
            self.label_mapping[i]: float(probabilities[0][i].item())
            for i in range(len(self.label_mapping))
        }
        
        return {
            'domain': predicted_label,
            'confidence': round(confidence, 4),
            'all_probabilities': all_probabilities
        }
    
    def generate_description(
        self,
        image: Image.Image,
        max_length: int = 50,
        num_beams: int = 5
    ) -> str:
        """
        Generate a textual description of the civic issue.
        
        Args:
            image: PIL Image
            max_length: Maximum length of generated caption
            num_beams: Number of beams for beam search
        
        Returns:
            Generated description string
        """
        # Preprocess image
        inputs = self.captioner_processor(images=image, return_tensors="pt")
        inputs = {k: v.to(self.device) for k, v in inputs.items()}
        
        # Generate caption
        with torch.no_grad():
            output_ids = self.captioner.generate(
                **inputs,
                max_length=max_length,
                num_beams=num_beams,
                early_stopping=True
            )
        
        # Decode the generated caption
        caption = self.captioner_processor.batch_decode(output_ids, skip_special_tokens=True)[0]
        
        return caption
    
    def process_image(
        self,
        image_path: str,
        max_length: int = 50,
        num_beams: int = 5
    ) -> Dict:
        """
        Process a civic issue image through the complete pipeline.
        
        Args:
            image_path: Path to the input image
            max_length: Maximum length of generated caption
            num_beams: Number of beams for beam search
        
        Returns:
            Dictionary with complete results
        """
        # Load image
        image = Image.open(image_path).convert('RGB')
        
        # Step 1: Classify domain
        domain_result = self.predict_domain(image)
        
        # Step 2: Generate description
        description = self.generate_description(image, max_length, num_beams)
        
        # Combine results
        result = {
            'image_path': image_path,
            'domain': domain_result['domain'],
            'description': description,
            'confidence': domain_result['confidence'],
            'all_probabilities': domain_result['all_probabilities']
        }
        
        return result
    
    def process_batch(
        self,
        image_paths: list,
        max_length: int = 50,
        num_beams: int = 5
    ) -> list:
        """
        Process multiple images through the pipeline.
        
        Args:
            image_paths: List of paths to input images
            max_length: Maximum length of generated caption
            num_beams: Number of beams for beam search
        
        Returns:
            List of result dictionaries
        """
        results = []
        
        for image_path in image_paths:
            if not os.path.exists(image_path):
                print(f"Warning: Image not found at {image_path}, skipping...")
                continue
            
            result = self.process_image(image_path, max_length, num_beams)
            results.append(result)
            print(f"✓ Processed: {image_path}")
        
        return results


def load_config_from_file(config_path: str) -> dict:
    """Load configuration from JSON file."""
    with open(config_path, 'r') as f:
        return json.load(f)


def main():
    parser = argparse.ArgumentParser(
        description='JanMitra Complete Pipeline: Classify and describe civic issues'
    )
    parser.add_argument('--image', type=str, default=None,
                        help='Path to single input image')
    parser.add_argument('--images', type=str, nargs='+', default=None,
                        help='Paths to multiple input images')
    parser.add_argument('--classifier_dir', type=str, default='./janmitra_classifier',
                        help='Path to trained classifier directory')
    parser.add_argument('--captioner_name', type=str,
                        default='Salesforce/blip-image-captioning-large',
                        help='HuggingFace model name for captioning')
    parser.add_argument('--device', type=str, default='cuda',
                        choices=['cuda', 'cpu'],
                        help='Device to run inference on')
    parser.add_argument('--max_length', type=int, default=50,
                        help='Maximum length of generated caption')
    parser.add_argument('--num_beams', type=int, default=5,
                        help='Number of beams for beam search')
    parser.add_argument('--config', type=str, default=None,
                        help='Path to config.json to load parameters')
    parser.add_argument('--output', type=str, default=None,
                        help='Path to save pipeline results (JSON)')
    args = parser.parse_args()
    
    # Load config if provided
    config = None
    if args.config:
        config = load_config_from_file(args.config)
        
        # Override args with config values
        if 'output' in config and 'classifier_save_dir' in config['output']:
            args.classifier_dir = config['output']['classifier_save_dir']
        
        if 'model' in config and 'captioner_name' in config['model']:
            args.captioner_name = config['model']['captioner_name']
        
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
    
    # Check if classifier exists
    if not os.path.exists(args.classifier_dir):
        print(f"Error: Classifier not found at {args.classifier_dir}")
        print("Please train the classifier first using train_classifier.py")
        return
    
    # Initialize pipeline
    pipeline = JanMitraPipeline(
        classifier_dir=args.classifier_dir,
        captioner_name=args.captioner_name,
        device=args.device,
        config=config
    )
    
    print("\n" + "="*50)
    print("Processing civic issue images...")
    print("="*50 + "\n")
    
    # Process images
    results = []
    if args.image:
        # Single image
        if not os.path.exists(args.image):
            print(f"Error: Image not found at {args.image}")
            return
        
        result = pipeline.process_image(
            args.image,
            max_length=args.max_length,
            num_beams=args.num_beams
        )
        
        # Print result
        print("\n" + "="*50)
        print("PIPELINE RESULT")
        print("="*50)
        print(f"Image: {result['image_path']}")
        print(f"Domain: {result['domain']}")
        print(f"Description: {result['description']}")
        print(f"Confidence: {result['confidence']:.2%}")
        print("\nAll Domain Probabilities:")
        for domain, prob in result['all_probabilities'].items():
            print(f"  {domain}: {prob:.2%}")
        print("="*50)
        
        results = [result]
    
    elif args.images:
        # Multiple images
        results = pipeline.process_batch(
            args.images,
            max_length=args.max_length,
            num_beams=args.num_beams
        )
        
        # Print results
        print("\n" + "="*50)
        print("PIPELINE RESULTS")
        print("="*50)
        for i, result in enumerate(results, 1):
            print(f"\n[{i}] Image: {result['image_path']}")
            print(f"    Domain: {result['domain']}")
            print(f"    Description: {result['description']}")
            print(f"    Confidence: {result['confidence']:.2%}")
        print("="*50)
    
    # Save to file if specified
    if args.output:
        with open(args.output, 'w') as f:
            json.dump(results, f, indent=2)
        print(f"\nResults saved to: {args.output}")
    
    return results


if __name__ == "__main__":
    main()