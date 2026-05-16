"""
Dashboard aggregations — counts and recent activity scoped to the user's role.
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends

from app.core.database import projects_col, tasks_col
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
async def stats(current_user: dict = Depends(get_current_user)):
    """Return counts for the cards on the dashboard."""
    project_query: dict = {}
    task_query: dict = {}

    if current_user["role"] != "admin":
        # Restrict to projects/tasks visible to the member
        proj_ids: list[str] = []
        async for p in projects_col().find(
            {"team_members": current_user["_id"]}, {"_id": 1}
        ):
            proj_ids.append(str(p["_id"]))
        project_query = {"team_members": current_user["_id"]}
        task_query = {
            "$or": [
                {"assigned_to": current_user["_id"]},
                {"project_id": {"$in": proj_ids}},
            ]
        }

    total_projects = await projects_col().count_documents(project_query)
    total_tasks = await tasks_col().count_documents(task_query)

    async def count_status(s: str) -> int:
        q = {"status": s}
        if task_query:
            q = {"$and": [task_query, {"status": s}]}
        return await tasks_col().count_documents(q)

    pending = await count_status("Pending")
    ongoing = await count_status("Ongoing")
    submitted = await count_status("Submitted")
    completed = await count_status("Completed")
    rejected = await count_status("Rejected")
    skipped = await count_status("Skipped")

    # Overdue: deadline < now AND status not Completed
    now = datetime.now(timezone.utc)
    overdue_q = {
        "deadline": {"$lt": now, "$ne": None},
        "status": {"$nin": ["Completed", "Skipped"]},
    }
    if task_query:
        overdue_q = {"$and": [task_query, overdue_q]}
    overdue = await tasks_col().count_documents(overdue_q)

    # Recent activity: last 5 updated tasks
    cursor = tasks_col().find(task_query).sort("updated_at", -1).limit(5)
    recent = []
    async for t in cursor:
        recent.append({
            "id": str(t["_id"]),
            "title": t["title"],
            "status": t.get("status"),
            "updated_at": t.get("updated_at"),
        })

    return {
        "total_projects": total_projects,
        "total_tasks": total_tasks,
        "pending": pending,
        "ongoing": ongoing,
        "submitted": submitted,
        "completed": completed,
        "rejected": rejected,
        "skipped": skipped,
        "overdue": overdue,
        "recent_activity": recent,
    }
