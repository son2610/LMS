from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.course import Course
from app.schemas.course import CourseCreate, CourseUpdate, CourseResponse
from app.utils.deps import get_current_user, get_current_admin_user, get_active_user
from app.models.user import User

router = APIRouter(
    prefix="/api/courses",
    tags=["Courses"]
)

from app.models.lesson import Lesson
from app.models.rating import LessonRating
from sqlalchemy import func

@router.get("/", response_model=List[CourseResponse])
def read_courses(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    courses = db.query(Course).offset(skip).limit(limit).all()
    
    # Calculate ratings
    for course in courses:
        stats = db.query(
            func.avg(LessonRating.rating).label("average"),
            func.count(LessonRating.id).label("count")
        ).join(Lesson).filter(Lesson.course_id == course.id).first()
        
        course.average_rating = round(float(stats.average), 1) if stats.average else 0.0
        course.total_ratings = stats.count or 0
        
    return courses

@router.post("/", response_model=CourseResponse)
def create_course(
    course: CourseCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_admin_user)
):
    db_course = Course(**course.model_dump(), created_by=current_user.id)
    db.add(db_course)
    db.commit()
    db.refresh(db_course)
    return db_course

@router.get("/{course_id}", response_model=CourseResponse)
def read_course(
    course_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
        
    # Calculate ratings
    stats = db.query(
        func.avg(LessonRating.rating).label("average"),
        func.count(LessonRating.id).label("count")
    ).join(Lesson).filter(Lesson.course_id == course.id).first()
    
    course.average_rating = round(float(stats.average), 1) if stats.average else 0.0
    course.total_ratings = stats.count or 0
    
    return course

@router.put("/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: int, 
    course_update: CourseUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
        
    update_data = course_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(course, key, value)
        
    db.commit()
    db.refresh(course)
    return course

@router.delete("/{course_id}")
def delete_course(
    course_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    
    db.delete(course)
    db.commit()
    return {"ok": True}
