# download_model.py
import os
from faster_whisper import WhisperModel

# Get model name from environment variable, default to "tiny.en"
model_name = os.getenv("WHISPER_MODEL", "tiny.en")

print(f"Downloading faster-whisper model: {model_name}...")

# This will download the model to the default cache directory
# The location is typically ~/.cache/huggingface/hub/ or similar,
# but faster-whisper handles the specifics.
# By running this during the Docker build, the model is baked into the image layer.
try:
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    print(f"Model {model_name} downloaded and cached successfully.")
except Exception as e:
    print(f"Error downloading model: {e}")
    exit(1)
