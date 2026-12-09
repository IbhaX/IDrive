"""Learner profile + avatar + onboarding state (private to the signed-in user)."""

from __future__ import annotations

import re
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select

from app.api.deps import CurrentUser, DbDep
from app.models import UserProfile

router = APIRouter(prefix="/api/profile", tags=["profile"])

BLOOD = Literal["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"]
_AVATAR = re.compile(r"^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$")
_PHONE = re.compile(r"^[0-9+()\-\s]{0,20}$")
_DATE = re.compile(r"^(\d{4}-\d{2}-\d{2})?$")


class ProfileData(BaseModel):
    full_name: str = Field("", max_length=80)
    dob: str = ""
    gender: Literal["", "female", "male", "other", "undisclosed"] = ""
    phone: str = ""
    city: str = Field("", max_length=60)
    state: str = Field("", max_length=60)
    blood_group: BLOOD = ""
    emergency_name: str = Field("", max_length=80)
    emergency_phone: str = ""
    learner_status: Literal["", "not_started", "learning", "has_llr", "has_dl"] = ""
    licence_goal: Literal["", "two_wheeler", "car", "two_wheeler_car", "commercial"] = ""
    llr_number: str = Field("", max_length=30)
    experience: Literal["", "none", "under_1y", "1_3y", "over_3y"] = ""
    exam_date: str = ""
    study_minutes: int = Field(0, ge=0, le=240)

    @field_validator("dob", "exam_date")
    @classmethod
    def _date(cls, v: str) -> str:
        if not _DATE.match(v):
            raise ValueError("date must be YYYY-MM-DD")
        return v

    @field_validator("phone", "emergency_phone")
    @classmethod
    def _phone(cls, v: str) -> str:
        if not _PHONE.match(v):
            raise ValueError("invalid phone number")
        return v.strip()


class ProfileOut(BaseModel):
    data: ProfileData
    avatar: Optional[str] = None
    onboarding: Literal["pending", "done", "skipped"] = "pending"


class ProfileIn(BaseModel):
    data: Optional[ProfileData] = None
    # data URL to set, "" to remove, omitted to keep
    avatar: Optional[str] = Field(None, max_length=250_000)
    onboarding: Optional[Literal["pending", "done", "skipped"]] = None


def _out(row: UserProfile | None) -> ProfileOut:
    if row is None:
        return ProfileOut(data=ProfileData(), avatar=None, onboarding="pending")
    return ProfileOut(data=ProfileData(**(row.data or {})), avatar=row.avatar, onboarding=row.onboarding or "pending")


@router.get("", response_model=ProfileOut)
async def get_profile(user: CurrentUser, db: DbDep) -> ProfileOut:
    row = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    return _out(row)


@router.put("", response_model=ProfileOut)
async def put_profile(body: ProfileIn, user: CurrentUser, db: DbDep) -> ProfileOut:
    row = (await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
    if row is None:
        row = UserProfile(user_id=user.id, data={}, avatar=None, onboarding="pending")
        db.add(row)
    if body.data is not None:
        row.data = body.data.model_dump()
        if body.data.full_name.strip() and not (user.name or "").strip():
            user.name = body.data.full_name.strip()[:128]
    if body.avatar is not None:
        if body.avatar == "":
            row.avatar = None
        elif _AVATAR.match(body.avatar):
            row.avatar = body.avatar
        else:
            raise HTTPException(status_code=422, detail={"detail": "avatar must be a JPEG, WebP or PNG image", "code": "bad_avatar"})
    if body.onboarding is not None:
        row.onboarding = body.onboarding
    await db.commit()
    return _out(row)
