from sqlalchemy import Column, Integer, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class LessonRating(Base):
    """
    Stores user ratings for lessons (1-5 stars).
    Each user can only rate a lesson once (can update).
    """
    __tablename__ = "lesson_ratings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    lesson_id = Column(Integer, ForeignKey("lessons.id"), nullable=False)
    rating = Column(Integer, nullable=False)  # 1-5 stars
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", backref="ratings")
    lesson = relationship("Lesson", back_populates="ratings")

    # Unique constraint: 1 user = 1 rating per lesson
    __table_args__ = (
        UniqueConstraint('user_id', 'lesson_id', name='unique_user_lesson_rating'),
    )
