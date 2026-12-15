"""Text to speech with Groq Orpheus (the "online voice" the app can choose).

Orpheus speaks English (there is no Romanian model): Romanian text is read with an English
accent. The user picks this voice knowingly; the phone voice stays the offline default.

Limits (Groq docs, 2026-12): 200 characters per request, WAV only. Longer text is split at
sentence / word boundaries, the pieces are generated in parallel and the WAVs are joined.
"""

import asyncio
import logging
import re
import struct
from typing import Protocol

import groq

from app.assistant.groq_client import AssistantUnavailable, get_groq
from app.config import get_settings

logger = logging.getLogger(__name__)

TTS_CHUNK_CHARS = 200


def split_for_tts(text: str, limit: int = TTS_CHUNK_CHARS) -> list[str]:
    """Pieces of at most `limit` characters, cut at sentence ends, else at spaces."""
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []
    sentences = re.split(r"(?<=[.!?;:])\s+", text)
    pieces: list[str] = []
    current = ""
    for sentence in sentences:
        words = sentence.split(" ")
        for word in words:
            while len(word) > limit:  # a single absurdly long "word"
                if current:
                    pieces.append(current)
                    current = ""
                pieces.append(word[:limit])
                word = word[limit:]
            candidate = f"{current} {word}" if current else word
            if len(candidate) <= limit:
                current = candidate
            else:
                pieces.append(current)
                current = word
        # prefer to start a new piece at a sentence end when the next one would not fit
        if current and len(current) > limit * 0.6:
            pieces.append(current)
            current = ""
    if current:
        pieces.append(current)
    return [p for p in pieces if p]


def _pcm_and_format(wav: bytes) -> tuple[bytes, bytes]:
    """(fmt chunk body, PCM data) from a RIFF/WAVE file, skipping LIST and other chunks."""
    if wav[:4] != b"RIFF" or wav[8:12] != b"WAVE":
        raise ValueError("not a WAV file")
    pos, fmt, data = 12, b"", b""
    while pos + 8 <= len(wav):
        cid, size = wav[pos : pos + 4], struct.unpack("<I", wav[pos + 4 : pos + 8])[0]
        body = wav[pos + 8 : pos + 8 + size]
        if cid == b"fmt ":
            fmt = body
        elif cid == b"data":
            data = body
        pos += 8 + size + (size % 2)  # chunks are word aligned
    if not fmt:
        raise ValueError("WAV without fmt chunk")
    return fmt, data


def merge_wavs(wavs: list[bytes]) -> bytes:
    """Concatenate WAVs of the same format into one (minimal RIFF: fmt + data)."""
    if len(wavs) == 1:
        return wavs[0]
    fmt, pcm = b"", bytearray()
    for wav in wavs:
        f, d = _pcm_and_format(wav)
        if fmt and f != fmt:
            raise ValueError("WAV pieces have different formats")
        fmt = f
        pcm += d
    body = b"WAVE" + b"fmt " + struct.pack("<I", len(fmt)) + fmt
    body += b"data" + struct.pack("<I", len(pcm)) + bytes(pcm)
    return b"RIFF" + struct.pack("<I", len(body)) + body


class Synthesizer(Protocol):
    async def __call__(self, text: str, voice: str) -> bytes: ...


async def _one(text: str, voice: str) -> bytes:
    response = await get_groq().audio.speech.create(
        model=get_settings().groq_tts_model, voice=voice, input=text, response_format="wav"
    )
    return await response.read()


async def groq_speak(text: str, voice: str) -> bytes:
    pieces = split_for_tts(text)
    if not pieces:
        raise AssistantUnavailable("Nothing to say")
    try:
        wavs = await asyncio.gather(*(_one(p, voice) for p in pieces))
        return merge_wavs(list(wavs))
    except groq.APIError as exc:
        logger.warning("groq tts failed: %s", type(exc).__name__)
        raise AssistantUnavailable("The online voice is unavailable, try again") from exc
    except ValueError as exc:
        logger.warning("groq tts returned unexpected audio: %s", exc)
        raise AssistantUnavailable("The online voice is unavailable, try again") from exc


def get_synthesizer() -> Synthesizer:
    return groq_speak
