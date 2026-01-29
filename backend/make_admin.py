from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app.models.user import User
from app.models.role import Role

def make_all_users_admin():
    db = SessionLocal()
    try:
        # Ensure Admin Role Exists
        admin_role = db.query(Role).filter(Role.name == "admin").first()
        if not admin_role:
            admin_role = Role(name="admin", permissions='{"all": true}')
            db.add(admin_role)
            db.commit()
            db.refresh(admin_role)
            print("Created 'admin' role.")
        
        # Update all users
        users = db.query(User).all()
        for user in users:
            user.role_id = admin_role.id
            print(f"Promoted user {user.full_name} ({user.id}) to Admin.")
        
        db.commit()
        print("Done.")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    make_all_users_admin()
