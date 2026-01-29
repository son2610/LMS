from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from pydantic import BaseModel, Field
from app.database import get_db
from app.models.rating import LessonRating
from app.models.lesson import Lesson
from app.models.user import User
from app.utils.deps import get_current_user, get_active_user

router = APIRouter(
    prefix="/api/ratings",
    tags=["Ratings"]
)


class RatingCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5, description="Rating from 1 to 5 stars")


class RatingResponse(BaseModel):
    id: int
    user_id: int
    lesson_id: int
    rating: int
    created_at: str

    class Config:
        from_attributes = True


class RatingStats(BaseModel):
    lesson_id: int
    average_rating: float
    total_ratings: int


@router.post("/lesson/{lesson_id}", response_model=RatingResponse)
def submit_rating(
    lesson_id: int,
    rating_data: RatingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    """
    Submit or update a rating for a lesson.
    Users can only have one rating per lesson - submitting again will update.
    """
    # Validate lesson exists
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    # Check if user already rated this lesson
    existing_rating = db.query(LessonRating).filter(
        LessonRating.user_id == current_user.id,
        LessonRating.lesson_id == lesson_id
    ).first()
    
    if existing_rating:
        # Update existing rating
        existing_rating.rating = rating_data.rating
        existing_rating.updated_at = func.now()
        db.commit()
        db.refresh(existing_rating)
        return RatingResponse(
            id=existing_rating.id,
            user_id=existing_rating.user_id,
            lesson_id=existing_rating.lesson_id,
            rating=existing_rating.rating,
            created_at=str(existing_rating.created_at)
        )
    else:
        # Create new rating
        new_rating = LessonRating(
            user_id=current_user.id,
            lesson_id=lesson_id,
            rating=rating_data.rating
        )
        db.add(new_rating)
        db.commit()
        db.refresh(new_rating)
        return RatingResponse(
            id=new_rating.id,
            user_id=new_rating.user_id,
            lesson_id=new_rating.lesson_id,
            rating=new_rating.rating,
            created_at=str(new_rating.created_at)
        )


@router.get("/lesson/{lesson_id}", response_model=RatingResponse | None)
def get_my_rating(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    """
    Get current user's rating for a specific lesson.
    Returns null if user hasn't rated yet.
    """
    rating = db.query(LessonRating).filter(
        LessonRating.user_id == current_user.id,
        LessonRating.lesson_id == lesson_id
    ).first()
    
    if not rating:
        return None
    
    return RatingResponse(
        id=rating.id,
        user_id=rating.user_id,
        lesson_id=rating.lesson_id,
        rating=rating.rating,
        created_at=str(rating.created_at)
    )


@router.get("/lesson/{lesson_id}/stats", response_model=RatingStats)
def get_rating_stats(
    lesson_id: int,
    db: Session = Depends(get_db)
):
    """
    Get average rating and total count for a lesson.
    No authentication required - public endpoint.
    """
    # Validate lesson exists
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    # Calculate stats
    result = db.query(
        func.avg(LessonRating.rating).label("average"),
        func.count(LessonRating.id).label("count")
    ).filter(LessonRating.lesson_id == lesson_id).first()
    
    avg_rating = float(result.average) if result.average else 0.0
    total = result.count or 0
    
    return RatingStats(
        lesson_id=lesson_id,
        average_rating=round(avg_rating, 1),
        total_ratings=total
    )
