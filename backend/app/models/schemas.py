from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, date

# --- User & Auth Models ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    target_exam_name: Optional[str] = "General Exams"
    daily_target_hours: float = 4.0
    weekend_target_hours: float = 6.0
    preferred_study_time: str = "morning"  # morning, afternoon, evening, night
    pomodoro_work_minutes: int = 25
    pomodoro_break_minutes: int = 5
    anthropic_api_key: Optional[str] = None
    streak_days: int = 0
    total_xp: int = 150
    level: int = 1

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    target_exam_name: Optional[str] = None
    daily_target_hours: Optional[float] = None
    weekend_target_hours: Optional[float] = None
    preferred_study_time: Optional[str] = None
    pomodoro_work_minutes: Optional[int] = None
    pomodoro_break_minutes: Optional[int] = None
    anthropic_api_key: Optional[str] = None

class UserResponse(UserBase):
    id: str
    created_at: Optional[datetime] = None

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenData(BaseModel):
    user_id: Optional[str] = None

# --- Subject & Topic Models ---
class Topic(BaseModel):
    id: str
    name: str
    difficulty: str = "Medium"  # Easy, Medium, Hard
    estimated_hours: float = 2.0
    priority: str = "Medium"  # High, Medium, Low
    is_completed: bool = False
    confidence_score: int = 50  # 0 to 100
    notes: Optional[str] = None
    completed_at: Optional[str] = None

class TopicUpdate(BaseModel):
    name: Optional[str] = None
    difficulty: Optional[str] = None
    estimated_hours: Optional[float] = None
    priority: Optional[str] = None
    is_completed: Optional[bool] = None
    confidence_score: Optional[int] = None
    notes: Optional[str] = None

class SubjectCreate(BaseModel):
    name: str
    code: Optional[str] = None
    color: str = "#6366F1"  # Indigo default
    exam_date: str  # YYYY-MM-DD
    target_score: Optional[int] = 90
    topics: List[Topic] = []

class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    color: Optional[str] = None
    exam_date: Optional[str] = None
    target_score: Optional[int] = None
    topics: Optional[List[Topic]] = None

class SubjectResponse(BaseModel):
    id: str
    user_id: str
    name: str
    code: Optional[str] = None
    color: str
    exam_date: str
    target_score: int = 90
    topics: List[Topic] = []
    created_at: Optional[str] = None

# --- Schedule & Session Models ---
class StudySession(BaseModel):
    id: str
    user_id: str
    subject_id: str
    subject_name: str
    subject_color: str
    topic_id: str
    topic_name: str
    date: str  # YYYY-MM-DD
    start_time: str  # HH:MM
    duration_minutes: int
    session_type: str = "Study"  # Study, Revision, Practice Quiz, Buffer
    difficulty: str = "Medium"
    is_completed: bool = False
    is_missed: bool = False
    notes: Optional[str] = None

class GeneratePlanRequest(BaseModel):
    start_date: Optional[str] = None  # YYYY-MM-DD (defaults to today)
    include_revisions: bool = True
    include_quizzes: bool = True
    daily_max_hours: Optional[float] = None
    focus_weak_topics_first: bool = True

class RescheduleRequest(BaseModel):
    reason: Optional[str] = "Missed study sessions"
    auto_push_forward: bool = True

class SessionStatusUpdate(BaseModel):
    is_completed: Optional[bool] = None
    is_missed: Optional[bool] = None
    notes: Optional[str] = None

# --- AI Tools: Quiz Generator ---
class QuizQuestion(BaseModel):
    id: str
    question: str
    options: List[str]
    correct_option_index: int
    explanation: str
    difficulty: str = "Medium"
    topic_tag: str

class QuizGenerateRequest(BaseModel):
    subject_id: Optional[str] = None
    subject_name: str
    topic_names: List[str]
    question_count: int = 5
    difficulty: str = "Medium"  # Mixed, Easy, Medium, Hard

class QuizResponse(BaseModel):
    id: str
    title: str
    subject_name: str
    topic_names: List[str]
    questions: List[QuizQuestion]
    created_at: str

class QuizSubmission(BaseModel):
    quiz_id: str
    subject_name: str
    answers: Dict[str, int]  # question_id -> selected_index
    time_taken_seconds: int

class QuizResult(BaseModel):
    submission_id: str
    quiz_id: str
    subject_name: str
    total_questions: int
    correct_count: int
    score_percentage: float
    xp_earned: int
    weak_topics_flagged: List[str]
    question_breakdown: List[Dict[str, Any]]
    created_at: str

# --- AI Tools: Notes Summarizer & Flashcards ---
class Flashcard(BaseModel):
    id: str
    front: str
    back: str
    hint: Optional[str] = None

class NotesSummarizeRequest(BaseModel):
    title: str
    subject_name: str
    content: str
    generate_flashcards: bool = True
    summary_format: str = "detailed"  # bullet_points, detailed, cheat_sheet

class NotesSummaryResponse(BaseModel):
    id: str
    title: str
    subject_name: str
    key_takeaways: List[str]
    summary_markdown: str
    high_yield_exam_tips: List[str]
    formulae_and_definitions: List[Dict[str, str]]
    flashcards: List[Flashcard]
    created_at: str

# --- AI Tools: Study Assistant Chat ---
class ChatMessage(BaseModel):
    role: str  # user, assistant, system
    content: str
    timestamp: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    subject_context: Optional[str] = None
    topic_context: Optional[str] = None
    conversation_history: Optional[List[ChatMessage]] = []

class ChatResponse(BaseModel):
    reply: str
    suggested_followups: List[str] = []
    recommended_topics_to_revise: List[str] = []

# --- Analytics Models ---
class WeakTopicInfo(BaseModel):
    topic_name: str
    subject_name: str
    accuracy: float
    difficulty: str
    status: str  # Critical, Needs Review, Moderate
    recommendation: str

class AnalyticsOverviewResponse(BaseModel):
    readiness_score: int
    total_study_hours: float
    completed_sessions: int
    total_sessions: int
    streak_days: int
    current_xp: int
    level: int
    syllabus_completion_percentage: float
    weak_topics: List[WeakTopicInfo]
    subject_mastery: List[Dict[str, Any]]
    study_velocity: List[Dict[str, Any]]
    heatmap_data: List[Dict[str, Any]]
    exam_countdowns: List[Dict[str, Any]]

class PomodoroLogRequest(BaseModel):
    duration_minutes: int
    subject_id: Optional[str] = None
    topic_id: Optional[str] = None
    notes: Optional[str] = None
