"""
main.py
FastAPI application exposing the KSP Multi-Agent routing logic via REST API.
Supports bilingual Kannada/English queries via deep-translator.
"""
from dotenv import load_dotenv
load_dotenv()  

from fastapi import FastAPI

import re

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from deep_translator import GoogleTranslator

import os
import base64
from elevenlabs.client import ElevenLabs

# Initialize ElevenLabs client
elevenlabs_client = ElevenLabs(api_key=os.getenv("ELEVENLABS_API_KEY"))

from backend.agents.router_agent import route_and_execute

app = FastAPI(
    title="KSP AI Backend",
    description="Karnataka State Police AI-powered multi-agent query system",
    version="1.0.0",
)

# CORS middleware for local frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    voice_gender: str = "female"


# Regex pattern for Kannada Unicode block
KANNADA_PATTERN = re.compile(r"[\u0C80-\u0CFF]")


def detect_and_translate(text: str) -> tuple[str, bool]:
    """
    Detects if text contains Kannada characters.
    If so, translates to English and returns (translated_text, True).
    Otherwise, returns (original_text, False).
    """
    is_kannada = bool(KANNADA_PATTERN.search(text))
    if is_kannada:
        translated = GoogleTranslator(source="kn", target="en").translate(text)
        return translated, True
    return text, False


@app.get("/health")
def health_check():
    return {"status": "KSP AI Backend Active"}


def generate_audio_base64(text: str, gender: str) -> str:
    """
    Generate audio for the given text using ElevenLabs,
    supporting multilingual models like Kannada.
    Returns a base64 encoded audio string or None if it fails.
    """
    try:
        voice_id = "Brian" if gender.lower() == "male" else "Rachel"
        audio_generator = elevenlabs_client.generate(
            text=text,
            voice=voice_id,
            model="eleven_multilingual_v2"
        )
        audio_bytes = b"".join(audio_generator)
        return base64.b64encode(audio_bytes).decode('utf-8')
    except Exception as e:
        print(f"ElevenLabs TTS failed: {e}")
        return None


@app.post("/chat")
def chat(request: ChatRequest):
    try:
        # Detect language and translate Kannada to English if needed
        english_query, is_kannada = detect_and_translate(request.message)

        # Route the English query to the multi-agent system
        full_text_response = route_and_execute(english_query)

        # Translate response back to Kannada if the input was Kannada
        if is_kannada:
            full_text_response = GoogleTranslator(source="en", target="kn").translate(full_text_response)

        # Extract only the first sentence for audio generation
        short_summary = full_text_response.split('.')[0] + '.'
        audio_base64 = generate_audio_base64(short_summary, request.voice_gender)

        return {"response": full_text_response, "is_kannada": is_kannada, "audio_base64": audio_base64}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent processing failed: {e}")
