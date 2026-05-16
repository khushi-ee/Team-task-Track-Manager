"""
Team routes — admin creates/manages teams, anyone authenticated can list.
"""
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import teams_col
from app.core.deps import get_current_user, require_admin
from app.schemas.team import TeamCreate, TeamUpdate, TeamOut

router = APIRouter(prefix="/api/teams", tags=["Teams"])


def _to_out(t: dict) -> dict:
    return {
        "id": str(t["_id"]),
        "name": t["name"],
        "description": t.get("description", ""),
        "members": t.get("members", []),
        "created_by": t["created_by"],
        "created_at": t["created_at"],
    }


@router.get("", response_model=list[TeamOut])
async def list_teams(current_user: dict = Depends(get_current_user)):
    query = {}
    # members only see teams they belong to
    if current_user["role"] != "admin":
        query = {"members": current_user["_id"]}
    cursor = teams_col().find(query).sort("created_at", -1)
    return [_to_out(t) async for t in cursor]


@router.post("", response_model=TeamOut, status_code=status.HTTP_201_CREATED)
async def create_team(payload: TeamCreate, admin: dict = Depends(require_admin)):
    doc = {
        "name": payload.name.strip(),
        "description": payload.description,
        "members": payload.members,
        "created_by": admin["_id"],
        "created_at": datetime.now(timezone.utc),
    }
    result = await teams_col().insert_one(doc)
    doc["_id"] = result.inserted_id
    return _to_out(doc)


@router.put("/{team_id}", response_model=TeamOut)
async def update_team(
    team_id: str,
    payload: TeamUpdate,
    admin: dict = Depends(require_admin),
):
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(400, "No fields to update")
    try:
        updated = await teams_col().find_one_and_update(
            {"_id": ObjectId(team_id)},
            {"$set": updates},
            return_document=True,
        )
    except Exception:
        raise HTTPException(400, "Invalid team id")
    if not updated:
        raise HTTPException(404, "Team not found")
    return _to_out(updated)


@router.delete("/{team_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_team(team_id: str, admin: dict = Depends(require_admin)):
    try:
        oid = ObjectId(team_id)
    except Exception:
        raise HTTPException(400, "Invalid team id")
    res = await teams_col().delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(404, "Team not found")
    return None
