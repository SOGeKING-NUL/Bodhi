"""The signed-in user: name, experience, resume and past sessions."""

import asyncio
from typing import Literal

from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from src.api.deps import Storage, Store, UserId
from src.api.limits import MAX_RESUME_BYTES, validate_resume_bytes
from src.document_parser import extract_text_from_file
from src.resume_parser import parse_resume

router = APIRouter(prefix="/api/me", tags=["me"])

# Labels stored before the rebuild.
_OLD_LEVELS = {"Intern": "fresher", "Junior": "1-3", "Mid-Level": "1-3", "Senior": "3-6"}


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=1, max_length=80)
    experience: Literal["fresher", "1-3", "3-6", "6+"] | None = None


def _profile(storage, user_id: str) -> dict:
    p = storage.get_profile(user_id)
    parsed = p["professional_summary"] or {}
    level = p["experience_level"]
    return {
        "full_name": p["full_name"] or "",
        "experience": _OLD_LEVELS.get(level, level) or parsed.get("experience"),
        "resume": {
            "file_name": p["resume_file_name"] or "Resume",
            "suggested_role": parsed.get("suggested_role") or parsed.get("primary_domain") or "",
            "skills": (parsed.get("technical_skills") or [])[:8],
        } if p["has_resume"] else None,
    }


@router.get("")
async def get_me(user_id: UserId, storage: Storage, store: Store):
    profile, rows = await asyncio.gather(
        asyncio.to_thread(_profile, storage, user_id), asyncio.to_thread(storage.history, user_id),
    )
    sessions = []
    for i, r in enumerate(rows):
        status = "report" if r["has_report"] else "ended"
        if not r["has_report"] and i < 5:  # only the newest few can still be held in Redis
            live = await store.load(r["id"]) or {}
            if live.get("ended"):
                status = "report"          # being written; the report page waits for it
            elif live.get("elapsed", 0) > 0:
                status = "live"
        sessions.append({
            "id": r["id"], "kind": r["kind"], "status": status, "score": r["score"], "started_at": r["started_at"],
            "title": r["title"] or f"{r['role']} at {r['company']}",
        })
    return {**profile, "sessions": sessions}


@router.patch("")
def update_me(body: ProfileUpdate, user_id: UserId, storage: Storage):
    storage.update_profile(user_id, body.full_name and body.full_name.strip(), body.experience)
    return _profile(storage, user_id)


@router.post("/resume", status_code=201)
async def upload_resume(user_id: UserId, storage: Storage, file: UploadFile = File(...)):
    name = (file.filename or "resume")[-200:]
    if not name.lower().endswith((".pdf", ".docx")):
        raise HTTPException(400, "Please upload a PDF or DOCX file")
    data = await file.read(MAX_RESUME_BYTES + 1)
    validate_resume_bytes(data)
    try:
        text = await asyncio.to_thread(extract_text_from_file, data, name)
    except Exception as exc:  # noqa: BLE001 - damaged or locked files raise all sorts
        raise HTTPException(422, "We could not open that file. Try exporting it as a new PDF.") from exc
    if len(text.strip()) < 50:
        raise HTTPException(422, "We found no text in that file. A scanned resume will not work, please upload the original.")
    try:
        parsed = await parse_resume(text)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(502, "We could not read your resume just now. Please try again.") from exc
    await asyncio.to_thread(storage.save_resume, user_id, text, parsed, data, name)
    return await asyncio.to_thread(_profile, storage, user_id)


@router.delete("/resume")
def delete_resume(user_id: UserId, storage: Storage):
    storage.delete_resume(user_id)
    return _profile(storage, user_id)
