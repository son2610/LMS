from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from typing import Optional
from pydantic import BaseModel
from app.database import get_db
from app.models.user import User
from app.models.progress import UserProgress, UserPoints
from app.models.course import CourseEnrollment
from app.utils.deps import get_current_user

router = APIRouter(
    prefix="/api/users",
    tags=["Users"]
)


class UserProfileResponse(BaseModel):
    id: int
    lark_user_id: str
    full_name: Optional[str]
    email: Optional[str]
    avatar_url: Optional[str]
    role: Optional[str]
    is_active: bool
    # Statistics
    courses_enrolled: int = 0
    courses_completed: int = 0
    lessons_completed: int = 0
    total_points: int = 0

    class Config:
        from_attributes = True


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None


@router.get("/me", response_model=UserProfileResponse)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get current user's profile with statistics
    """
    # Get user points
    user_points = db.query(UserPoints).filter(
        UserPoints.user_id == current_user.id
    ).first()

    # Count enrolled courses
    enrolled_count = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.user_id == current_user.id
    ).scalar() or 0

    # Count completed courses (where completed_at is not null)
    completed_count = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.user_id == current_user.id,
        CourseEnrollment.completed_at.isnot(None)
    ).scalar() or 0

    return UserProfileResponse(
        id=current_user.id,
        lark_user_id=current_user.lark_user_id,
        full_name=current_user.full_name,
        email=current_user.email,
        avatar_url=current_user.avatar_url,
        role=current_user.role.name if current_user.role else "user",
        is_active=current_user.is_active,
        courses_enrolled=enrolled_count,
        courses_completed=completed_count,
        lessons_completed=user_points.lessons_completed if user_points else 0,
        total_points=user_points.total_points if user_points else 0
    )


@router.put("/me", response_model=UserProfileResponse)
def update_my_profile(
    profile_data: UpdateProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update current user's profile
    """
    if profile_data.full_name is not None:
        current_user.full_name = profile_data.full_name
    
    if profile_data.email is not None:
        # Check if email is already taken
        existing = db.query(User).filter(
            User.email == profile_data.email,
            User.id != current_user.id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        current_user.email = profile_data.email

    db.commit()
    db.refresh(current_user)

    # Return updated profile with stats
    return get_my_profile(db=db, current_user=current_user)


from app.models.course import Course
from app.models.lesson import Lesson
from typing import List


class EnrolledCourseItem(BaseModel):
    course_id: int
    title: str
    description: Optional[str]
    thumbnail_url: Optional[str]
    total_lessons: int
    completed_lessons: int
    progress_percentage: int
    enrolled_at: Optional[str]
    completed_at: Optional[str]
    is_completed: bool

    class Config:
        from_attributes = True


@router.get("/me/courses", response_model=List[EnrolledCourseItem])
def get_my_courses(
    status: Optional[str] = None,  # 'in_progress', 'completed', 'all'
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get current user's enrolled courses with progress.
    Filter by status: 'in_progress', 'completed', or 'all' (default)
    """
    query = db.query(CourseEnrollment, Course).join(
        Course, CourseEnrollment.course_id == Course.id
    ).filter(CourseEnrollment.user_id == current_user.id)
    
    if status == 'completed':
        query = query.filter(CourseEnrollment.completed_at.isnot(None))
    elif status == 'in_progress':
        query = query.filter(CourseEnrollment.completed_at.is_(None))
    
    enrollments = query.order_by(CourseEnrollment.enrolled_at.desc()).all()
    
    result = []
    for enrollment, course in enrollments:
        # Calculate progress for this course
        total_lessons = db.query(func.count(Lesson.id)).filter(
            Lesson.course_id == course.id
        ).scalar() or 0
        
        completed_lessons = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == current_user.id,
            UserProgress.course_id == course.id,
            UserProgress.is_completed == True
        ).scalar() or 0
        
        progress_pct = 0
        if total_lessons > 0:
            progress_pct = int((completed_lessons / total_lessons) * 100)
        
        result.append(EnrolledCourseItem(
            course_id=course.id,
            title=course.title,
            description=course.description,
            thumbnail_url=course.thumbnail_url,
            total_lessons=total_lessons,
            completed_lessons=completed_lessons,
            progress_percentage=progress_pct,
            enrolled_at=str(enrollment.enrolled_at) if enrollment.enrolled_at else None,
            completed_at=str(enrollment.completed_at) if enrollment.completed_at else None,
            is_completed=enrollment.completed_at is not None
        ))
    
    return result
