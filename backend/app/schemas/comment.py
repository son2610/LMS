from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class CommentUserInfo(BaseModel):
    id: int
    name: str
    avatar_url: Optional[str] = None

    class Config:
        from_attributes = True


class CommentBase(BaseModel):
    content: str
    parent_id: Optional[int] = None


class CommentCreate(CommentBase):
    pass


class CommentResponse(BaseModel):
    id: int
    lesson_id: int
    user_id: int
    content: str
    parent_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    user: CommentUserInfo
    replies: List["CommentResponse"] = []

    class Config:
        from_attributes = True


# Enable forward reference for nested replies
CommentResponse.model_rebuild()
