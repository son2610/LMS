from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.database import get_db
from app.models.user import User
from app.models.role import Role
from app.utils.deps import get_current_admin_user
from pydantic import BaseModel

router = APIRouter(
    prefix="/api/admin/users",
    tags=["Admin - User Management"]
)

class RoleUpdate(BaseModel):
    role_name: str # 'admin', 'subadmin', 'user'

class StatusUpdate(BaseModel):
    is_active: bool

@router.get("/")
def get_users(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    users = db.query(User).offset(skip).limit(limit).all()
    # Serialize simple response
    result = []
    for u in users:
        result.append({
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "role": u.role.name if u.role else "N/A",
            "is_active": u.is_active,
            "created_at": u.created_at,
            "avatar_url": u.avatar_url
        })
    return result

@router.put("/{user_id}/role")
def update_user_role(
    user_id: int, 
    role_update: RoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    role = db.query(Role).filter(Role.name == role_update.role_name).first()
    if not role:
        raise HTTPException(status_code=400, detail="Invalid role")
        
    user.role_id = role.id
    db.commit()
    return {"status": "success", "new_role": role.name}

@router.put("/{user_id}/status")
def update_user_status(
    user_id: int,
    status_update: StatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.is_active = status_update.is_active
    db.commit()
    return {"status": "success", "is_active": user.is_active}
