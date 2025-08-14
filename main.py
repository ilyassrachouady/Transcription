import asyncio
import base64
import json
import logging
import re
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import torch
from faster_whisper import WhisperModel

# --- Configuration ---
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# FastAPI app setup
app = FastAPI(title="Real-time Transcription Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Whisper Model Configuration
MODEL_SIZE = "tiny.en"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
COMPUTE_TYPE = "float16" if DEVICE == "cuda" else "int8"

# Voice Command Keywords
COMMAND_KEYWORDS = {
    "next bullet": "NEXT_BULLET",
    "highlight": "HIGHLIGHT",
    "summarize": "SUMMARIZE",
    "new paragraph": "NEW_PARAGRAPH",
    "action item": "ACTION_ITEM",
}
COMMAND_PATTERN = re.compile(r'\b(' + '|'.join(COMMAND_KEYWORDS.keys()) + r')\b', re.IGNORECASE)


# --- Whisper Model Loading ---
try:
    logger.info(f"Loading Whisper model '{MODEL_SIZE}' on device '{DEVICE}' with compute type '{COMPUTE_TYPE}'...")
    model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)
    logger.info("✅ Whisper model loaded successfully.")
except Exception as e:
    logger.error(f"❌ Error loading Whisper model: {e}")
    model = None

# --- Transcription Manager ---
class TranscriptionManager:
    def __init__(self, websocket: WebSocket):
        self._websocket = websocket
        self._audio_buffer = bytearray()
        self._summary_buffer = []
        self._transcription_task = None
        self._summary_task = None
        self.last_transcription = ""

    async def start(self):
        self._transcription_task = asyncio.create_task(self.run_transcription())
        self._summary_task = asyncio.create_task(self.run_summarization_scheduler())

    async def stop(self):
        if self._transcription_task:
            self._transcription_task.cancel()
        if self._summary_task:
            self._summary_task.cancel()
        logger.info("Transcription and summary tasks stopped.")

    def add_audio_chunk(self, chunk: bytes):
        self._audio_buffer.extend(chunk)

    async def run_transcription(self):
        while True:
            if len(self._audio_buffer) > 16000 * 2:  # Process every ~2 seconds of audio
                await self.process_audio()
            await asyncio.sleep(0.1) # Short sleep to prevent a busy loop

    async def process_audio(self):
        if not model or len(self._audio_buffer) == 0:
            return

        audio_np = np.frombuffer(self._audio_buffer, dtype=np.int16).astype(np.float32) / 32768.0
        self._audio_buffer = bytearray() # Clear buffer after processing

        try:
            segments, info = model.transcribe(
                audio_np,
                beam_size=5,
                language="en",
                vad_filter=True,
                vad_parameters=dict(min_silence_duration_ms=500),
            )

            full_text = ""
            for segment in segments:
                full_text += segment.text + " "

            full_text = full_text.strip()

            if full_text:
                self.last_transcription = full_text
                logger.info(f"Transcription result: '{full_text}'")

                # Check for voice commands
                command_match = COMMAND_PATTERN.search(full_text.lower())
                if command_match:
                    command_phrase = command_match.group(0)
                    command_key = COMMAND_KEYWORDS[command_phrase]
                    await self.send_command_processed(command_key, full_text)
                else:
                    await self.send_transcription(full_text)
                    self._summary_buffer.append(full_text)

        except Exception as e:
            logger.error(f"Transcription failed: {e}")

    async def run_summarization_scheduler(self):
        while True:
            await asyncio.sleep(30)  # Generate summary every 30 seconds
            await self.generate_and_send_summary()

    async def generate_and_send_summary(self, manual_trigger=False):
        if not self._summary_buffer:
            if manual_trigger:
                await self.send_summary("Not enough text to summarize yet.")
            return

        full_text = " ".join(self._summary_buffer)
        self._summary_buffer = [] # Clear buffer after summarization

        # Simple extractive summary for MVP
        summary = ". ".join(full_text.split(". ")[:3]) + "."
        logger.info(f"Generated summary: '{summary}'")
        await self.send_summary(summary)

    async def send_transcription(self, text: str):
        response = {"type": "transcription", "text": text, "timestamp": asyncio.get_event_loop().time()}
        await self._websocket.send_text(json.dumps(response))

    async def send_summary(self, text: str):
        response = {"type": "summary", "text": text, "timestamp": asyncio.get_event_loop().time()}
        await self._websocket.send_text(json.dumps(response))

    async def send_command_processed(self, command: str, text: str):
        response = {
            "type": "command_processed",
            "command": {
                "command": command,
                "text": text
            }
        }
        await self._websocket.send_text(json.dumps(response))


# --- WebSocket Endpoint ---
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("WebSocket connection established.")
    manager = TranscriptionManager(websocket)
    await manager.start()

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message.get("type") == "audio_data":
                audio_chunk = base64.b64decode(message["audioData"])
                manager.add_audio_chunk(audio_chunk)

            elif message.get("type") == "voice_command":
                command = message.get("command")
                logger.info(f"Received command: {command}")
                if command == "generate_summary":
                    await manager.generate_and_send_summary(manual_trigger=True)

    except WebSocketDisconnect:
        logger.info("WebSocket connection closed.")
    except Exception as e:
        logger.error(f"An error occurred in the WebSocket connection: {e}")
    finally:
        await manager.stop()
        logger.info("Cleaned up transcription manager.")

# --- Health Check ---
@app.get("/health")
async def health_check():
    return {"status": "healthy", "model_loaded": model is not None}

# --- Main Entry Point ---
if __name__ == "__main__":
    import uvicorn
    if model is None:
        logger.error("Whisper model failed to load. The application may not function correctly.")

    uvicorn.run(app, host="0.0.0.0", port=3001)
