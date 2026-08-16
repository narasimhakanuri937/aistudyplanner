from datetime import datetime, timedelta
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from backend.app.core.database import db
from backend.app.core.security import get_current_user
from backend.app.models.schemas import AnalyticsOverviewResponse, PomodoroLogRequest
from backend.app.services.diagnostics_service import diagnostics_service

router = APIRouter(prefix="/analytics", tags=["Analytics & Readiness"])

@router.get("/overview", response_model=AnalyticsOverviewResponse)
async def get_analytics_overview(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    
    subjects = await db.find_many("subjects", {"user_id": user_id})
    sessions = await db.find_many("sessions", {"user_id": user_id})
    quizzes = await db.find_many("quiz_submissions", {"user_id": user_id})
    
    # 1. Readiness Score
    readiness = diagnostics_service.calculate_readiness_score(subjects, sessions, quizzes)

    # 2. Weak Topics
    weak_topics = diagnostics_service.analyze_weak_topics(subjects, quizzes)

    # 3. Total Study Hours & Sessions
    completed_sessions = [s for s in sessions if s.get("is_completed", False)]
    total_minutes = sum(s.get("duration_minutes", 60) for s in completed_sessions)
    total_study_hours = round(total_minutes / 60.0, 1)

    # 4. Syllabus Completion
    all_topics_count = 0
    completed_topics_count = 0
    for s in subjects:
        for t in s.get("topics", []):
            all_topics_count += 1
            if t.get("is_completed", False):
                completed_topics_count += 1
    syllabus_pct = round((completed_topics_count / max(1, all_topics_count)) * 100, 1)

    # 5. Subject Mastery Breakdown
    subject_mastery = []
    for s in subjects:
        sub_topics = s.get("topics", [])
        total_sub_topics = len(sub_topics)
        done_sub_topics = sum(1 for t in sub_topics if t.get("is_completed", False))
        mastery_pct = round((done_sub_topics / max(1, total_sub_topics)) * 100, 1)
        
        # Calculate subject average confidence
        avg_conf = sum(t.get("confidence_score", 50) for t in sub_topics) / max(1, total_sub_topics)

        subject_mastery.append({
            "subject_id": s.get("id"),
            "subject_name": s.get("name"),
            "color": s.get("color", "#6366F1"),
            "mastery_percentage": mastery_pct,
            "confidence_score": round(avg_conf, 1),
            "completed_topics": done_sub_topics,
            "total_topics": total_sub_topics,
            "target_score": s.get("target_score", 90)
        })

    # 6. Study Velocity (Past 7 Days)
    today = datetime.now().date()
    velocity = []
    daily_target = current_user.get("daily_target_hours", 4.0)
    
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        d_str = d.strftime("%Y-%m-%d")
        day_name = d.strftime("%a")
        day_sessions = [s for s in sessions if s.get("date") == d_str and s.get("is_completed", False)]
        mins = sum(s.get("duration_minutes", 60) for s in day_sessions)
        hrs = round(mins / 60.0, 1)
        velocity.append({
            "date": d_str,
            "day": day_name,
            "actual_hours": hrs,
            "target_hours": daily_target
        })

    # 7. 30-Day Heatmap Activity
    heatmap = []
    for i in range(29, -1, -1):
        d = today - timedelta(days=i)
        d_str = d.strftime("%Y-%m-%d")
        day_sessions = [s for s in sessions if s.get("date") == d_str and s.get("is_completed", False)]
        count = len(day_sessions)
        intensity = 0 if count == 0 else (1 if count == 1 else (2 if count == 2 else 3))
        heatmap.append({
            "date": d_str,
            "count": count,
            "intensity": intensity
        })

    # 8. Exam Countdowns
    countdowns = []
    for s in subjects:
        exam_str = s.get("exam_date", "")
        days_left = 0
        is_urgent = False
        try:
            exam_dt = datetime.strptime(exam_str, "%Y-%m-%d").date()
            days_left = (exam_dt - today).days
            is_urgent = days_left <= 7
        except Exception:
            days_left = 30
        
        countdowns.append({
            "subject_id": s.get("id"),
            "subject_name": s.get("name"),
            "exam_date": exam_str,
            "days_remaining": max(0, days_left),
            "is_urgent": is_urgent,
            "color": s.get("color", "#6366F1")
        })

    countdowns.sort(key=lambda x: x["days_remaining"])

    return {
        "readiness_score": readiness,
        "total_study_hours": total_study_hours,
        "completed_sessions": len(completed_sessions),
        "total_sessions": len(sessions),
        "streak_days": current_user.get("streak_days", 1),
        "current_xp": current_user.get("total_xp", 100),
        "level": current_user.get("level", 1),
        "syllabus_completion_percentage": syllabus_pct,
        "weak_topics": weak_topics,
        "subject_mastery": subject_mastery,
        "study_velocity": velocity,
        "heatmap_data": heatmap,
        "exam_countdowns": countdowns
    }

@router.post("/pomodoro/log")
async def log_pomodoro_session(
    payload: PomodoroLogRequest,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    # Add XP for focus session
    xp_to_add = int((payload.duration_minutes / 25.0) * 30)
    user = await db.get_user_by_id(user_id)
    if user:
        new_xp = user.get("total_xp", 100) + xp_to_add
        new_level = 1 + (new_xp // 250)
        await db.update_one("users", {"id": user_id}, {"total_xp": new_xp, "level": new_level})

    await db.insert_one("analytics", {
        "user_id": user_id,
        "type": "pomodoro",
        "duration_minutes": payload.duration_minutes,
        "subject_id": payload.subject_id,
        "topic_id": payload.topic_id,
        "notes": payload.notes,
        "timestamp": datetime.utcnow().isoformat()
    })
    return {"message": "Focus session logged", "xp_earned": xp_to_add}
