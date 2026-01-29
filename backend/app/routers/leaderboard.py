from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Dict, Any
from app.database import get_db
from app.models.progress import UserPoints
from app.models.user import User

router = APIRouter(
    prefix="/api/leaderboard",
    tags=["Leaderboard"]
)

@router.get("/")
def get_leaderboard(
    limit: int = 10,
    db: Session = Depends(get_db)
):
    # Fetch top users ordered by total_points DESC
    top_scores = db.query(UserPoints).order_by(desc(UserPoints.total_points)).limit(limit).all()
    
    leaderboard = []
    rank = 1
    for score in top_scores:
        user = db.query(User).filter(User.id == score.user_id).first()
        if user:
            leaderboard.append({
                "rank": rank,
                "user_id": user.id,
                "name": user.full_name,
                "avatar": user.avatar_url,
                "points": score.total_points,
                "lessons_completed": score.lessons_completed
            })
            rank += 1
            
    return leaderboard

@router.get("/user/rank")
def get_user_rank(
    transaction_id: str = "current", # Placeholder
    # current_user: User = Depends(get_current_user) # Uncomment when ensuring auth
    db: Session = Depends(get_db)
):
    # Calculate rank for current user (simple implementation)
    # Ideally use window functions or count > points
    return {"rank": -1, "msg": "Not implemented yet"}
