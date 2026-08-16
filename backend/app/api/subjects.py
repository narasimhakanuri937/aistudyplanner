import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, status, Depends
from backend.app.core.database import db
from backend.app.core.security import get_current_user
from backend.app.models.schemas import SubjectCreate, SubjectUpdate, SubjectResponse, Topic, TopicUpdate

router = APIRouter(prefix="/subjects", tags=["Subjects & Topics"])

@router.get("", response_model=List[SubjectResponse])
async def list_subjects(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    subjects = await db.find_many("subjects", {"user_id": user_id})
    return subjects

@router.post("", response_model=SubjectResponse)
async def create_subject(
    payload: SubjectCreate,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    subject_id = str(uuid.uuid4())
    
    # Process topics and assign IDs if missing
    processed_topics = []
    for t in payload.topics:
        t_dict = t.model_dump()
        if not t_dict.get("id"):
            t_dict["id"] = str(uuid.uuid4())
        processed_topics.append(t_dict)

    doc = {
        "id": subject_id,
        "user_id": user_id,
        "name": payload.name,
        "code": payload.code or payload.name[:4].upper(),
        "color": payload.color or "#6366F1",
        "exam_date": payload.exam_date,
        "target_score": payload.target_score or 90,
        "topics": processed_topics,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.insert_one("subjects", doc)
    return doc

@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(subject_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    sub = await db.find_one("subjects", {"id": subject_id, "user_id": user_id})
    if not sub:
        raise HTTPException(status_code=404, detail="Subject not found")
    return sub

@router.put("/{subject_id}", response_model=SubjectResponse)
async def update_subject(
    subject_id: str,
    payload: SubjectUpdate,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    existing = await db.find_one("subjects", {"id": subject_id, "user_id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Subject not found")

    update_data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "topics" in update_data and update_data["topics"]:
        update_data["topics"] = [
            t.model_dump() if hasattr(t, "model_dump") else t for t in update_data["topics"]
        ]
        for t in update_data["topics"]:
            if not t.get("id"):
                t["id"] = str(uuid.uuid4())

    await db.update_one("subjects", {"id": subject_id, "user_id": user_id}, update_data)
    updated = await db.find_one("subjects", {"id": subject_id, "user_id": user_id})
    return updated

@router.delete("/{subject_id}")
async def delete_subject(subject_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    deleted = await db.delete_one("subjects", {"id": subject_id, "user_id": user_id})
    if not deleted:
        raise HTTPException(status_code=404, detail="Subject not found")
    # Also clean up associated sessions
    await db.delete_many("sessions", {"subject_id": subject_id, "user_id": user_id})
    return {"message": "Subject deleted successfully"}

@router.patch("/{subject_id}/topics/{topic_id}")
async def update_topic_status(
    subject_id: str,
    topic_id: str,
    payload: dict,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    sub = await db.find_one("subjects", {"id": subject_id, "user_id": user_id})
    if not sub:
        raise HTTPException(status_code=404, detail="Subject not found")

    topics = sub.get("topics", [])
    topic_found = False
    for t in topics:
        if t.get("id") == topic_id:
            topic_found = True
            for k, v in payload.items():
                if v is not None:
                    t[k] = v
            if payload.get("is_completed"):
                t["completed_at"] = datetime.utcnow().isoformat()
            break

    if not topic_found:
        raise HTTPException(status_code=404, detail="Topic not found in subject")

    await db.update_one("subjects", {"id": subject_id, "user_id": user_id}, {"topics": topics})
    
    # Award XP if completed
    if payload.get("is_completed"):
        user = await db.get_user_by_id(user_id)
        if user:
            new_xp = user.get("total_xp", 100) + 50
            new_level = 1 + (new_xp // 250)
            await db.update_one("users", {"id": user_id}, {"total_xp": new_xp, "level": new_level})

    return {"message": "Topic updated successfully", "topics": topics}
