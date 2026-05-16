"""
Project routes — CRUD with role-based access.
- Admin: full control
- Member: read-only on projects they are a member of
"""
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import projects_col, tasks_col
from app.core.deps import get_current_user, require_admin
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectOut

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _to_out(p: dict) -> dict:
    return {
        "id": str(p["_id"]),
        "title": p["title"],
        "description": p.get("description", ""),
        "deadline": p.get("deadline"),
        "team_members": p.get("team_members", []),
        "progress": p.get("progress", 0.0),
        "created_by": p["created_by"],
        "created_at": p["created_at"],
    }


async def _recalc_progress(project_id: str) -> float:
    """Recompute % of completed tasks for a project."""
    total = await tasks_col().count_documents({"project_id": project_id})
    if total == 0:
        progress = 0.0
    else:
        done = await tasks_col().count_documents(
            {"project_id": project_id, "status": "Completed"}
        )
        progress = round((done / total) * 100, 2)

    await projects_col().update_one(
        {"_id": ObjectId(project_id)}, {"$set": {"progress": progress}}
    )
    return progress


@router.get("", response_model=list[ProjectOut])
async def list_projects(current_user: dict = Depends(get_current_user)):
    """Admins see everything; members see projects they belong to."""
    query = {}
    if current_user["role"] != "admin":
        query = {"team_members": current_user["_id"]}

    cursor = projects_col().find(query).sort("created_at", -1)
    return [_to_out(p) async for p in cursor]


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    try:
        p = await projects_col().find_one({"_id": ObjectId(project_id)})
    except Exception:
        raise HTTPException(400, "Invalid project id")

    if not p:
        raise HTTPException(404, "Project not found")

    if current_user["role"] != "admin" and current_user["_id"] not in p.get("team_members", []):
        raise HTTPException(403, "You do not have access to this project")

    return _to_out(p)


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(payload: ProjectCreate, admin: dict = Depends(require_admin)):
    doc = {
        "title": payload.title.strip(),
        "description": payload.description,
        "deadline": payload.deadline,
        "team_members": payload.team_members,
        "progress": 0.0,
        "created_by": admin["_id"],
        "created_at": datetime.now(timezone.utc),
    }
    result = await projects_col().insert_one(doc)
    doc["_id"] = result.inserted_id
    return _to_out(doc)


@router.put("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: str,
    payload: ProjectUpdate,
    admin: dict = Depends(require_admin),
):
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(400, "No fields to update")

    try:
        result = await projects_col().find_one_and_update(
            {"_id": ObjectId(project_id)},
            {"$set": updates},
            return_document=True,
        )
    except Exception:
        raise HTTPException(400, "Invalid project id")

    if not result:
        raise HTTPException(404, "Project not found")
    return _to_out(result)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: str, admin: dict = Depends(require_admin)):
    try:
        oid = ObjectId(project_id)
    except Exception:
        raise HTTPException(400, "Invalid project id")

    res = await projects_col().delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(404, "Project not found")

    # cascade delete tasks belonging to this project
    await tasks_col().delete_many({"project_id": project_id})
    return None
