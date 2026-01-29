from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.lesson import Lesson
from app.models.course import Course
from app.schemas.lesson import LessonCreate, LessonUpdate, LessonResponse
from app.utils.deps import get_current_user, get_current_admin_user, get_active_user
from app.models.user import User

router = APIRouter(
    tags=["Lessons"] 
    # Not using prefix here because we have mixed routes (course nested and direct)
)

@router.get("/api/courses/{course_id}/lessons", response_model=List[LessonResponse])
def read_lessons(
    course_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    lessons = db.query(Lesson).filter(Lesson.course_id == course_id).order_by(Lesson.order_index).all()
    return lessons

@router.post("/api/courses/{course_id}/lessons", response_model=LessonResponse)
def create_lesson(
    course_id: int,
    lesson: LessonCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_admin_user)
):
    # Verify course exists
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    db_lesson = Lesson(**lesson.model_dump(), course_id=course_id)
    db.add(db_lesson)
    db.commit()
    db.refresh(db_lesson)
    
    # Update total lessons count
    course.total_lessons += 1
    db.commit()
    
    return db_lesson

@router.get("/api/lessons/{lesson_id}", response_model=LessonResponse)
def read_lesson(
    lesson_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson

@router.put("/api/lessons/{lesson_id}", response_model=LessonResponse)
def update_lesson(
    lesson_id: int, 
    lesson_update: LessonUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")
        
    update_data = lesson_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(lesson, key, value)
        
    db.commit()
    db.refresh(lesson)
    return lesson

@router.delete("/api/lessons/{lesson_id}")
def delete_lesson(
    lesson_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    course = db.query(Course).filter(Course.id == lesson.course_id).first()
    if course:
        course.total_lessons = max(0, course.total_lessons - 1)
        
    db.delete(lesson)
    db.commit()
    return {"ok": True}
