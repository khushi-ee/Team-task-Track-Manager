"""
Pydantic models for task payloads and responses.
"""
from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


TaskStatus = Literal["Pending", "Ongoing", "Submitted", "Completed", "Rejected", "Skipped"]
Priority = Literal["Low", "Medium", "High"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str = ""
    priority: Priority = "Medium"
    deadline: Optional[datetime] = None
    assigned_to: Optional[str] = None     # user id
    project_id: Optional[str] = None      # project id


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[Priority] = None
    deadline: Optional[datetime] = None
    assigned_to: Optional[str] = None
    status: Optional[TaskStatus] = None


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class TaskOut(BaseModel):
    id: str
    title: str
    description: str
    priority: Priority
    deadline: Optional[datetime] = None
    assigned_to: Optional[str] = None
    project_id: Optional[str] = None
    status: TaskStatus
    created_by: str
    created_at: datetime
    updated_at: datetime
