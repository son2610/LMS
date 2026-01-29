from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List

from app.database import get_db
from app.models.comment import Comment
from app.models.user import User
from app.schemas.comment import CommentCreate, CommentResponse
from app.utils.deps import get_current_user, get_active_user

router = APIRouter(prefix="/api", tags=["comments"])


def build_comment_tree(comments: List[Comment]) -> List[CommentResponse]:
    """Build nested comment tree from flat list."""
    comment_map = {}
    root_comments = []

    # First pass: create response objects
    for comment in comments:
        comment_data = CommentResponse(
            id=comment.id,
            lesson_id=comment.lesson_id,
            user_id=comment.user_id,
            content=comment.content,
            parent_id=comment.parent_id,
            created_at=comment.created_at,
            updated_at=comment.updated_at,
            user={
                "id": comment.user.id,
                "name": comment.user.full_name,
                "avatar_url": comment.user.avatar_url
            },
            replies=[]
        )
        comment_map[comment.id] = comment_data

    # Second pass: build tree structure
    for comment in comments:
        if comment.parent_id is None:
            root_comments.append(comment_map[comment.id])
        else:
            parent = comment_map.get(comment.parent_id)
            if parent:
                parent.replies.append(comment_map[comment.id])

    return root_comments


@router.get("/lessons/{lesson_id}/comments", response_model=List[CommentResponse])
async def get_lesson_comments(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    """Get all comments for a lesson with nested replies."""
    comments = db.query(Comment).filter(
        Comment.lesson_id == lesson_id
    ).options(
        joinedload(Comment.user)
    ).order_by(Comment.created_at.asc()).all()

    return build_comment_tree(comments)


@router.post("/lessons/{lesson_id}/comments", response_model=CommentResponse)
async def create_comment(
    lesson_id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    """Create a new comment or reply."""
    # Validate parent comment exists if replying
    if comment_data.parent_id:
        parent = db.query(Comment).filter(
            Comment.id == comment_data.parent_id,
            Comment.lesson_id == lesson_id
        ).first()
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Parent comment not found"
            )

    new_comment = Comment(
        lesson_id=lesson_id,
        user_id=current_user.id,
        content=comment_data.content,
        parent_id=comment_data.parent_id
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)

    return CommentResponse(
        id=new_comment.id,
        lesson_id=new_comment.lesson_id,
        user_id=new_comment.user_id,
        content=new_comment.content,
        parent_id=new_comment.parent_id,
        created_at=new_comment.created_at,
        updated_at=new_comment.updated_at,
        user={
            "id": current_user.id,
            "name": current_user.full_name,
            "avatar_url": current_user.avatar_url
        },
        replies=[]
    )


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_active_user)
):
    """Delete a comment (owner only)."""
    comment = db.query(Comment).filter(Comment.id == comment_id).first()

    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )

    # Only owner or admin can delete
    if comment.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this comment"
        )

    db.delete(comment)
    db.commit()
    return None
