"""
Task routes — full CRUD with RBAC.

Permission matrix:
- Admin: create, read all, update everything, delete
- Member: read tasks assigned to them OR within projects they belong to;
          update only the STATUS of their own assigned tasks
"""
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import tasks_col, projects_col
from app.core.deps import get_current_user, require_admin
from app.schemas.task import TaskCreate, TaskUpdate, TaskStatusUpdate, TaskOut

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


def _to_out(t: dict) -> dict:
    return {
        "id": str(t["_id"]),
        "title": t["title"],
        "description": t.get("description", ""),
        "priority": t.get("priority", "Medium"),
        "deadline": t.get("deadline"),
        "assigned_to": t.get("assigned_to"),
        "project_id": t.get("project_id"),
        "status": t.get("status", "Pending"),
        "created_by": t["created_by"],
        "created_at": t["created_at"],
        "updated_at": t["updated_at"],
    }


async def _recalc_project_progress(project_id: str | None):
    if not project_id:
        return
    total = await tasks_col().count_documents({"project_id": project_id})
    progress = 0.0
    if total:
        done = await tasks_col().count_documents(
            {"project_id": project_id, "status": "Completed"}
        )
        progress = round((done / total) * 100, 2)
    try:
        await projects_col().update_one(
            {"_id": ObjectId(project_id)}, {"$set": {"progress": progress}}
        )
    except Exception:
        pass


@router.get("", response_model=list[TaskOut])
async def list_tasks(
    project_id: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Admins see all; members see tasks assigned to them or within their projects."""
    query: dict = {}
    if project_id:
        query["project_id"] = project_id

    if current_user["role"] != "admin":
        # members: assigned to them OR project they belong to
        member_projects = projects_col().find(
            {"team_members": current_user["_id"]}, {"_id": 1}
        )
        proj_ids = [str(p["_id"]) async for p in member_projects]
        query = {
            "$and": [
                query,
                {"$or": [
                    {"assigned_to": current_user["_id"]},
                    {"project_id": {"$in": proj_ids}},
                ]},
            ]
        } if query else {
            "$or": [
                {"assigned_to": current_user["_id"]},
                {"project_id": {"$in": proj_ids}},
            ]
        }

    cursor = tasks_col().find(query).sort("created_at", -1)
    return [_to_out(t) async for t in cursor]


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: str, current_user: dict = Depends(get_current_user)):
    try:
        t = await tasks_col().find_one({"_id": ObjectId(task_id)})
    except Exception:
        raise HTTPException(400, "Invalid task id")
    if not t:
        raise HTTPException(404, "Task not found")

    if current_user["role"] != "admin" and t.get("assigned_to") != current_user["_id"]:
        # check project membership
        if t.get("project_id"):
            proj = await projects_col().find_one({"_id": ObjectId(t["project_id"])})
            if proj and current_user["_id"] in proj.get("team_members", []):
                return _to_out(t)
        raise HTTPException(403, "You do not have access to this task")
    return _to_out(t)


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(payload: TaskCreate, admin: dict = Depends(require_admin)):
    now = datetime.now(timezone.utc)
    doc = {
        "title": payload.title.strip(),
        "description": payload.description,
        "priority": payload.priority,
        "deadline": payload.deadline,
        "assigned_to": payload.assigned_to,
        "project_id": payload.project_id,
        "status": "Pending",
        "created_by": admin["_id"],
        "created_at": now,
        "updated_at": now,
    }
    result = await tasks_col().insert_one(doc)
    doc["_id"] = result.inserted_id
    await _recalc_project_progress(payload.project_id)
    return _to_out(doc)


@router.put("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: str,
    payload: TaskUpdate,
    admin: dict = Depends(require_admin),
):
    """Full task edit — admin only."""
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(400, "No fields to update")
    updates["updated_at"] = datetime.now(timezone.utc)

    try:
        updated = await tasks_col().find_one_and_update(
            {"_id": ObjectId(task_id)},
            {"$set": updates},
            return_document=True,
        )
    except Exception:
        raise HTTPException(400, "Invalid task id")

    if not updated:
        raise HTTPException(404, "Task not found")

    await _recalc_project_progress(updated.get("project_id"))
    return _to_out(updated)


@router.patch("/{task_id}/status", response_model=TaskOut)
async def update_status(
    task_id: str,
    payload: TaskStatusUpdate,
    current_user: dict = Depends(get_current_user),
):
    """
    Members can update status ONLY for their own assigned tasks.
    Admins can update any task's status.
    """
    try:
        task = await tasks_col().find_one({"_id": ObjectId(task_id)})
    except Exception:
        raise HTTPException(400, "Invalid task id")
    if not task:
        raise HTTPException(404, "Task not found")

    if current_user["role"] != "admin" and task.get("assigned_to") != current_user["_id"]:
        raise HTTPException(403, "You can only update status of your own tasks")

    updated = await tasks_col().find_one_and_update(
        {"_id": ObjectId(task_id)},
        {"$set": {"status": payload.status, "updated_at": datetime.now(timezone.utc)}},
        return_document=True,
    )
    await _recalc_project_progress(updated.get("project_id"))
    return _to_out(updated)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(task_id: str, admin: dict = Depends(require_admin)):
    try:
        oid = ObjectId(task_id)
    except Exception:
        raise HTTPException(400, "Invalid task id")

    task = await tasks_col().find_one({"_id": oid})
    if not task:
        raise HTTPException(404, "Task not found")

    await tasks_col().delete_one({"_id": oid})
    await _recalc_project_progress(task.get("project_id"))
    return None
