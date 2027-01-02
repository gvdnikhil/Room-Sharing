import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.models.chore import Chore
from app.models.room_member import RoomMember
from app.models.user import User
from app.schemas.schemas import ChoreLogRequest, ChoreTurn
from app.api.deps import require_room_member

router = APIRouter(tags=["Chores"])


@router.post("/rooms/{room_id}/chores", status_code=status.HTTP_201_CREATED)
async def log_chore(
    room_id: uuid.UUID,
    payload: ChoreLogRequest,
    current_user: User = Depends(require_room_member),
    db: AsyncSession = Depends(get_db),
):
    chore = Chore(
        room_id=room_id,
        user_id=current_user.id,
        chore_type=payload.chore_type
    )
    db.add(chore)
    await db.commit()
    return {"message": "Chore logged successfully"}


@router.get("/rooms/{room_id}/chores/turns", response_model=list[ChoreTurn])
async def get_chore_turns(
    room_id: uuid.UUID,
    current_user: User = Depends(require_room_member),
    db: AsyncSession = Depends(get_db),
):
    """Who is next for each chore logged in this room.

    That is whoever did it longest ago. Members who never did it go first, in
    the order they joined.
    """
    members = (await db.execute(
        select(User)
        .join(RoomMember, RoomMember.user_id == User.id)
        .where(RoomMember.room_id == room_id)
        .order_by(RoomMember.joined_at)
    )).scalars().all()

    # The latest time each person did each chore, newest first
    latest = (await db.execute(
        select(Chore.chore_type, User, func.max(Chore.created_at).label("done_at"))
        .join(User, Chore.user_id == User.id)
        .where(Chore.room_id == room_id)
        .group_by(Chore.chore_type, User.id)
        .order_by(func.max(Chore.created_at).desc())
    )).all()

    done_by_chore: dict[str, list] = {}
    for row in latest:
        done_by_chore.setdefault(row.chore_type, []).append(row)

    turns = []
    for chore_type, rows in done_by_chore.items():
        done_at = {row.User.id: row.done_at for row in rows}
        turns.append(ChoreTurn(
            chore_type=chore_type,
            last_done_by=rows[0].User,
            last_done_at=rows[0].done_at,
            # min() keeps the joining order for members who never did it
            next_up=min(members, key=lambda m: done_at.get(m.id, datetime.min)),
        ))
    return turns
