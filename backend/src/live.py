"""What every live room shares: one browser socket, speech in, speech out.

Messages (JSON unless noted)
  server -> browser: config, state, say {turn, seq, speaker, text} followed by binary
      PCM-16 for that sentence, say_end {turn}, stop {turn}, partial, final, idle, end, error,
      hearing {ok, message}: speech recognition was lost (offer typing) or is back,
      voice {ok, message}: our sound was lost (captions only) or is back
  browser -> server: binary PCM-16 16 kHz microphone audio, playing {turn, seq},
      played {turn}, code {text, done}, event {kind}, for discussions hold {down}, and for
      interviews mute {on} (again after every reconnect while muted), answer {text}, typing
"""

import asyncio
import json
import logging
import time
from contextlib import aclosing

from starlette.websockets import WebSocket, WebSocketDisconnect, WebSocketState
from websockets.exceptions import WebSocketException

from src.services.stt import SarvamSTT
from src.services.tts import SAMPLE_RATE, SarvamTTS, speakable

log = logging.getLogger("bodhi.live")

MAX_AUDIO_FRAME = 16_000   # 500 ms, the recogniser's limit
MAX_EVENTS = 300
STT_RETRY_SEC = 30         # between attempts to hear them again, in a room that can go on without

# session id -> the room currently serving it. A second tab takes over from the first.
ACTIVE: dict[str, "LiveSession"] = {}


class Utterance:
    """One stretch of speech from us, and how much of it was actually heard."""

    def __init__(self, uid: int, speaker: str = ""):
        self.id = uid
        self.speaker = speaker
        self.sentences: list[str] = []
        self.complete = False       # no more sentences are coming
        self.started: float | None = None
        self.bytes = 0
        self.seq = -1               # sentence now playing in the browser
        self.played = False

    @property
    def text(self) -> str:
        return " ".join(self.sentences)

    def heard(self) -> str:
        return self.text if self.played else " ".join(self.sentences[: self.seq + 1])

    def on_last_sentence(self) -> bool:
        return self.complete and self.seq >= len(self.sentences) - 1

    def overdue(self) -> bool:
        """The browser never reported the end (tab asleep, lost message)."""
        return (self.complete and self.started is not None
                and time.monotonic() > self.started + (self.bytes / 2 / SAMPLE_RATE or len(self.text) * 0.06) + 3)


class LiveSession:
    def __init__(self, ws: WebSocket, session: dict, store, api_key: str, on_end=None):
        self.ws = ws
        self.session = session
        self.store = store
        self.api_key = api_key
        self.on_end = on_end            # called once, when the session finishes by itself
        self.silent = False             # speech synthesis is down, so they read us
        self.stt: SarvamSTT | None = None
        self._send_lock = asyncio.Lock()
        self._tasks: set[asyncio.Task] = set()
        self._utterances = 0
        self._last_tick = time.monotonic()

    # ── for subclasses ────────────────────────────────────────────

    async def on_start(self) -> None: ...
    async def on_stt(self, event: dict) -> None: ...
    async def on_message(self, message: dict) -> None: ...
    async def on_audio(self, pcm: bytes) -> None: ...
    async def on_tick(self) -> None: ...
    async def on_stop(self) -> None: ...
    async def on_stt_lost(self) -> bool:
        """True if the room can go on without speech recognition."""
        return False

    # ── running ───────────────────────────────────────────────────

    async def run(self) -> None:
        sid = self.session["id"]
        ACTIVE[sid] = self
        try:
            await self.send(type="config", sample_rate=SAMPLE_RATE)
            await self.on_start()
            self.spawn(self._pump_stt())
            self.spawn(self._clock())
            await self._receive()
        except (WebSocketDisconnect, RuntimeError) as exc:
            log.info("[%s] browser went away: %s", sid, exc)
        finally:
            for t in self._tasks:
                t.cancel()
            await asyncio.gather(*self._tasks, return_exceptions=True)
            if self.stt:
                await self.stt.close()
            if ACTIVE.get(sid) is self:
                del ACTIVE[sid]
                await self.on_stop()
                await self.store.save(self.session)

    async def hand_over(self) -> None:
        """A newer connection is about to load this session: save everything, then leave."""
        ACTIVE.pop(self.session["id"], None)
        await self.on_stop()
        await self.store.save(self.session)
        await self.close(4000)

    @property
    def gone(self) -> bool:
        return WebSocketState.DISCONNECTED in (self.ws.client_state, self.ws.application_state)

    async def close(self, code: int = 1000) -> None:
        if not self.gone:
            await self.ws.close(code)

    async def finish(self) -> None:
        self.session["ended"] = True
        await self.store.save(self.session)
        await self.on_end(self.session)
        await self.send(type="end")
        await self.close()

    def spawn(self, coro) -> asyncio.Task:
        """Run something beside the socket loop. A crash is reported, never silent."""
        task = asyncio.create_task(coro)
        self._tasks.add(task)

        def done(t: asyncio.Task) -> None:
            self._tasks.discard(t)
            if not t.cancelled() and (exc := t.exception()) and not self.gone:
                log.error("[%s] background task failed", self.session["id"], exc_info=exc)

        task.add_done_callback(done)
        return task

    async def send(self, **message) -> None:
        async with self._send_lock:
            await self.ws.send_text(json.dumps(message, ensure_ascii=False))

    async def _voice(self, ok: bool) -> None:
        """Tell them, once each way, that our sound has gone or is back."""
        if self.silent is ok:
            self.silent = not ok
            await self.send(type="voice", ok=ok, message="" if ok else "The sound is not working right now. You can read what is said, and we carry on.")

    async def _receive(self) -> None:
        while True:
            m = await self.ws.receive()
            if m["type"] == "websocket.disconnect":
                return
            if pcm := m.get("bytes"):
                if len(pcm) <= MAX_AUDIO_FRAME and len(pcm) % 2 == 0:
                    await self.on_audio(pcm)
            elif text := m.get("text"):
                try:
                    message = json.loads(text)
                except json.JSONDecodeError:
                    continue
                if isinstance(message, dict):
                    if message.get("type") == "event":
                        self._record_event(message)
                    else:
                        await self.on_message(message)

    def _record_event(self, message: dict) -> None:
        """Camera and tab signals, judged in the browser. Kept quietly for the report."""
        events = self.session.setdefault("events", [])
        if len(events) < MAX_EVENTS:
            events.append({"kind": str(message.get("kind", ""))[:40], "at": round(self.session.get("elapsed", 0))})

    async def _pump_stt(self) -> None:
        while True:
            try:
                async for event in self.stt.events():
                    await self.on_stt(event)
                return
            except ConnectionError as exc:
                log.error("[%s] %s", self.session["id"], exc)
                if not await self.on_stt_lost():
                    await self.send(type="error", message="We can't hear you right now. Your session is saved, please try again in a minute.")
                    return await self.close(1011)
            await asyncio.sleep(STT_RETRY_SEC)

    async def _clock(self) -> None:
        self._last_tick = time.monotonic()
        while True:
            await asyncio.sleep(0.5)
            now = time.monotonic()
            self.session["elapsed"] = self.session.get("elapsed", 0.0) + now - self._last_tick
            self._last_tick = now
            await self.on_tick()

    # ── speaking ──────────────────────────────────────────────────

    def utterance(self, speaker: str = "") -> Utterance:
        self._utterances += 1
        return Utterance(self._utterances, speaker)

    async def speak(self, utt: Utterance, tts: SarvamTTS, sentences: asyncio.Queue, gate=None) -> None:
        """Play sentences from the queue (None ends it). `gate` is awaited once, just
        before the first audio leaves, so speech can wait for a candidate who resumed."""
        announced = -1

        async def announce(seq: int) -> None:
            nonlocal announced
            while announced < seq:
                announced += 1
                await self.send(type="say", turn=utt.id, seq=announced, speaker=utt.speaker, text=utt.sentences[announced])

        for attempt in (1,) if self.silent else (1, 2):
            first = announced + 1  # on a retry, carry on from the first sentence not yet voiced

            async def feed():
                for s in utt.sentences[first:]:
                    yield speakable(s)
                while not utt.complete:
                    s = await sentences.get()
                    if s is None:
                        utt.complete = True
                    elif spoken := speakable(s):
                        utt.sentences.append(s)
                        yield spoken

            try:
                async with aclosing(tts.stream(feed())) as voice:   # cut off half way, it stops at once
                    async for seq, pcm in voice:
                        if utt.started is None:
                            if gate:
                                await gate()
                            utt.started = time.monotonic()
                            await self._voice(True)
                        await announce(first + seq)
                        utt.bytes += len(pcm)
                        async with self._send_lock:
                            await self.ws.send_bytes(pcm)
                break
            except (OSError, WebSocketException) as exc:
                log.warning("[%s] speech synthesis attempt %d: %r", self.session["id"], attempt, exc)
        else:
            # No voice is not a reason to lose the session: finish this turn as captions.
            await self._voice(False)
            while not utt.complete:
                s = await sentences.get()
                utt.complete = s is None
                if s:
                    utt.sentences.append(s)
        utt.started = utt.started or time.monotonic()
        await announce(len(utt.sentences) - 1)
        await self.send(type="say_end", turn=utt.id)
