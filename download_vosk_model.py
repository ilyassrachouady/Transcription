#!/usr/bin/env python3
"""
Download Vosk models for offline transcription
Run this script to download the required models
"""

import os
import urllib.request
import zipfile
import sys

def download_file(url, filename):
    """Download file with progress"""
    print(f"Downloading {filename}...")
    
    def progress_hook(block_num, block_size, total_size):
        downloaded = block_num * block_size
        if total_size > 0:
            percent = min(100, (downloaded * 100) // total_size)
            sys.stdout.write(f"\rProgress: {percent}% ({downloaded}/{total_size} bytes)")
            sys.stdout.flush()
    
    urllib.request.urlretrieve(url, filename, progress_hook)
    print(f"\n✅ Downloaded {filename}")

def extract_zip(zip_path, extract_to="."):
    """Extract zip file"""
    print(f"Extracting {zip_path}...")
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        zip_ref.extractall(extract_to)
    print(f"✅ Extracted to {extract_to}")
    
    # Remove zip file
    os.remove(zip_path)
    print(f"🗑️  Removed {zip_path}")

def main():
    """Download and setup Vosk models"""
    print("🎤 Vosk Model Downloader")
    print("=" * 40)
    
    models = {
        'en-small': {
            'url': 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip',
            'filename': 'vosk-model-small-en-us-0.15.zip',
            'size': '40MB',
            'description': 'Small English model (recommended for MVP)'
        },
        'en-large': {
            'url': 'https://alphacephei.com/vosk/models/vosk-model-en-us-0.22-lgraph.zip',
            'filename': 'vosk-model-en-us-0.22-lgraph.zip', 
            'size': '128MB',
            'description': 'Large English model (better accuracy)'
        }
    }
    
    print("Available models:")
    for key, model in models.items():
        print(f"  {key}: {model['description']} ({model['size']})")
    
    # Download small English model by default
    model_choice = 'en-small'
    model = models[model_choice]
    
    print(f"\nDownloading {model_choice} model...")
    
    try:
        # Download model
        download_file(model['url'], model['filename'])
        
        # Extract model
        extract_zip(model['filename'])
        
        print(f"\n🎉 Model setup complete!")
        print(f"📁 Model directory: {model['filename'].replace('.zip', '')}")
        print(f"🚀 You can now run: python vosk_server.py")
        
    except Exception as e:
        print(f"\n❌ Error downloading model: {e}")
        print("💡 You can manually download from:")
        print(f"   {model['url']}")
        print("   Then extract the zip file in this directory")

if __name__ == "__main__":
    main()