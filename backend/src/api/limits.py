"""Checks on uploaded files."""

from fastapi import HTTPException

MAX_RESUME_BYTES = 10 * 1024 * 1024


def validate_resume_bytes(data: bytes) -> None:
    """Small enough, and a real PDF or DOCX (a zip) whatever the file is called."""
    if len(data) > MAX_RESUME_BYTES:
        raise HTTPException(413, f"That file is too large (max {MAX_RESUME_BYTES // (1024 * 1024)} MB)")
    if not (data[:5] == b"%PDF-" or data[:2] == b"PK"):
        raise HTTPException(400, "That file is not a PDF or DOCX")
