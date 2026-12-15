"""Online voice: text splitting, WAV merging and the /v1/voice/speak endpoint (Groq faked)."""

import struct
from typing import Any

import httpx
import pytest

from app.assistant.tts import get_synthesizer, merge_wavs, split_for_tts
from app.main import create_app


def wav(pcm: bytes, with_list: bool = True) -> bytes:
    fmt = struct.pack("<HHIIHH", 1, 1, 24000, 48000, 2, 16)
    chunks = b"fmt " + struct.pack("<I", len(fmt)) + fmt
    if with_list:  # Groq adds a LIST chunk before data
        info = b"INFOISFT\x05\x00\x00\x00groq\x00\x00"
        chunks += b"LIST" + struct.pack("<I", len(info)) + info
    chunks += b"data" + struct.pack("<I", len(pcm)) + pcm
    return b"RIFF" + struct.pack("<I", 4 + len(chunks)) + b"WAVE" + chunks


def test_split_keeps_short_text_whole() -> None:
    assert split_for_tts("  Am notat   acid oxalic. ") == ["Am notat acid oxalic."]


def test_split_respects_limit_and_words() -> None:
    text = "Stupul trei are matca. " * 20
    pieces = split_for_tts(text, limit=60)
    assert all(len(p) <= 60 for p in pieces)
    assert " ".join(pieces) == text.strip()


def test_split_cuts_a_huge_word() -> None:
    pieces = split_for_tts("a" * 450, limit=200)
    assert [len(p) for p in pieces] == [200, 200, 50]


def test_merge_joins_pcm_and_drops_list() -> None:
    merged = merge_wavs([wav(b"\x01\x00\x02\x00"), wav(b"\x03\x00")])
    assert merged[:4] == b"RIFF" and merged[8:12] == b"WAVE"
    assert merged.endswith(b"data" + struct.pack("<I", 6) + b"\x01\x00\x02\x00\x03\x00")
    assert b"LIST" not in merged
    assert struct.unpack("<I", merged[4:8])[0] == len(merged) - 8


def test_merge_single_is_untouched() -> None:
    one = wav(b"\x01\x00")
    assert merge_wavs([one]) is one


@pytest.fixture
async def tts_client() -> Any:
    calls: list[tuple[str, str]] = []

    async def fake(text: str, voice: str) -> bytes:
        calls.append((text, voice))
        return wav(b"\x00\x00")

    app = create_app()
    app.dependency_overrides[get_synthesizer] = lambda: fake
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c, calls


async def test_speak_returns_wav(tts_client: Any, make_token: Any) -> None:
    client, calls = tts_client
    r = await client.post(
        "/v1/voice/speak",
        headers={"Authorization": f"Bearer {make_token()}"},
        json={"text": " Am notat acid oxalic. ", "voice": "troy"},
    )
    assert r.status_code == 200, r.text
    assert r.headers["content-type"] == "audio/wav"
    assert r.content[:4] == b"RIFF"
    assert calls == [("Am notat acid oxalic.", "troy")]


async def test_speak_default_voice_and_validation(tts_client: Any, make_token: Any) -> None:
    client, calls = tts_client
    auth = {"Authorization": f"Bearer {make_token()}"}
    assert (
        await client.post("/v1/voice/speak", headers=auth, json={"text": "Salut"})
    ).status_code == 200
    assert calls[-1] == ("Salut", "hannah")
    assert (
        await client.post("/v1/voice/speak", headers=auth, json={"text": ""})
    ).status_code == 422
    bad = await client.post("/v1/voice/speak", headers=auth, json={"text": "x", "voice": "nobody"})
    assert bad.status_code == 422


async def test_speak_requires_login(tts_client: Any) -> None:
    client, _ = tts_client
    assert (await client.post("/v1/voice/speak", json={"text": "Salut"})).status_code == 401
