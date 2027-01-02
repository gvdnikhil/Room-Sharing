import uuid
from datetime import datetime, timezone
from typing import Annotated, Optional
from pydantic import AfterValidator, BaseModel, EmailStr, field_validator

# The database stores UTC without an offset. Send the offset, or browsers read
# the time as local and show it hours off.
UtcDatetime = Annotated[
    datetime,
    AfterValidator(lambda v: v.replace(tzinfo=timezone.utc) if v.tzinfo is None else v),
]


# ── Auth Schemas ──────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: uuid.UUID
    name: str
    email: str
    created_at: UtcDatetime

    model_config = {"from_attributes": True}


# ── Room Schemas ──────────────────────────────────────────────────────────────

class RoomCreate(BaseModel):
    name: str


class RoomJoin(BaseModel):
    invite_code: str


class RoomMemberOut(BaseModel):
    id: uuid.UUID
    user: UserOut
    joined_at: UtcDatetime

    model_config = {"from_attributes": True}


class RoomOut(BaseModel):
    id: uuid.UUID
    name: str
    invite_code: str
    created_at: UtcDatetime
    members: list[RoomMemberOut] = []

    model_config = {"from_attributes": True}


# ── Item Schemas ──────────────────────────────────────────────────────────────

class ItemCreate(BaseModel):
    name: str
    total_quantity: float
    unit: str = "pieces"

    @field_validator("total_quantity")
    @classmethod
    def must_be_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Quantity must be positive")
        return v


class ItemOut(BaseModel):
    id: uuid.UUID
    room_id: uuid.UUID
    name: str
    total_quantity: float
    remaining_quantity: float
    unit: str
    created_by: uuid.UUID
    created_at: UtcDatetime
    creator: Optional[UserOut] = None

    model_config = {"from_attributes": True}


class ConsumeRequest(BaseModel):
    quantity: float
    user_id: Optional[uuid.UUID] = None

    @field_validator("quantity")
    @classmethod
    def must_be_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Quantity must be positive")
        return v


# ── Consumption / Activity Schemas ────────────────────────────────────────────

class ConsumptionOut(BaseModel):
    id: uuid.UUID
    item_id: uuid.UUID
    user_id: uuid.UUID
    quantity_consumed: float
    created_at: UtcDatetime

    model_config = {"from_attributes": True}


class ChoreLogRequest(BaseModel):
    chore_type: str


class ChorePerson(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class ChoreTurn(BaseModel):
    chore_type: str
    last_done_by: ChorePerson
    last_done_at: UtcDatetime
    next_up: ChorePerson


class ActivityEntry(BaseModel):
    id: uuid.UUID
    activity_type: str = "consumption"  # "consumption", "refill", or "chore"
    user_name: str  # Who did the action
    recorded_by_name: Optional[str] = None
    item_name: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    chore_type: Optional[str] = None
    created_at: UtcDatetime

    model_config = {"from_attributes": True}


class UsageSummaryEntry(BaseModel):
    user_id: uuid.UUID
    user_name: str
    item_name: str
    unit: str
    total_consumed: float
