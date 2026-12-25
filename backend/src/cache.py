"""Live session store. The whole session (conversation, round, scores, metrics)
is written here after every turn, so a dropped call or a server restart resumes
where it stopped."""

import json
import logging
import os
import time

import redis.asyncio as redis

log = logging.getLogger("bodhi.cache")

TTL_SEC = int(os.getenv("SESSION_TTL_SEC", "7200"))


class SessionStore:
    """Redis when it is reachable, otherwise a dict in this process."""

    def __init__(self, client: "redis.Redis | None"):
        self._r = client
        # ponytail: the fallback loses live sessions on restart; it exists so one
        # missing env var degrades resume instead of taking the product down.
        self._mem: dict[str, tuple[float, str]] = {}

    @classmethod
    async def create(cls, url: str) -> "SessionStore":
        client = redis.from_url(url, decode_responses=True, socket_connect_timeout=5, socket_timeout=5,
                                health_check_interval=30)
        try:
            await client.ping()
            log.info("Redis connected")
            return cls(client)
        except Exception as exc:  # noqa: BLE001
            log.error("REDIS IS NOT REACHABLE (%s). Live sessions are kept in memory and will NOT survive a restart.", exc)
            return cls(None)

    @property
    def durable(self) -> bool:
        return self._r is not None

    async def save(self, session: dict) -> None:
        key, raw = f"live:{session['id']}", json.dumps(session)
        if self._r:
            try:
                await self._r.setex(key, TTL_SEC, raw)
                return
            except Exception as exc:  # noqa: BLE001 - a blip must not kill a live call
                log.error("could not save session %s: %s", session["id"], exc)
                return
        self._mem = {k: v for k, v in self._mem.items() if v[0] > time.time()}
        self._mem[key] = (time.time() + TTL_SEC, raw)

    async def load(self, session_id: str) -> dict | None:
        key = f"live:{session_id}"
        if self._r:
            raw = await self._r.get(key)
        else:
            expires, raw = self._mem.get(key, (0, None))
            raw = raw if expires > time.time() else None
        return json.loads(raw) if raw else None

    async def close(self) -> None:
        if self._r:
            await self._r.aclose()
