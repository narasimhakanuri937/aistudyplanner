import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException, status, Depends
from backend.app.core.database import db
from backend.app.core.security import verify_password, get_password_hash, create_access_token, get_current_user
from backend.app.models.schemas import UserCreate, UserLogin, UserUpdate, UserResponse, Token

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=Token)
async def register(user_in: UserCreate):
    existing = await db.get_user_by_email(user_in.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_in.email.lower(),
        "hashed_password": get_password_hash(user_in.password),
        "full_name": user_in.full_name,
        "target_exam_name": "My Exams 2026",
        "daily_target_hours": 4.0,
        "weekend_target_hours": 6.0,
        "preferred_study_time": "morning",
        "pomodoro_work_minutes": 25,
        "pomodoro_break_minutes": 5,
        "anthropic_api_key": "",
        "streak_days": 1,
        "total_xp": 100,
        "level": 1,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.insert_one("users", user_doc)
    
    token = create_access_token(user_id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_doc
    }

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.get_user_by_email(credentials.email)
    if not user or not verify_password(credentials.password, user.get("hashed_password", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    token = create_access_token(user["id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/demo-login", response_model=Token)
async def demo_login():
    demo_user = await db.get_user_by_email("student@aistudyplanner.ai")
    if not demo_user:
        demo_user = {
            "id": "demo_student_01",
            "email": "student@aistudyplanner.ai",
            "hashed_password": get_password_hash("demo123"),
            "full_name": "Study Planner",
            "target_exam_name": "Semester Finals 2026",
            "daily_target_hours": 4.5,
            "weekend_target_hours": 7.0,
            "preferred_study_time": "morning",
            "pomodoro_work_minutes": 25,
            "pomodoro_break_minutes": 5,
            "anthropic_api_key": "",
            "streak_days": 5,
            "total_xp": 820,
            "level": 3,
            "created_at": datetime.utcnow().isoformat()
        }
        await db.insert_one("users", demo_user)
        from backend.seed_data import seed_user_demo_data
        await seed_user_demo_data(demo_user["id"])

    token = create_access_token(demo_user["id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": demo_user
    }

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserResponse)
async def update_profile(
    updates: UserUpdate,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if update_data:
        await db.update_one("users", {"id": user_id}, update_data)
        updated = await db.get_user_by_id(user_id)
        return updated or current_user
    return current_user
