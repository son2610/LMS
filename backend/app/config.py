from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "LMS E-Learning"
    APP_ID: str
    APP_SECRET: str
    LARK_VERIFICATION_TOKEN: str = ""
    FEISHU_HOST: str = "https://open.feishu.cn"
    SECRET_KEY: str = "supersecretkey"
    
    # Database
    DATABASE_URL: str = "sqlite:///./lms.db"
    DOMAIN: str = "http://localhost:8000" # Default, overridden by .env
    FRONTEND_URL: str = "http://localhost:5173" # Default, overridden by .env

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
