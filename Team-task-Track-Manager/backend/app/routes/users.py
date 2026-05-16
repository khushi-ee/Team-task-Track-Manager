"""
User listing endpoints — used by the UI for picking assignees/members.
"""
from fastapi import APIRouter, Depends
from app.core.database import users_col
from app.core.deps import get_current_user
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=list[UserOut])
async def list_users(current_user: dict = Depends(get_current_user)):
    """Any authenticated user can see the directory of users (id, name, email, role)."""
    cursor = users_col().find({}, {"password": 0})
    out: list[UserOut] = []
    async for u in cursor:
        out.append(UserOut(
            id=str(u["_id"]),
            name=u["name"],
            email=u["email"],
            role=u["role"],
        ))
    return out
