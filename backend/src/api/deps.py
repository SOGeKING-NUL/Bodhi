"""Shared resources live on app.state; routes take them as parameters."""

from typing import Annotated

from fastapi import Depends, Request

from src.api.auth import require_auth
from src.cache import SessionStore
from src.storage import BodhiStorage


def _storage(request: Request) -> BodhiStorage:
    return request.app.state.storage


def _store(request: Request) -> SessionStore:
    return request.app.state.store


UserId = Annotated[str, Depends(require_auth)]
Storage = Annotated[BodhiStorage, Depends(_storage)]
Store = Annotated[SessionStore, Depends(_store)]
