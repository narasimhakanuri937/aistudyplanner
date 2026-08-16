import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends
from backend.app.core.database import db
from backend.app.core.security import get_current_user
from backend.app.models.schemas import StudySession, GeneratePlanRequest, RescheduleRequest, SessionStatusUpdate
from backend.app.services.ai_service import ai_service
from backend.app.services.scheduler_service import scheduler_service

router = APIRouter(prefix="/schedule", tags=["Adaptive Schedule"])

@router.get("", response_model=List[StudySession])
async def get_schedule(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    query = {"user_id": user_id}
    
    sessions = await db.find_many("sessions", query, sort_by="date")
    
    if start_date:
        sessions = [s for s in sessions if s.get("date", "") >= start_date]
    if end_date:
        sessions = [s for s in sessions if s.get("date", "") <= end_date]
        
    return sessions

@router.post("/generate", response_model=List[StudySession])
async def generate_plan(
    payload: GeneratePlanRequest,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    subjects = await db.find_many("subjects", {"user_id": user_id})
    if not subjects:
        raise HTTPException(
            status_code=400,
            detail="Please add at least one subject and topic before generating an AI study plan."
        )

    # Clean old future sessions
    start_date_str = payload.start_date or datetime.now().strftime("%Y-%m-%d")
    await db.delete_many("sessions", {"user_id": user_id, "date": {"$gte": start_date_str}, "is_completed": False})

    # Pull user preferences
    daily_hrs = payload.daily_max_hours or current_user.get("daily_target_hours", 4.0)
    weekend_hrs = current_user.get("weekend_target_hours", 6.0)
    pref_time = current_user.get("preferred_study_time", "morning")
    user_api_key = current_user.get("anthropic_api_key")

    generated_sessions = await ai_service.generate_study_plan_ai(
        subjects=subjects,
        start_date_str=start_date_str,
        daily_target_hours=daily_hrs,
        weekend_target_hours=weekend_hrs,
        preferred_time=pref_time,
        user_api_key=user_api_key
    )

    # Save sessions to database
    saved_sessions = []
    for s in generated_sessions:
        s["user_id"] = user_id
        if "id" not in s or not s["id"]:
            s["id"] = str(uuid.uuid4())
        await db.insert_one("sessions", s)
        saved_sessions.append(s)

    return saved_sessions

@router.post("/reschedule", response_model=List[StudySession])
async def auto_reschedule(
    payload: RescheduleRequest,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    all_sessions = await db.find_many("sessions", {"user_id": user_id})
    if not all_sessions:
        raise HTTPException(status_code=400, detail="No active schedule sessions to reschedule.")

    daily_hrs = current_user.get("daily_target_hours", 4.0)
    weekend_hrs = current_user.get("weekend_target_hours", 6.0)

    updated_sessions = scheduler_service.reschedule_missed_sessions(
        all_sessions=all_sessions,
        daily_target_hours=daily_hrs,
        weekend_target_hours=weekend_hrs
    )

    # Overwrite in database
    await db.delete_many("sessions", {"user_id": user_id})
    for s in updated_sessions:
        await db.insert_one("sessions", s)

    return updated_sessions

@router.patch("/sessions/{session_id}")
async def update_session_status(
    session_id: str,
    payload: SessionStatusUpdate,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    session = await db.find_one("sessions", {"id": session_id, "user_id": user_id})
    if not session:
        raise HTTPException(status_code=404, detail="Study session not found")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    await db.update_one("sessions", {"id": session_id, "user_id": user_id}, updates)

    # If completed, award XP and update topic status if applicable
    if payload.is_completed:
        user = await db.get_user_by_id(user_id)
        if user:
            new_xp = user.get("total_xp", 100) + 40
            new_level = 1 + (new_xp // 250)
            await db.update_one("users", {"id": user_id}, {"total_xp": new_xp, "level": new_level})

    return {"message": "Session updated successfully"}
