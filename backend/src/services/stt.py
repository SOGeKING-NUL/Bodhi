"""Streaming speech-to-text: Sarvam realtime WebSocket (saaras:v4)."""

import asyncio
import base64
import json
import logging
import os
import time
from typing import AsyncIterator
from urllib.parse import urlencode

import websockets

log = logging.getLogger("bodhi.stt")

URL = (os.getenv("SARVAM_WS_URL") or "wss://api.sarvam.ai") + "/speech-to-text-realtime/ws"
SAMPLE_RATE = 16000
# How long a pause ends the candidate's turn. Kept short because the session
# starts answering speculatively and takes it back if they carry on talking.
SILENCE_MS = int(os.getenv("STT_SILENCE_MS", "550"))

FAILURES = 4
HEALTHY_SEC = 20          # a connection that lasted this long is replaced at once
LONGEST_PAUSE_SEC = 5

# interview language -> (language_code, transcript style)
LANGUAGE = {
    "en": ("en-IN", "transcribe"),
    "hinglish": ("hi-IN", "translit"),   # Roman script
    "hi": ("hi-IN", "codemix"),          # Devanagari with English terms
}


class SarvamSTT:
    """`manual` = the caller marks speech with start()/stop() (hold-to-talk);
    otherwise the server detects when the speaker has finished."""

    def __init__(self, api_key: str, language: str = "en", keyterms: list[str] | None = None, manual: bool = False):
        code, mode = LANGUAGE.get(language, LANGUAGE["en"])
        params = {"language_code": code, "model": "saaras:v4", "stream_type": "fast", "mode": mode}
        if manual:
            params["endpointing"] = "manual"
        else:
            params["silence_duration_ms"] = SILENCE_MS
        if terms := [t[:64] for t in (keyterms or []) if t.strip()][:50]:
            params["keyterms"] = json.dumps(terms, ensure_ascii=False)
        self._url = f"{URL}?{urlencode(params)}"
        self._headers = {"api-subscription-key": api_key}
        self._ws = None
        self._closed = False

    async def events(self) -> AsyncIterator[dict]:
        """Yield server events, reconnecting on drops. Raises when FAILURES connections in a row
        gave us nothing, however politely they were closed."""
        failures = drops = 0       # connections in a row without one event, and without a healthy stretch
        while not self._closed:
            keepalive, opened, error = None, None, None
            try:
                async with websockets.connect(self._url, additional_headers=self._headers) as ws:
                    self._ws, opened = ws, time.monotonic()
                    failures += 1
                    keepalive = asyncio.create_task(self._keepalive())
                    async for raw in ws:
                        event = json.loads(raw)
                        if event.get("event") == "error":
                            log.error("STT error: %s", raw)
                            if event.get("status_code") in (401, 402):  # bad key or no credits: retrying cannot help
                                raise PermissionError(event.get("message"))
                            if event.get("is_fatal"):
                                raise ConnectionError(event.get("message", "speech recognition failed"))
                            continue
                        failures = 0
                        yield event
            except PermissionError as exc:
                raise ConnectionError(str(exc)) from exc
            except (OSError, websockets.exceptions.WebSocketException) as exc:
                failures += opened is None
                error = exc
            finally:
                self._ws = None
                if keepalive:
                    keepalive.cancel()
            if self._closed:
                return
            healthy = opened is not None and time.monotonic() - opened >= HEALTHY_SEC
            if healthy:
                failures = 0           # it may simply have had nothing to say
            log.warning("STT connection lost (%d without a word): %s", failures, error or "closed by the service")
            if failures >= FAILURES:
                raise ConnectionError("speech recognition is unavailable") from error
            drops = 0 if healthy else drops + 1
            if drops:
                await asyncio.sleep(min(LONGEST_PAUSE_SEC, 0.3 * 2 ** (drops - 1)))

    async def _keepalive(self) -> None:
        while True:  # 60 s without a message closes the socket, e.g. while muted
            await asyncio.sleep(25)
            await self._send({"event": "ping"})

    async def _send(self, message: dict) -> None:
        if ws := self._ws:
            try:
                await ws.send(json.dumps(message))
            except websockets.exceptions.ConnectionClosed:
                pass  # events() is already reconnecting

    async def audio(self, pcm: bytes) -> None:
        await self._send({"event": "audio_input", "audio": base64.b64encode(pcm).decode()})

    async def start(self) -> None:
        await self._send({"event": "speech_start"})

    async def stop(self) -> None:
        await self._send({"event": "speech_end"})

    async def close(self) -> None:
        self._closed = True
        if ws := self._ws:
            await ws.close()
