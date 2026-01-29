from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from datetime import datetime, timedelta
from typing import List, Optional
from pydantic import BaseModel
from app.database import get_db
from app.models.user import User
from app.models.course import Course, CourseEnrollment
from app.models.lesson import Lesson
from app.models.progress import UserProgress, UserPoints
from app.models.rating import LessonRating
from app.utils.deps import get_current_admin_user

router = APIRouter(
    prefix="/api/admin/stats",
    tags=["Admin - Statistics"]
)


class OverviewStats(BaseModel):
    total_users: int
    total_courses: int
    total_lessons: int
    active_learners: int  # Users with activity in last 7 days
    total_enrollments: int
    total_completions: int
    avg_completion_rate: float


class ActivityItem(BaseModel):
    id: int
    type: str  # 'enrollment', 'completion', 'rating'
    user_name: str
    user_avatar: Optional[str]
    description: str
    timestamp: str


class TopCourse(BaseModel):
    id: int
    title: str
    thumbnail_url: Optional[str]
    enrollments: int
    avg_rating: float


class UserLearningDetail(BaseModel):
    user_id: int
    full_name: str
    email: Optional[str]
    avatar_url: Optional[str]
    courses_enrolled: int
    courses_completed: int
    lessons_completed: int
    total_points: int
    last_activity: Optional[str]
    enrolled_courses: List[dict]


@router.get("/overview", response_model=OverviewStats)
def get_overview_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get overview statistics for admin dashboard"""
    
    # Total counts
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_courses = db.query(func.count(Course.id)).filter(Course.is_published == True).scalar() or 0
    total_lessons = db.query(func.count(Lesson.id)).scalar() or 0
    total_enrollments = db.query(func.count(CourseEnrollment.id)).scalar() or 0
    
    # Completed courses (where completed_at is not null)
    total_completions = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.completed_at.isnot(None)
    ).scalar() or 0
    
    # Active learners (users with progress in last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    active_learners = db.query(func.count(func.distinct(UserProgress.user_id))).filter(
        UserProgress.last_accessed_at >= seven_days_ago
    ).scalar() or 0
    
    # Average completion rate
    avg_completion_rate = 0.0
    if total_enrollments > 0:
        avg_completion_rate = round((total_completions / total_enrollments) * 100, 1)
    
    return OverviewStats(
        total_users=total_users,
        total_courses=total_courses,
        total_lessons=total_lessons,
        active_learners=active_learners,
        total_enrollments=total_enrollments,
        total_completions=total_completions,
        avg_completion_rate=avg_completion_rate
    )


@router.get("/activity", response_model=List[ActivityItem])
def get_recent_activity(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get recent learning activity for admin dashboard"""
    
    activities = []
    
    # Get recent enrollments
    recent_enrollments = db.query(CourseEnrollment, User, Course).join(
        User, CourseEnrollment.user_id == User.id
    ).join(
        Course, CourseEnrollment.course_id == Course.id
    ).order_by(CourseEnrollment.enrolled_at.desc()).limit(limit).all()
    
    for enrollment, user, course in recent_enrollments:
        activities.append(ActivityItem(
            id=enrollment.id,
            type="enrollment",
            user_name=user.full_name or "Unknown",
            user_avatar=user.avatar_url,
            description=f"đã đăng ký khóa học \"{course.title}\"",
            timestamp=str(enrollment.enrolled_at) if enrollment.enrolled_at else ""
        ))
    
    # Get recent completions
    recent_completions = db.query(UserProgress, User, Lesson).join(
        User, UserProgress.user_id == User.id
    ).join(
        Lesson, UserProgress.lesson_id == Lesson.id
    ).filter(
        UserProgress.is_completed == True
    ).order_by(UserProgress.completed_at.desc()).limit(limit).all()
    
    for progress, user, lesson in recent_completions:
        if progress.completed_at:
            activities.append(ActivityItem(
                id=progress.id,
                type="completion",
                user_name=user.full_name or "Unknown",
                user_avatar=user.avatar_url,
                description=f"đã hoàn thành bài học \"{lesson.title}\"",
                timestamp=str(progress.completed_at)
            ))
    
    # Sort by timestamp and limit
    activities.sort(key=lambda x: x.timestamp, reverse=True)
    return activities[:limit]


@router.get("/top-courses", response_model=List[TopCourse])
def get_top_courses(
    limit: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get top courses by enrollment count"""
    
    # Get courses with enrollment counts
    courses_data = db.query(
        Course,
        func.count(CourseEnrollment.id).label("enrollment_count")
    ).outerjoin(
        CourseEnrollment, Course.id == CourseEnrollment.course_id
    ).filter(
        Course.is_published == True
    ).group_by(Course.id).order_by(
        func.count(CourseEnrollment.id).desc()
    ).limit(limit).all()
    
    result = []
    for course, enrollment_count in courses_data:
        # Get average rating for course lessons
        avg_rating_result = db.query(func.avg(LessonRating.rating)).join(
            Lesson, LessonRating.lesson_id == Lesson.id
        ).filter(Lesson.course_id == course.id).scalar()
        
        avg_rating = round(float(avg_rating_result), 1) if avg_rating_result else 0.0
        
        result.append(TopCourse(
            id=course.id,
            title=course.title,
            thumbnail_url=course.thumbnail_url,
            enrollments=enrollment_count,
            avg_rating=avg_rating
        ))
    
    return result


@router.get("/users/{user_id}/learning", response_model=UserLearningDetail)
def get_user_learning_detail(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get detailed learning information for a specific user"""
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get user points
    user_points = db.query(UserPoints).filter(UserPoints.user_id == user_id).first()
    
    # Get enrollment counts
    courses_enrolled = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.user_id == user_id
    ).scalar() or 0
    
    courses_completed = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.user_id == user_id,
        CourseEnrollment.completed_at.isnot(None)
    ).scalar() or 0
    
    # Get last activity
    last_progress = db.query(UserProgress).filter(
        UserProgress.user_id == user_id
    ).order_by(UserProgress.last_accessed_at.desc()).first()
    
    last_activity = str(last_progress.last_accessed_at) if last_progress else None
    
    # Get enrolled courses with progress
    enrollments = db.query(CourseEnrollment, Course).join(
        Course, CourseEnrollment.course_id == Course.id
    ).filter(CourseEnrollment.user_id == user_id).all()
    
    enrolled_courses = []
    for enrollment, course in enrollments:
        # Calculate progress for this course
        total_lessons = db.query(func.count(Lesson.id)).filter(
            Lesson.course_id == course.id
        ).scalar() or 0
        
        completed_lessons = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == user_id,
            UserProgress.course_id == course.id,
            UserProgress.is_completed == True
        ).scalar() or 0
        
        progress_pct = 0
        if total_lessons > 0:
            progress_pct = int((completed_lessons / total_lessons) * 100)
        
        enrolled_courses.append({
            "course_id": course.id,
            "title": course.title,
            "thumbnail_url": course.thumbnail_url,
            "enrolled_at": str(enrollment.enrolled_at) if enrollment.enrolled_at else None,
            "completed_at": str(enrollment.completed_at) if enrollment.completed_at else None,
            "progress_percentage": progress_pct,
            "lessons_completed": completed_lessons,
            "total_lessons": total_lessons
        })
    
    return UserLearningDetail(
        user_id=user.id,
        full_name=user.full_name or "Unknown",
        email=user.email,
        avatar_url=user.avatar_url,
        courses_enrolled=courses_enrolled,
        courses_completed=courses_completed,
        lessons_completed=user_points.lessons_completed if user_points else 0,
        total_points=user_points.total_points if user_points else 0,
        last_activity=last_activity,
        enrolled_courses=enrolled_courses
    )
