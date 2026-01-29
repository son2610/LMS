from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.services.lark_oauth import LarkAuth

app = FastAPI(title=settings.APP_NAME)

# CORS config
origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.routers import auth, courses, lessons, progress_api, leaderboard, admin_users, users, comments, ratings, stats
from app.database import engine, Base
from app.models import * # Import all models to ensure they are registered

# Create Tables (for dev purposes, usually use Alembic)
Base.metadata.create_all(bind=engine)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(courses.router)
app.include_router(lessons.router)
app.include_router(progress_api.router)
app.include_router(leaderboard.router)
app.include_router(admin_users.router)
app.include_router(comments.router)
app.include_router(ratings.router)
app.include_router(stats.router)

@app.get("/")
async def root():
    return {"message": "Welcome to LMS API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
