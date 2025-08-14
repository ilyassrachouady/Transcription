#!/usr/bin/env python3
"""
AI Voice Transcription API Server using FastAPI and Vosk
Provides efficient speech recognition through REST API endpoints
"""

import os
import io
import json
import base64
import wave
from typing import List, Optional
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from vosk import Model, KaldiRecognizer

app = FastAPI(title="Vosk Transcription API")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Vosk model at startup
MODEL_PATH = "vosk-model-small-en-us-0.15"
try:
    if not os.path.exists(MODEL_PATH):
        raise Exception(f"Model directory {MODEL_PATH} not found. Please download the model first.")
    model = Model(MODEL_PATH)
    print("✓ Vosk model loaded successfully")
except Exception as e:
    print(f"❌ Error loading Vosk model: {str(e)}")
    model = None

class TranscriptionRequest(BaseModel):
    audio_data: str  # base64 encoded audio
    language: str = "en"

class TranscriptionResponse(BaseModel):
    text: str
    confidence: float
    keywords: List[str]
    language: str

def extract_keywords(text: str) -> List[str]:
    # Simple keyword extraction (can be enhanced later)
    words = text.lower().split()
    return [word for word in words if len(word) > 4]  # Simple example

@app.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(request: TranscriptionRequest):
    if not model:
        raise HTTPException(status_code=500, detail="Vosk model not loaded")
    
    try:
        # Decode base64 audio
        audio_bytes = base64.b64decode(request.audio_data)
        
        # Process as WAV
        wav_file = io.BytesIO(audio_bytes)
        with wave.open(wav_file, "rb") as wf:
            # Verify audio format
            if wf.getnchannels() != 1 or wf.getsampwidth() != 2 or wf.getcomptype() != "NONE":
                raise HTTPException(status_code=400, detail="Audio must be 16-bit mono PCM WAV")
            
            recognizer = KaldiRecognizer(model, wf.getframerate())
            recognizer.SetWords(True)
            
            # Process audio
            while True:
                data = wf.readframes(4000)
                if len(data) == 0:
                    break
                recognizer.AcceptWaveform(data)
            
            result = json.loads(recognizer.FinalResult())
            
            # Extract text and keywords
            text = result.get("text", "")
            keywords = extract_keywords(text)
            
            return TranscriptionResponse(
                text=text,
                confidence=result.get("confidence", 0.0),
                keywords=keywords,
                language=request.language
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription error: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "healthy", "model_loaded": model is not None}

if __name__ == "__main__":
    import uvicorn
    print("🎤 Starting Vosk Transcription API Server...")
    uvicorn.run(app, host="0.0.0.0", port=8000)