"""
Pydantic models for team payloads and responses.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class TeamCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = ""
    members: list[str] = []   # user ids


class TeamUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    members: Optional[list[str]] = None


class TeamOut(BaseModel):
    id: str
    name: str
    description: str
    members: list[str]
    created_by: str
    created_at: datetime
