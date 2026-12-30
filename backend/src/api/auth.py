"""Clerk JWT verification for FastAPI."""

from __future__ import annotations

import asyncio
import os
import logging

import jwt
from fastapi import Depends, HTTPException, Request, WebSocket, WebSocketException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

logger = logging.getLogger("bodhi.auth")

_security = HTTPBearer(auto_error=False)

# Cache the JWKS (public keys) from Clerk
_jwks_client: jwt.PyJWKClient | None = None


def _get_jwks_client() -> jwt.PyJWKClient:
    """Lazily create a JWKS client pointing to your Clerk instance."""
    global _jwks_client
    if _jwks_client is None:
        clerk_frontend_api = os.getenv("CLERK_FRONTEND_API_URL", "")
        if not clerk_frontend_api:
            raise RuntimeError(
                "CLERK_FRONTEND_API_URL is required "
                "(e.g. https://your-app.clerk.accounts.dev)"
            )
        jwks_url = f"{clerk_frontend_api}/.well-known/jwks.json"
        _jwks_client = jwt.PyJWKClient(jwks_url, timeout=10)
    return _jwks_client


FIRST_MESSAGE_SEC = 10      # how long a new socket may take to say who it is
_CLERK_CONFIGURED = bool(os.getenv("CLERK_FRONTEND_API_URL", "").strip())

# The anonymous-auth bypass is OFF by default and must be explicitly enabled for
# local development. This prevents a missing/forgotten CLERK_FRONTEND_API_URL in
# production from silently disabling authentication for the entire API.
_ALLOW_ANONYMOUS = os.getenv("BODHI_ALLOW_ANONYMOUS_AUTH", "").strip().lower() in (
    "1",
    "true",
    "yes",
)


def assert_auth_configured() -> None:
    """Fail fast at startup if auth is neither configured nor explicitly bypassed.

    Call this from the app's startup/lifespan. Without this guard, a deployment
    that forgets CLERK_FRONTEND_API_URL would fall through to anonymous access.
    """
    if not _CLERK_CONFIGURED and not _ALLOW_ANONYMOUS:
        raise RuntimeError(
            "Authentication is not configured. Set CLERK_FRONTEND_API_URL for "
            "production, or set BODHI_ALLOW_ANONYMOUS_AUTH=true to explicitly "
            "allow unauthenticated access in local development."
        )
    if _ALLOW_ANONYMOUS:
        logger.warning(
            "BODHI_ALLOW_ANONYMOUS_AUTH is enabled — all requests run as "
            "'anonymous'. This must NEVER be set in production."
        )


async def verify_clerk_token(request: Request) -> dict:
    """The claims of the request's Bearer JWT. Empty if there is none or Clerk is not configured."""
    auth_header = request.headers.get("Authorization") or ""
    return await _claims(auth_header.removeprefix("Bearer ") if auth_header.startswith("Bearer ") else "")


async def _claims(token: str) -> dict:
    if not _CLERK_CONFIGURED or not token:
        return {}

    try:
        # Fetches Clerk's keys over HTTP every few minutes. On the event loop that
        # would freeze every live call on this server, so it runs in a thread.
        signing_key = await asyncio.to_thread(_get_jwks_client().get_signing_key_from_jwt, token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            options={"verify_aud": False},
            leeway=60,
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.PyJWKClientConnectionError as e:
        logger.error("Could not reach Clerk for its signing keys: %s", e)
        raise HTTPException(status_code=503, detail="Sign-in is unavailable right now. Please try again.")
    except jwt.PyJWTError as e:  # wider than InvalidTokenError: also a key id Clerk does not know
        logger.warning("Invalid JWT: %s", e)
        raise HTTPException(status_code=401, detail="Invalid token")


def require_auth(
    claims: dict = Depends(verify_clerk_token),
) -> str:
    """Require authentication — returns the Clerk user_id (sub claim).

    In development (no CLERK_FRONTEND_API_URL set), returns 'anonymous'
    so endpoints work without a Clerk token.
    In production (Clerk configured), raises 401 if no valid token.
    """
    user_id = claims.get("sub", "")
    if not user_id:
        if not _CLERK_CONFIGURED and _ALLOW_ANONYMOUS:
            # Local dev only — explicitly opted in via BODHI_ALLOW_ANONYMOUS_AUTH.
            logger.debug("Auth bypassed (anonymous mode) — using 'anonymous'")
            return "anonymous"
        raise HTTPException(status_code=401, detail="Authentication required")
    return user_id


async def authenticate_websocket(websocket: WebSocket) -> str | None:
    """Accept the socket and authenticate it by its first message, {"type": "auth", "token": ...}.
    The token is never in the address: servers write addresses to their logs.

    Returns the authenticated user_id, or None if authentication fails.
    Raises WebSocketException when Clerk cannot be reached to decide, and
    WebSocketDisconnect when the browser leaves first.
    The caller is responsible for closing the socket when None is returned.
    Mirrors the anonymous-bypass policy of require_auth().
    """
    await websocket.accept()
    token = ""
    if _CLERK_CONFIGURED:
        try:
            first = await asyncio.wait_for(websocket.receive_json(), FIRST_MESSAGE_SEC)
            token = first["token"] if first["type"] == "auth" else ""
        except (asyncio.TimeoutError, ValueError, KeyError, TypeError):  # silent, or not our page
            return None
    try:
        claims = await _claims(token if isinstance(token, str) else "")
    except HTTPException as exc:
        if exc.status_code == 503:
            # Not the candidate's fault. The browser tries again after this code,
            # where "unauthenticated" would end their session.
            raise WebSocketException(code=1013, reason="Sign-in is unavailable right now") from exc
        # Expired/invalid token — treat as unauthenticated.
        return None

    user_id = claims.get("sub", "")
    if user_id:
        return user_id

    if not _CLERK_CONFIGURED and _ALLOW_ANONYMOUS:
        return "anonymous"
    return None
