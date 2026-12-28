"""Streaming text-to-speech: Sarvam Bulbul over one reusable WebSocket per voice."""

import asyncio
import base64
import json
import logging
import os
import re
from typing import AsyncIterator

import websockets

log = logging.getLogger("bodhi.tts")

MODEL = os.getenv("SARVAM_TTS_MODEL", "bulbul:v3")
URL = (os.getenv("SARVAM_WS_URL") or "wss://api.sarvam.ai") + f"/text-to-speech/ws?model={MODEL}&send_completion_event=true"
SAMPLE_RATE = 24000  # PCM-16 mono, sent to the browser as is
LANGUAGE = {"en": "en-IN", "hinglish": "hi-IN", "hi": "hi-IN"}

_BIG_O = re.compile(r"\bO\(([^()]*(?:\([^()]*\))?[^()]*)\)")


def speakable(text: str) -> str:
    """Make model text safe to read aloud: no markdown, complexity in words."""
    def big_o(m: re.Match) -> str:
        x = m.group(1).replace("^2", " squared").replace("²", " squared").replace("^3", " cubed")
        return "order " + re.sub(r"[()*]", " ", x)

    text = _BIG_O.sub(big_o, text)
    text = re.sub(r"```.*?```", " ", text, flags=re.S)
    text = re.sub(r"[*_`#>|~]+", " ", text)
    text = text.replace("—", ", ").replace("–", ", ")
    text = re.sub(r"\s+", " ", text).strip()
    return re.sub(r" ([,.?!])", r"\1", text)


class SarvamTTS:
    def __init__(self, api_key: str, voice: str, language: str = "en", pace: float = 1.0):
        self._headers = {"api-subscription-key": api_key}
        self._config = {
            "target_language_code": LANGUAGE.get(language, "en-IN"),
            "speaker": voice,
            "pace": pace,
            "output_audio_codec": "linear16",
            "speech_sample_rate": str(SAMPLE_RATE),
        }
        self._ws = None
        self._lock = asyncio.Lock()

    async def connect(self) -> None:
        """Open the socket if it is not open. Cheap to call early, to warm it up."""
        async with self._lock:
            if self._ws is not None and self._ws.state.name == "OPEN":
                return
            self._ws = await websockets.connect(URL, additional_headers=self._headers)
            await self._ws.send(json.dumps({"type": "config", "data": self._config}))

    async def close(self) -> None:
        ws, self._ws = self._ws, None
        if ws is not None:
            await ws.close()

    async def stream(self, sentences: AsyncIterator[str]) -> AsyncIterator[tuple[int, bytes]]:
        """Yield (sentence index, pcm). Later sentences are synthesised while earlier
        ones stream, and the server answers in order with one completion per flush.
        The socket is ours alone until all of it has been read: a reply that is cut off leaves
        old audio queued on it, which the next reply would play as its own."""
        await self.connect()
        ws, self._ws = self._ws, None
        sent = done = 0
        all_sent = False

        async def feed() -> None:
            nonlocal sent, all_sent
            async for text in sentences:
                sent += 1
                await ws.send(json.dumps({"type": "text", "data": {"text": text}}))
                await ws.send(json.dumps({"type": "flush"}))
            all_sent = True

        feeder = asyncio.create_task(feed())
        stalled = 0.0
        try:
            while not (all_sent and done >= sent):
                if feeder.done() and (exc := feeder.exception()):
                    raise exc
                try:
                    async with asyncio.timeout(0.5):    # wait_for can swallow a cancel before Python 3.12
                        raw = await ws.recv()
                except TimeoutError:
                    stalled = stalled + 0.5 if done < sent else 0.0
                    if stalled >= 10:
                        raise ConnectionError("speech synthesis stalled")
                    continue
                stalled = 0.0
                message = json.loads(raw)
                if message["type"] == "audio":
                    if sent:
                        yield min(done, sent - 1), base64.b64decode(message["data"]["audio"])
                elif message["type"] == "error":
                    raise ConnectionError(f"speech synthesis failed: {message.get('data')}")
                elif message["type"] == "event" and message["data"].get("event_type") == "final":
                    done = min(done + 1, sent)
        finally:
            feeder.cancel()
            if all_sent and done >= sent and self._ws is None:
                self._ws = ws
            else:
                await ws.close()

    async def say(self, text: str) -> bytes:
        async def one():
            yield text
        return b"".join([pcm async for _, pcm in self.stream(one())])
