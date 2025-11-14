"""
JanMitra Classifier Training Script
Trains a Vision Transformer (ViT) to classify civic issues into 4 domains:
electricity, water_supply, healthcare, education
"""

import os
import json
import argparse
from datetime import datetime
from pathlib import Path
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, random_split
from torchvision import transforms
from torchvision.datasets import ImageFolder
from transformers import (
    ViTImageProcessor,
    ViTForImageClassification,
    get_scheduler
)
import logging
from tqdm import tqdm
import numpy as np
from sklearn.metrics import (
    precision_recall_fscore_support,
    roc_auc_score
)


def load_config(config_path: str) -> dict:
    """Load configuration from JSON file."""
    with open(config_path, 'r') as f:
        return json.load(f)


def setup_logging(log_dir: str) -> logging.Logger:
    """Setup logging configuration."""
    os.makedirs(log_dir, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    log_file = os.path.join(log_dir, f"training_{timestamp}.log")
    
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(levelname)s - %(message)s',
        handlers=[
            logging.FileHandler(log_file),
            logging.StreamHandler()
        ]
    )
    return logging.getLogger(__name__)


def get_transforms(config: dict, is_train: bool = True):
    """Create image augmentation transforms."""
    image_size = config['dataset']['image_size']
    
    if is_train:
        # Training transforms with augmentation
        aug_config = config['augmentation']
        transform = transforms.Compose([
            transforms.Resize((image_size + 32, image_size + 32)),  # Slightly larger for cropping
            transforms.RandomCrop(image_size) if aug_config.get('random_crop', True) else transforms.CenterCrop(image_size),
            transforms.RandomHorizontalFlip(p=aug_config.get('horizontal_flip_prob', 0.5)),
            transforms.RandomRotation(degrees=aug_config.get('rotation_degrees', 15)),
            transforms.ColorJitter(
                brightness=aug_config['color_jitter'].get('brightness', 0.2),
                contrast=aug_config['color_jitter'].get('contrast', 0.2),
                saturation=aug_config['color_jitter'].get('saturation', 0.2),
                hue=aug_config['color_jitter'].get('hue', 0.1)
            ),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
    else:
        # Validation/test transforms (no augmentation)
        transform = transforms.Compose([
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
    
    return transform


def create_dataloaders(config: dict, logger: logging.Logger):
    """Create train and validation dataloaders."""
    dataset_path = config['dataset']['path']
    batch_size = config['dataset']['batch_size']
    num_workers = config['dataset']['num_workers']
    train_split = config['dataset']['train_split']
    
    logger.info(f"Loading dataset from: {dataset_path}")
    
    # Load full dataset
    full_dataset = ImageFolder(root=dataset_path)
    
    # Get class names and verify they match config
    class_names = full_dataset.classes
    expected_classes = config['model']['class_labels']
    logger.info(f"Found classes: {class_names}")
    
    # Calculate split sizes
    dataset_size = len(full_dataset)
    train_size = int(train_split * dataset_size)
    val_size = dataset_size - train_size
    
    logger.info(f"Total images: {dataset_size} (Train: {train_size}, Val: {val_size})")
    
    # Split dataset
    train_dataset, val_dataset = random_split(
        full_dataset, 
        [train_size, val_size],
        generator=torch.Generator().manual_seed(42)
    )
    
    # Apply transforms
    train_transform = get_transforms(config, is_train=True)
    val_transform = get_transforms(config, is_train=False)
    
    # Wrap datasets with transforms
    train_dataset.dataset.transform = train_transform
    val_dataset.dataset.transform = val_transform
    
    # Create dataloaders
    train_loader = DataLoader(
        train_dataset,
        batch_size=batch_size,
        shuffle=True,
        num_workers=num_workers,
        pin_memory=True
    )
    
    val_loader = DataLoader(
        val_dataset,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=True
    )
    
    return train_loader, val_loader, class_names


def create_model(config: dict, logger: logging.Logger):
    """Create and configure the ViT model."""
    model_name = config['model']['classifier_name']
    num_classes = config['model']['num_classes']
    
    logger.info(f"Loading model: {model_name}")
    
    # Load pre-trained ViT model
    model = ViTForImageClassification.from_pretrained(
        model_name,
        num_labels=num_classes,
        ignore_mismatched_sizes=True
    )
    
    # Optionally add dropout
    dropout = config['model'].get('dropout', 0.1)
    if hasattr(model, 'classifier') and dropout > 0:
        # Add dropout before classifier
        model.classifier = nn.Sequential(
            nn.Dropout(dropout),
            nn.Linear(model.config.hidden_size, num_classes)
        )
    
    logger.info(f"Model created with {num_classes} output classes")
    return model


def train_epoch(model, train_loader, optimizer, scheduler, device, epoch, logger):
    """Train for one epoch."""
    model.train()
    total_loss = 0
    correct = 0
    total = 0
    
    progress_bar = tqdm(train_loader, desc=f"Epoch {epoch}")
    
    for batch_idx, (images, labels) in enumerate(progress_bar):
        images, labels = images.to(device), labels.to(device)
        
        # Forward pass
        outputs = model(pixel_values=images, labels=labels)
        loss = outputs.loss
        
        # Backward pass
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        scheduler.step()
        
        # Calculate accuracy
        predictions = outputs.logits.argmax(dim=-1)
        correct += (predictions == labels).sum().item()
        total += labels.size(0)
        total_loss += loss.item()
        
        # Update progress bar
        progress_bar.set_postfix({
            'loss': f'{loss.item():.4f}',
            'acc': f'{100 * correct / total:.2f}%'
        })
    
    avg_loss = total_loss / len(train_loader)
    accuracy = 100 * correct / total
    
    logger.info(f"Epoch {epoch} - Train Loss: {avg_loss:.4f}, Train Acc: {accuracy:.2f}%")
    
    return avg_loss, accuracy


def validate(model, val_loader, device, epoch, logger):
    """Validate the model."""
    model.eval()
    total_loss = 0
    correct = 0
    total = 0
    all_labels = []
    all_predictions = []
    all_probabilities = []
    
    with torch.no_grad():
        for images, labels in tqdm(val_loader, desc=f"Validation {epoch}"):
            images, labels = images.to(device), labels.to(device)
            
            # Forward pass
            outputs = model(pixel_values=images, labels=labels)
            loss = outputs.loss
            
            # Calculate accuracy
            predictions = outputs.logits.argmax(dim=-1)
            correct += (predictions == labels).sum().item()
            total += labels.size(0)
            total_loss += loss.item()
            
            # Store outputs for additional metrics
            all_labels.append(labels.cpu())
            all_predictions.append(predictions.cpu())
            all_probabilities.append(torch.nn.functional.softmax(outputs.logits, dim=-1).cpu())
    
    avg_loss = total_loss / len(val_loader)
    accuracy = 100 * correct / total
    
    # Concatenate tensors
    labels_np = torch.cat(all_labels).numpy()
    predictions_np = torch.cat(all_predictions).numpy()
    probabilities_np = torch.cat(all_probabilities).numpy()
    
    precision, recall, f1, _ = precision_recall_fscore_support(
        labels_np,
        predictions_np,
        average='macro',
        zero_division=0
    )
    
    try:
        roc_auc = roc_auc_score(
            labels_np,
            probabilities_np,
            multi_class='ovr',
            average='macro'
        )
    except ValueError:
        roc_auc = float('nan')
    
    logger.info(
        "Epoch %d - Val Loss: %.4f, Val Acc: %.2f%%, Val Precision: %.4f, "
        "Val Recall: %.4f, Val F1: %.4f, Val ROC-AUC: %.4f",
        epoch,
        avg_loss,
        accuracy,
        precision,
        recall,
        f1,
        roc_auc
    )
    
    return {
        'loss': avg_loss,
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'roc_auc': roc_auc
    }


def save_model(model, config, class_names, save_dir, logger):
    """Save the trained model and associated files."""
    os.makedirs(save_dir, exist_ok=True)
    
    # Save model weights
    model.save_pretrained(save_dir)
    logger.info(f"Model saved to: {save_dir}")
    
    # Save label mapping
    label_mapping = {i: name for i, name in enumerate(class_names)}
    label_file = os.path.join(save_dir, 'label_mapping.json')
    with open(label_file, 'w') as f:
        json.dump(label_mapping, f, indent=2)
    logger.info(f"Label mapping saved to: {label_file}")
    
    # Save preprocessing config
    preprocess_config = {
        'image_size': config['dataset']['image_size'],
        'mean': [0.485, 0.456, 0.406],
        'std': [0.229, 0.224, 0.225]
    }
    preprocess_file = os.path.join(save_dir, 'preprocessing.json')
    with open(preprocess_file, 'w') as f:
        json.dump(preprocess_config, f, indent=2)
    logger.info(f"Preprocessing config saved to: {preprocess_file}")
    
    # Save training config
    config_file = os.path.join(save_dir, 'training_config.json')
    with open(config_file, 'w') as f:
        json.dump(config, f, indent=2)
    logger.info(f"Training config saved to: {config_file}")


def main():
    parser = argparse.ArgumentParser(description='Train JanMitra civic issue classifier')
    parser.add_argument('--config', type=str, default='config.json', 
                        help='Path to configuration file')
    parser.add_argument('--resume', type=str, default=None,
                        help='Path to checkpoint to resume training')
    args = parser.parse_args()
    
    # Load configuration
    config = load_config(args.config)
    
    # Setup logging
    logger = setup_logging(config['output']['logs_dir'])
    logger.info("=" * 50)
    logger.info("JanMitra Classifier Training")
    logger.info("=" * 50)
    
    # Set device
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    logger.info(f"Using device: {device}")
    
    # Create dataloaders
    train_loader, val_loader, class_names = create_dataloaders(config, logger)
    
    # Create model
    model = create_model(config, logger)
    model = model.to(device)
    
    # Setup optimizer and scheduler
    num_epochs = config['training']['epochs']
    learning_rate = config['training']['learning_rate']
    weight_decay = config['training']['weight_decay']
    
    optimizer = torch.optim.AdamW(
        model.parameters(),
        lr=learning_rate,
        weight_decay=weight_decay
    )
    
    num_training_steps = num_epochs * len(train_loader)
    lr_scheduler = get_scheduler(
        name="linear",
        optimizer=optimizer,
        num_warmup_steps=config['training']['warmup_steps'],
        num_training_steps=num_training_steps
    )
    
    logger.info(f"Training for {num_epochs} epochs")
    logger.info(f"Total training steps: {num_training_steps}")
    
    # Training loop
    best_val_acc = 0.0
    training_history = {
        'train_loss': [],
        'train_acc': [],
        'val_loss': [],
        'val_acc': [],
        'val_precision': [],
        'val_recall': [],
        'val_f1': [],
        'val_roc_auc': []
    }
    
    for epoch in range(1, num_epochs + 1):
        logger.info(f"\n{'='*50}")
        logger.info(f"Epoch {epoch}/{num_epochs}")
        logger.info(f"{'='*50}")
        
        # Train
        train_loss, train_acc = train_epoch(
            model, train_loader, optimizer, lr_scheduler, device, epoch, logger
        )
        
        # Validate
        val_metrics = validate(model, val_loader, device, epoch, logger)
        
        # Save history
        training_history['train_loss'].append(train_loss)
        training_history['train_acc'].append(train_acc)
        training_history['val_loss'].append(val_metrics['loss'])
        training_history['val_acc'].append(val_metrics['accuracy'])
        training_history['val_precision'].append(val_metrics['precision'])
        training_history['val_recall'].append(val_metrics['recall'])
        training_history['val_f1'].append(val_metrics['f1'])
        training_history['val_roc_auc'].append(val_metrics['roc_auc'])
        
        # Save best model
        if val_metrics['accuracy'] > best_val_acc:
            best_val_acc = val_metrics['accuracy']
            save_dir = config['output']['classifier_save_dir']
            save_model(model, config, class_names, save_dir, logger)
            logger.info("✓ New best model saved! Val Acc: %.2f%%, Val F1: %.4f, Val ROC-AUC: %.4f",
                        val_metrics['accuracy'], val_metrics['f1'], val_metrics['roc_auc'])
    
    # Save training history
    history_file = os.path.join(config['output']['logs_dir'], 'training_history.json')
    with open(history_file, 'w') as f:
        json.dump(training_history, f, indent=2)
    
    logger.info(f"\n{'='*50}")
    logger.info("Training completed!")
    logger.info(f"Best validation accuracy: {best_val_acc:.2f}%")
    logger.info(f"Model saved to: {config['output']['classifier_save_dir']}")
    logger.info(f"{'='*50}")


if __name__ == "__main__":
    main()
