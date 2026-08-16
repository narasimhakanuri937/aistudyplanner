import uuid
from datetime import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, Depends
from backend.app.core.database import db
from backend.app.core.security import get_current_user
from backend.app.models.schemas import (
    QuizGenerateRequest, QuizResponse, QuizSubmission, QuizResult,
    NotesSummarizeRequest, NotesSummaryResponse,
    ChatRequest, ChatResponse
)
from backend.app.services.ai_service import ai_service

router = APIRouter(prefix="/ai", tags=["AI Tools"])

# --- AI Quiz Generator ---
@router.post("/quiz/generate", response_model=QuizResponse)
async def generate_quiz(
    payload: QuizGenerateRequest,
    current_user: dict = Depends(get_current_user)
):
    user_api_key = current_user.get("anthropic_api_key")
    quiz = await ai_service.generate_quiz_ai(
        subject_name=payload.subject_name,
        topic_names=payload.topic_names,
        question_count=payload.question_count,
        difficulty=payload.difficulty,
        user_api_key=user_api_key
    )
    quiz["user_id"] = current_user.get("id")
    await db.insert_one("quizzes", quiz)
    return quiz

@router.post("/quiz/submit", response_model=QuizResult)
async def submit_quiz(
    submission: QuizSubmission,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    quiz = await db.find_one("quizzes", {"id": submission.quiz_id})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    questions = quiz.get("questions", [])
    correct_count = 0
    weak_topics_flagged = []
    question_breakdown = []

    for q in questions:
        q_id = q.get("id")
        correct_idx = q.get("correct_option_index", 0)
        user_choice = submission.answers.get(q_id, -1)
        is_corr = (user_choice == correct_idx)
        
        if is_corr:
            correct_count += 1
        else:
            t_tag = q.get("topic_tag", quiz.get("subject_name"))
            if t_tag not in weak_topics_flagged:
                weak_topics_flagged.append(t_tag)

        question_breakdown.append({
            "question_id": q_id,
            "question": q.get("question"),
            "options": q.get("options", []),
            "selected_index": user_choice,
            "correct_index": correct_idx,
            "is_correct": is_corr,
            "explanation": q.get("explanation", ""),
            "topic_tag": q.get("topic_tag", ""),
            "difficulty": q.get("difficulty", "Medium")
        })

    score_pct = round((correct_count / max(1, len(questions))) * 100, 1)
    xp_earned = int(correct_count * 25 + (50 if score_pct >= 80 else 20))

    sub_id = str(uuid.uuid4())
    result_doc = {
        "id": sub_id,
        "submission_id": sub_id,
        "user_id": user_id,
        "quiz_id": submission.quiz_id,
        "subject_name": submission.subject_name,
        "total_questions": len(questions),
        "correct_count": correct_count,
        "score_percentage": score_pct,
        "xp_earned": xp_earned,
        "weak_topics_flagged": weak_topics_flagged,
        "question_breakdown": question_breakdown,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.insert_one("quiz_submissions", result_doc)

    # Award user XP
    user = await db.get_user_by_id(user_id)
    if user:
        new_xp = user.get("total_xp", 100) + xp_earned
        new_level = 1 + (new_xp // 250)
        await db.update_one("users", {"id": user_id}, {"total_xp": new_xp, "level": new_level})

    return result_doc

@router.get("/quiz/history", response_model=List[Dict[str, Any]])
async def get_quiz_history(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    history = await db.find_many("quiz_submissions", {"user_id": user_id}, sort_by="created_at", reverse=True)
    return history

# --- AI Notes Summarizer & Flashcards ---
@router.post("/notes/summarize", response_model=NotesSummaryResponse)
async def summarize_notes(
    payload: NotesSummarizeRequest,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    user_api_key = current_user.get("anthropic_api_key")
    
    summary = await ai_service.summarize_notes_ai(
        title=payload.title,
        subject_name=payload.subject_name,
        content=payload.content,
        generate_flashcards=payload.generate_flashcards,
        summary_format=payload.summary_format,
        user_api_key=user_api_key
    )
    summary["user_id"] = user_id
    await db.insert_one("notes", summary)
    return summary

@router.get("/notes/history", response_model=List[NotesSummaryResponse])
async def get_notes_history(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    notes = await db.find_many("notes", {"user_id": user_id}, sort_by="created_at", reverse=True)
    return notes

# --- AI Study Assistant Copilot ---
@router.post("/chat", response_model=ChatResponse)
async def chat_with_copilot(
    payload: ChatRequest,
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get("id")
    user_api_key = current_user.get("anthropic_api_key")
    history_dicts = [h.model_dump() for h in (payload.conversation_history or [])]

    response = await ai_service.chat_assistant_ai(
        message=payload.message,
        subject_context=payload.subject_context,
        topic_context=payload.topic_context,
        history=history_dicts,
        user_api_key=user_api_key
    )

    # Save to history log
    await db.insert_one("chat_messages", {
        "user_id": user_id,
        "user_message": payload.message,
        "assistant_reply": response["reply"],
        "timestamp": datetime.utcnow().isoformat()
    })

    return response
