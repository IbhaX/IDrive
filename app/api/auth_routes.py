"""Account registration, login, logout and the current-user endpoint."""

from __future__ import annotations

from typing import Annotated, Optional

from fastapi import APIRouter, Header, HTTPException, Request, Response
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.api.deps import CurrentUser, DbDep
from app.config import get_settings
from app.models import User
from app.schemas import (
    AuthConfigOut,
    AuthOut,
    GoogleIn,
    LoginIn,
    OkOut,
    RegisterIn,
    UserOut,
)
from app.services import auth as auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])

def _ibhax_sso_identity(request: Request) -> dict | None:
    import os, json, base64, hashlib, hmac
    secret = get_settings().ibhax_sso_secret
    token = request.cookies.get("ibhax_sso", "")
    if not secret or "." not in token:
        return None
    raw, sig = token.rsplit(".", 1)
    expected = base64.urlsafe_b64encode(hmac.new(secret.encode(), raw.encode(), hashlib.sha256).digest()).rstrip(b"=").decode("ascii")
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        payload = json.loads(base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)))
        from datetime import datetime, timezone
        if payload.get("iss") != "https://ibhax.com" or int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
            return None
        if payload.get("email_verified") is not True or not payload.get("email") or not payload.get("sub"):
            return None
        return payload
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


async def _assert_central_session(request: Request) -> None:
    """Require the central iAuth session to remain active before issuing an app session."""
    token = request.cookies.get("ibhax_sso", "")
    if not token:
        raise HTTPException(401, "IbhaX identity session missing")
    import httpx
    try:
        async with httpx.AsyncClient(timeout=3) as client:
            result = await client.post("http://127.0.0.1:8007/api/v1/introspect", json={"token": token})
        if result.status_code != 200:
            raise HTTPException(401, "IbhaX identity session expired or revoked")
    except httpx.HTTPError as exc:
        raise HTTPException(503, "Central identity service unavailable") from exc


async def _link_iauth_account(request: Request, user: User) -> None:
    import httpx
    secret = get_settings().ibhax_sso_secret
    token = request.cookies.get("ibhax_sso", "")
    if not secret or not token:
        raise HTTPException(503, "IAuth account linking is not configured")
    async with httpx.AsyncClient(timeout=3) as client:
        response = await client.post(
            "http://127.0.0.1:8007/api/v1/app/link",
            headers={"X-IbhaX-App-Secret": secret},
            json={"token": token, "app_key": "idrive", "local_user_id": str(user.id),
                  "local_email": user.email, "local_role": user.role or "user",
                  "local_status": user.status or "active"},
        )
    if response.status_code != 200:
        raise HTTPException(503, "IAuth could not link the iDrive profile")


@router.post("/sso", response_model=AuthOut)
async def sso_exchange(request: Request, db: DbDep) -> AuthOut:
    """Create a local basic-user account/session from the central SSO identity."""
    from sqlalchemy import select
    claims = _ibhax_sso_identity(request)
    if claims:
        await _assert_central_session(request)
    if not claims:
        raise HTTPException(401, "IbhaX session missing or expired")
    email = str(claims["email"]).strip().lower()
    user = await db.scalar(select(User).where(User.email == email))
    if user is None:
        from app.security import hash_password
        user = User(email=email, password_hash=hash_password(secrets.token_urlsafe(32)),
                    name=str(claims.get("name") or email.split("@")[0])[:128],
                    role="user", status="active")
        db.add(user)
        await db.flush()
    if user.status == "blocked":
        raise _BLOCKED
    await auth_service.sync_admin(db, user)
    await _link_iauth_account(request, user)
    token = await auth_service.create_session(db, user.id, request.headers.get("user-agent", ""))
    return AuthOut(token=token, user=_user_out(user))


limiter = Limiter(key_func=get_remote_address)


def _user_out(u: User) -> UserOut:
    return UserOut(id=u.id, email=u.email, name=u.name, lang=u.lang, role="admin" if auth_service.is_admin(u) else "user")


_BLOCKED = HTTPException(status_code=403, detail={"detail": "this account has been blocked", "code": "account_blocked"})


@router.post("/register", response_model=AuthOut, status_code=201)
@limiter.limit(lambda: get_settings().rate_limit_auth)
async def register(request: Request, body: RegisterIn, db: DbDep) -> AuthOut:
    raise HTTPException(410, "Authentication is managed exclusively by IAuth. Continue at https://iauth.ibhax.com.")
    try:
        user = await auth_service.register(db, body.email, body.password, body.name)
    except ValueError as e:
        code = "email_taken" if "registered" in str(e) else "invalid_email"
        raise HTTPException(status_code=400, detail={"detail": str(e), "code": code})
    await auth_service.save_attribution(db, user.id, body.attr)
    await auth_service.sync_admin(db, user)
    token = await auth_service.create_session(
        db, user.id, request.headers.get("user-agent", "")
    )
    return AuthOut(token=token, user=_user_out(user))


@router.post("/login", response_model=AuthOut)
@limiter.limit(lambda: get_settings().rate_limit_auth)
async def login(request: Request, body: LoginIn, db: DbDep) -> AuthOut:
    raise HTTPException(410, "Authentication is managed exclusively by IAuth. Continue at https://iauth.ibhax.com.")
    try:
        user = await auth_service.login(db, body.email, body.password)
    except auth_service.AccountBlocked:
        raise _BLOCKED
    if user is None:
        # Same message either way - never reveal whether the email exists.
        raise HTTPException(
            status_code=401,
            detail={"detail": "invalid email or password", "code": "bad_credentials"},
        )
    await auth_service.sync_admin(db, user)
    token = await auth_service.create_session(
        db, user.id, request.headers.get("user-agent", "")
    )
    return AuthOut(token=token, user=_user_out(user))


@router.post("/logout", response_model=OkOut)
async def logout(
    request: Request, db: DbDep, authorization: Annotated[Optional[str], Header()] = None
) -> OkOut:
    from app.api.deps import _bearer
    await auth_service.logout(db, _bearer(authorization))
    return OkOut()


@router.get("/me", response_model=UserOut)
async def me(user: CurrentUser, db: DbDep) -> UserOut:
    return _user_out(await auth_service.sync_admin(db, user))


@router.delete("/me", response_model=OkOut)
@limiter.limit(lambda: get_settings().rate_limit_auth)
async def delete_me(request: Request, user: CurrentUser, db: DbDep) -> OkOut:
    """Delete the signed-in account, its sessions, progress and attribution."""
    await auth_service.delete_account(db, user)
    return OkOut()


@router.get("/config", response_model=AuthConfigOut)
async def auth_config() -> AuthConfigOut:
    """Public client-side auth config (GIS client id, or empty = disabled)."""
    return AuthConfigOut(google_client_id="")


@router.post("/google", response_model=AuthOut)
@limiter.limit("20/minute")
async def google_login(request: Request, payload: GoogleIn, db: DbDep) -> AuthOut:
    raise HTTPException(410, "Authentication is managed exclusively by IAuth. Continue at https://iauth.ibhax.com.")
    if not get_settings().google_client_id:
        raise HTTPException(404, "google sign-in disabled")
    try:
        info = await auth_service.verify_google_id_token(payload.credential)
    except ValueError:
        raise HTTPException(401, "invalid google token")
    try:
        user = await auth_service.login_or_register_google(db, info["email"], info["name"])
    except auth_service.AccountBlocked:
        raise _BLOCKED
    await auth_service.save_attribution(db, user.id, payload.attr)
    await auth_service.sync_admin(db, user)
    token = await auth_service.create_session(
        db, user.id, request.headers.get("user-agent", "")
    )
    return AuthOut(token=token, user=_user_out(user))
