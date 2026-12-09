"""Saved AI-tutor chat sessions (private to the signed-in user)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException
from sqlalchemy import delete, select

from app.api.deps import CurrentUser, DbDep
from app.models import ChatMessage, ChatSession

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.get("/sessions")
async def list_sessions(user: CurrentUser, db: DbDep) -> list[dict[str, Any]]:
    rows = (await db.execute(
        select(ChatSession).where(ChatSession.user_id == user.id).order_by(ChatSession.updated_at.desc()).limit(100)
    )).scalars().all()
    return [{"id": r.id, "title": r.title, "updated_at": r.updated_at.isoformat() + "Z"} for r in rows]


async def _owned(db, user, sid: int) -> ChatSession:
    row = (await db.execute(select(ChatSession).where(ChatSession.id == sid, ChatSession.user_id == user.id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return row


@router.get("/sessions/{sid}")
async def get_session_messages(sid: int, user: CurrentUser, db: DbDep) -> dict[str, Any]:
    s = await _owned(db, user, sid)
    msgs = (await db.execute(select(ChatMessage).where(ChatMessage.session_id == sid).order_by(ChatMessage.id))).scalars().all()
    return {
        "id": s.id,
        "title": s.title,
        "messages": [
            {"role": m.role, "content": m.content, "mode": (m.payload or {}).get("mode"), "sources": (m.payload or {}).get("sources", []),
             "followUps": (m.payload or {}).get("follow_ups", []), "quiz": (m.payload or {}).get("quiz", [])}
            for m in msgs
        ],
    }


@router.delete("/sessions/{sid}")
async def delete_session(sid: int, user: CurrentUser, db: DbDep) -> dict[str, bool]:
    await _owned(db, user, sid)
    await db.execute(delete(ChatMessage).where(ChatMessage.session_id == sid))
    await db.execute(delete(ChatSession).where(ChatSession.id == sid))
    await db.commit()
    return {"ok": True}
