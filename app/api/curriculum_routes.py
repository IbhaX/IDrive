"""Curriculum, reference library and AI-instructor endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Query, Request, Response
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.api.deps import DbDep, OptionalUser
from app.schemas import InstructorIn, InstructorOut
from app.config import BASE_DIR, get_settings
from app.services import curriculum, instructor, offline
from app.web.pages import app_build

STATIC_DIR = BASE_DIR / "app" / "static"

router = APIRouter(tags=["curriculum"])
limiter = Limiter(key_func=get_remote_address)

_CACHE = "public, max-age=600"


def _not_found(what: str) -> HTTPException:
    return HTTPException(status_code=404, detail={"detail": f"{what} not found", "code": "not_found"})


@router.get("/api/curriculum")
async def outline(response: Response) -> dict[str, Any]:
    """Modules → chapters → items with titles; no lesson bodies."""
    response.headers["Cache-Control"] = _CACHE
    return curriculum.catalogue()


@router.get("/api/curriculum/lessons/{lesson_id}")
async def lesson(lesson_id: str, response: Response) -> dict[str, Any]:
    payload = curriculum.lesson_payload(lesson_id)
    if payload is None:
        raise _not_found("lesson")
    response.headers["Cache-Control"] = _CACHE
    return payload


@router.get("/api/curriculum/search-index")
async def curriculum_search_index(response: Response) -> dict[str, Any]:
    """Everything the on-device search needs when there is no connection."""
    response.headers["Cache-Control"] = "no-cache"
    return {"docs": curriculum.search_index()}


@router.get("/api/offline/manifest")
async def offline_manifest(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = "no-cache"
    return offline.manifest(app_build(STATIC_DIR))


@router.get("/api/curriculum/search")
async def search(q: str = Query(default="", max_length=80)) -> dict[str, Any]:
    return {"q": q, "results": curriculum.search(q)}


@router.get("/api/library/lights")
async def lights(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = _CACHE
    return {"lights": curriculum.lights_payload()}


@router.get("/api/library/vehicle")
async def vehicle(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = _CACHE
    return {"parts": curriculum.parts_payload()}


@router.get("/api/library/scenarios")
async def scenarios(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = _CACHE
    return {"scenarios": curriculum.scenarios_payload()}


@router.get("/api/library/signs")
async def sign_details(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = _CACHE
    return {"details": curriculum.sign_details_payload()}


@router.get("/api/library/speed-limits")
async def speed_limits(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = _CACHE
    return {"limits": curriculum.speed_limits_payload()}


@router.get("/api/library/references")
async def references(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = _CACHE
    return {"references": [{"id": k, **v.model_dump()} for k, v in curriculum.references().items()]}


@router.get("/api/instructor/config")
async def instructor_config(user: OptionalUser) -> dict[str, Any]:
    s = get_settings()
    return {"ai": bool(s.ai_api_key), "signedIn": user is not None}


@router.post("/api/instructor/ask", response_model=InstructorOut)
@limiter.limit(lambda: get_settings().rate_limit_ai)
async def ask(request: Request, body: InstructorIn, user: OptionalUser, db: DbDep) -> dict[str, Any]:
    """Grounded answer with citations. Guests and keyless deployments get
    search mode (sources only); signed-in users get the AI answer."""
    s = get_settings()
    learner: dict[str, Any] = {}
    if user is not None:
        from sqlalchemy import select
        from app.models import UserProfile
        row = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
        d = (row.data if row else None) or {}
        # only learning-relevant fields; never blood group, phone or emergency contact
        learner = {k: d.get(k, "") for k in ("learner_status", "licence_goal", "experience", "exam_date", "state")}
        learner["first_name"] = ((d.get("full_name") or user.name or "").split() or [""])[0]
    result = await instructor.ask(
        body.question,
        [t.model_dump() for t in body.history],
        api_key=s.ai_api_key,
        base_url=s.ai_base_url,
        model=s.ai_model,
        allow_ai=user is not None,
        site_url=s.ai_site_url,
        language=body.lang,
        learner=learner,
    )
    if user is not None and result.get("mode") == "ai":
        from app.models import ChatMessage, ChatSession, utcnow
        sess = None
        if body.session_id:
            sess = (await db.execute(select(ChatSession).where(ChatSession.id == body.session_id, ChatSession.user_id == user.id))).scalar_one_or_none()
        if sess is None:
            q = " ".join(body.question.split())
            sess = ChatSession(user_id=user.id, title=(q[:60] + "…") if len(q) > 60 else q)
            db.add(sess)
            await db.flush()
        sess.updated_at = utcnow()
        db.add(ChatMessage(session_id=sess.id, role="user", content=body.question))
        db.add(ChatMessage(session_id=sess.id, role="assistant", content=result.get("answer") or "", payload={
            "mode": result.get("mode"), "sources": result.get("sources", []), "follow_ups": result.get("follow_ups", []), "quiz": result.get("quiz", [])}))
        await db.commit()
        result["session_id"] = sess.id
    return result
