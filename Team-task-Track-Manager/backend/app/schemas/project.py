"""
Pydantic models for project payloads and responses.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str = ""
    deadline: Optional[datetime] = None
    team_members: list[str] = []   # list of user ids


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    deadline: Optional[datetime] = None
    team_members: Optional[list[str]] = None


class ProjectOut(BaseModel):
    id: str
    title: str
    description: str
    deadline: Optional[datetime] = None
    team_members: list[str] = []
    progress: float = 0.0
    created_by: str
    created_at: datetime
