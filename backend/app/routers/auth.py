from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.lark_oauth import LarkAuth
from app.config import settings
from app.utils.security import create_access_token
from app.models.user import User
from app.models.role import Role
from app.models.organization import Organization
from typing import Optional

from urllib.parse import quote

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

lark_auth = LarkAuth(
    app_id=settings.APP_ID,
    app_secret=settings.APP_SECRET,
    feishu_host=settings.FEISHU_HOST
)

from fastapi.responses import RedirectResponse

@router.get("/login/lark")
async def login_lark():
    """
    Constructs the Lark OAuth2 login URL with BACKEND callback.
    """
    # Use the configured DOMAIN (Tailscale HTTPS) for the callback
    # Unified URL: Same as Event Callback to simplify config
    # Remove trailing slash if present to avoid double slashes
    domain = settings.DOMAIN.rstrip("/")
    callback_url = f"{domain}/api/auth/lark/callback"
    
    encoded_redirect_uri = quote(callback_url)
    
    feishu_host = settings.FEISHU_HOST
    if not feishu_host.startswith("http"):
        feishu_host = f"https://{feishu_host}"
        
    auth_url = f"{feishu_host}/open-apis/authen/v1/index?app_id={settings.APP_ID}&redirect_uri={encoded_redirect_uri}"
    
    return {"auth_url": auth_url}

@router.get("/lark/callback")
async def auth_callback_get(code: str, db: Session = Depends(get_db)):
    """
    Server-side callback for OAuth. 
    Receives code from Lark, exchanges for token, and redirects user to Frontend.
    """
    if not code:
        raise HTTPException(status_code=400, detail="Missing authorization code")

    try:
        # 1. Get User Access Token
        await lark_auth.authorize_user_access_token(code)
        
        # 2. Get User Info
        lark_user_info = await lark_auth.get_user_info()
        lark_user_id = lark_user_info.get("user_id") or lark_user_info.get("open_id")
        
        if not lark_user_id:
             raise HTTPException(status_code=400, detail="Failed to retrieve user identity from Lark")

        # 3. Find or Create User
        user = db.query(User).filter(User.lark_user_id == lark_user_id).first()
        
        if not user:
            # Create new user
            user_role = db.query(Role).filter(Role.name == "user").first()
            if not user_role:
                user_role = Role(name="user", permissions="{}")
                db.add(user_role)
                db.commit()
                db.refresh(user_role)

            user = User(
                lark_user_id=lark_user_id,
                full_name=lark_user_info.get("name"),
                avatar_url=lark_user_info.get("avatar_url"),
                role_id=user_role.id
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            # Update user info
            user.full_name = lark_user_info.get("name")
            user.avatar_url = lark_user_info.get("avatar_url")
            db.commit()

        # 4. Create JWT
        access_token = create_access_token(subject=user.id)
        
        # 5. Redirect to Frontend with Token
        frontend_callback_url = f"{settings.FRONTEND_URL}/auth/callback"
        
        return RedirectResponse(f"{frontend_callback_url}?token={access_token}&user_name={quote(user.full_name)}")

    except Exception as e:
        import traceback
        error_msg = f"Auth Error: {str(e)}\n{traceback.format_exc()}"
        print(f"❌ [Auth Error]: {e}")
        
        # Write to file for debugging
        try:
            with open("debug_auth.log", "a", encoding="utf-8") as f:
                f.write(f"\n\n--- Error at {pd.Timestamp.now() if 'pd' in locals() else 'Now'} ---\n")
                f.write(error_msg)
        except:
            pass
            
        return RedirectResponse(f"{settings.FRONTEND_URL}/login?error={quote(str(e))}")

from fastapi import Request

@router.post("/lark/callback")
async def event_subscription(request: Request):
    """
    Handle Lark Event Subscriptions (Webhooks).
    MUST return 'challenge' for URL verification.
    """
    body = await request.json()
    print(f"🔹 [Lark Callback] Headers: {request.headers}")
    print(f"🔹 [Lark Callback] Body: {body}")
    
    # 1. Handle URL Verification Challenge
    if "challenge" in body:
        # Verify Token
        if settings.LARK_VERIFICATION_TOKEN and body.get("token") != settings.LARK_VERIFICATION_TOKEN:
            print(f"❌ Verification Token Mismatch! Expected: {settings.LARK_VERIFICATION_TOKEN}, Got: {body.get('token')}")
            # Depending on Lark specs, maybe return 403. But safe to just return error or ignore.
            # However, for initial setup, Lark might send a different token? 
            # Usually the Verification Token is constant.
            # Let's log warning but allow if empty config (for dev safety).
            return {"error": "Invalid verification token"}
            
        print(f"✅ Found challenge: {body['challenge']}")
        return {"challenge": body["challenge"]}
    
    # 2. Add Encrypt Key support later if needed (check 'encrypt' key)
    if "encrypt" in body:
        print("⚠️ Received encrypted event! Decryption needed.")
        # If user explicitly enabled encryption, we need a Decrypt Service.
        # For now, return challenge if it's somehow exposed, or error.
        
    # Process other events
    return {"status": "success"}

@router.post("/dev/login")
async def dev_login(db: Session = Depends(get_db)):
    """
    Bypass Lark login for development.
    Creates or gets a dev user and returns a token.
    """
    dev_user_id = "dev_user_001"
    
    # Check if dev user exists
    user = db.query(User).filter(User.lark_user_id == dev_user_id).first()
    
    if not user:
        # Assign admin role
        admin_role = db.query(Role).filter(Role.name == "admin").first()
        if not admin_role:
             admin_role = Role(name="admin", permissions='{"all": true}')
             db.add(admin_role)
             db.commit()
             db.refresh(admin_role)
             
        user = User(
            lark_user_id=dev_user_id,
            full_name="Dev Admin",
            avatar_url="",
            role_id=admin_role.id
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    
    # Create JWT
    access_token = create_access_token(subject=user.id)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.full_name,
            "role": user.role.name if user.role else None,
            "avatar": user.avatar_url
        }
    }
