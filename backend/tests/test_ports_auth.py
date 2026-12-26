"""Clerk sign-in checks. Run: python -m tests.test_ports_auth"""

import asyncio
import time
from unittest.mock import patch

from tests import fakes

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import Depends, FastAPI, WebSocket
from fastapi.testclient import TestClient
from starlette.requests import Request
from starlette.websockets import WebSocketDisconnect

from src.api import auth

KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
JWKS = {"keys": [{**jwt.algorithms.RSAAlgorithm.to_jwk(KEY.public_key(), as_dict=True), "kid": "k1", "use": "sig"}]}


def token(kid: str = "k1", **claims) -> str:
    return jwt.encode({"sub": "user_1", "exp": time.time() + 600, **claims}, KEY, "RS256", headers={"kid": kid})


def clerk(fetch):
    """Clerk configured, with `fetch` in place of the HTTP call for its keys."""
    client = jwt.PyJWKClient("https://clerk.invalid/jwks")
    client.fetch_data = fetch
    return patch.multiple(auth, _CLERK_CONFIGURED=True, _jwks_client=client)


def unreachable():
    raise jwt.PyJWKClientConnectionError("timed out")


def api() -> TestClient:
    app = FastAPI()

    @app.get("/who")
    def who(user_id: str = Depends(auth.require_auth)):
        return user_id

    @app.websocket("/ws")
    async def ws(websocket: WebSocket):
        user_id = await auth.authenticate_websocket(websocket)
        await websocket.accept()
        await websocket.send_text(str(user_id))
        await websocket.close()

    return TestClient(app)


def test_fetching_keys_does_not_freeze_live_calls():
    def slow():
        time.sleep(0.5)
        return JWKS

    async def longest_gap() -> float:
        request = Request({"type": "http", "headers": [(b"authorization", f"Bearer {token()}".encode())]})
        check = asyncio.create_task(auth.verify_clerk_token(request=request))
        worst, last = 0.0, time.monotonic()
        while not check.done():
            await asyncio.sleep(0.01)
            worst, last = max(worst, time.monotonic() - last), time.monotonic()
        assert (await check)["sub"] == "user_1"
        return worst

    with clerk(slow):
        gap = asyncio.run(longest_gap())
    assert gap < 0.3, f"the event loop stood still for {gap:.2f}s"


def test_http_answers():
    ask = lambda t: api().get("/who", headers={"Authorization": f"Bearer {t}"}).status_code
    with clerk(lambda: JWKS):
        assert ask(token()) == 200
        assert ask(token(exp=time.time() - 600)) == 401
        assert ask(token(kid="someone-else")) == 401
        assert ask("nonsense") == 401
    with clerk(unreachable):
        assert ask(token()) == 503


def test_socket_refuses_the_handshake_only_when_clerk_is_down():
    """The client retries a refused handshake; an accepted socket with no user ends the session."""
    with clerk(lambda: JWKS):
        for t, user in ((token(), "user_1"), ("nonsense", "None")):
            with api().websocket_connect(f"/ws?token={t}") as ws:
                assert ws.receive_text() == user
    with clerk(unreachable):
        try:
            with api().websocket_connect(f"/ws?token={token()}"):
                raise AssertionError("the handshake went through")
        except WebSocketDisconnect as exc:
            assert exc.code == 1013


if __name__ == "__main__":
    fakes.run_all(globals())
