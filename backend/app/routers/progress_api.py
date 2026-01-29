from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from typing import List, Dict, Any
from app.database import get_db
from app.models.progress import UserProgress, UserPoints
from app.models.course import Course
from app.models.lesson import Lesson
from app.utils.deps import get_current_user, get_active_user
from app.models.user import User

router = APIRouter(
    prefix="/api/progress",
    tags=["Progress"]
)

@router.post("/complete")
def complete_lesson(
    payload: Dict[str, int], # {"lesson_id": 1, "course_id": 1}
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    lesson_id = payload.get("lesson_id")
    course_id = payload.get("course_id")
    
    if not lesson_id or not course_id:
        raise HTTPException(status_code=400, detail="Missing lesson_id or course_id")

    # Check existence
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
         raise HTTPException(status_code=404, detail="Lesson not found")

    # Find or create progress record
    progress = db.query(UserProgress).filter(
        UserProgress.user_id == current_user.id,
        UserProgress.lesson_id == lesson_id
    ).first()

    is_first_completion = False
    
    if not progress:
        progress = UserProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            course_id=course_id,
            is_completed=True,
            progress_percentage=100.0
        )
        db.add(progress)
        is_first_completion = True
    else:
        if not progress.is_completed:
             progress.is_completed = True
             progress.progress_percentage = 100.0
             is_first_completion = True
        else:
             progress.last_accessed_at = func.now()

    db.commit()
    
    # Update Points (Gamification)
    points_awarded = 0
    course_completed = False
    
    
    # ---------------------------------------------------------
    # 1. Ensure Enrollment Exists (Robustness)
    # ---------------------------------------------------------
    from app.models.course import CourseEnrollment
    enrollment = db.query(CourseEnrollment).filter(
        CourseEnrollment.user_id == current_user.id,
        CourseEnrollment.course_id == course_id
    ).first()
    
    if not enrollment:
        enrollment = CourseEnrollment(
            user_id=current_user.id,
            course_id=course_id
        )
        db.add(enrollment)
        db.flush()

    # ---------------------------------------------------------
    # 2. Update Points for Lesson (Only if first completion)
    # ---------------------------------------------------------
    points_awarded = 0
    course_completed = False

    user_points = db.query(UserPoints).filter(UserPoints.user_id == current_user.id).first()
    if not user_points:
         user_points = UserPoints(user_id=current_user.id, total_points=0, lessons_completed=0, courses_completed=0)
         db.add(user_points)
         db.flush() # Ensure it exists for later updates

    if is_first_completion:
        if user_points.total_points is None:
            user_points.total_points = 0
        if user_points.lessons_completed is None:
            user_points.lessons_completed = 0
        if user_points.courses_completed is None:
            user_points.courses_completed = 0
            
        user_points.total_points += 10  # 10 points per lesson
        user_points.lessons_completed += 1
        points_awarded += 10
        
    # ---------------------------------------------------------
    # 3. Check Course Completion (Always check)
    # ---------------------------------------------------------
    if not enrollment.completed_at:
        course = db.query(Course).filter(Course.id == course_id).first()
        if course:
            total_lessons = db.query(func.count(Lesson.id)).filter(
                Lesson.course_id == course_id
            ).scalar() or 0
            
            completed_count = db.query(func.count(UserProgress.id)).filter(
                UserProgress.user_id == current_user.id,
                UserProgress.course_id == course_id,
                UserProgress.is_completed == True
            ).scalar() or 0
            
            if total_lessons > 0 and completed_count >= total_lessons:
                enrollment.completed_at = func.now()
                
                # Award bonus points
                if user_points.total_points is None: user_points.total_points = 0
                if user_points.courses_completed is None: user_points.courses_completed = 0
                
                user_points.total_points += 100
                user_points.courses_completed += 1
                points_awarded += 100
                course_completed = True
        
    db.commit()

    return {
        "status": "success", 
        "points_awarded": points_awarded,
        "course_completed": course_completed
    }

@router.get("/course/{course_id}")
def get_course_progress(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    # Get all completed lessons for this course
    completed_lessons = db.query(UserProgress.lesson_id).filter(
        UserProgress.user_id == current_user.id,
        UserProgress.course_id == course_id,
        UserProgress.is_completed == True
    ).all()
    
    completed_ids = [r[0] for r in completed_lessons]
    
    # Calculate percentage
    course = db.query(Course).filter(Course.id == course_id).first()
    total = course.total_lessons if course else 0
    
    percentage = 0
    if total > 0:
        percentage = int((len(completed_ids) / total) * 100)
        
    return {
        "course_id": course_id,
        "completed_lesson_ids": completed_ids,
        "percentage": percentage
    }
