from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class CourseBase(BaseModel):
    title: str
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    is_published: Optional[bool] = False
    estimated_duration: Optional[int] = None

class CourseCreate(CourseBase):
    pass

class CourseUpdate(CourseBase):
    title: Optional[str] = None
    
class CourseResponse(CourseBase):
    id: int
    created_by: Optional[int]
    organization_id: Optional[int]
    total_lessons: int
    average_rating: float = 0.0
    total_ratings: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
