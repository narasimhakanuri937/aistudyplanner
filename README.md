# 🎓 StudyPilot AI — Adaptive Personalized Study Planner

<div align="center">

![StudyPilot AI Banner](https://img.shields.io/badge/StudyPilot%20AI-v1.0.0-6366F1?style=for-the-badge&logo=rocket&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React 18](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Claude 3.5 Sonnet](https://img.shields.io/badge/Claude_3.5_Sonnet-D97706?style=for-the-badge&logo=anthropic&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)

**An intelligent, production-ready SaaS study companion that dynamically plans, reschedules, quizzes, and coaches students for peak academic performance.**

[Features](#-core-features) • [Architecture](#-architecture) • [Quickstart](#-local-quickstart) • [API Docs](#-api-endpoints) • [Deployment](#-deployment-guide)

</div>

---

## 🌟 Core Features

### 1. 🤖 Adaptive Day-by-Day AI Study Plan Generator
- Schedules topics based on **target exam dates, difficulty levels (Hard/Medium/Easy), weightage, and daily available study hours**.
- Automatically interleaves subjects to prevent cognitive fatigue.
- Injects **Spaced Repetition Review checkpoints (+1d, +3d, +7d)** and weekend diagnostic quizzes.

### 2. 🔄 1-Click Intelligent Rescheduling Engine
- Missed a session? StudyPilot recalculates upcoming buffer slots without overloading future days or pushing back exam readiness.

### 3. 📝 AI Quiz Arena & Diagnostic Scoring
- Generates tailored MCQs with answer verification, detailed reasoning breakdowns, and automatic **Weak Topic Tagging**.

### 4. 🎯 Weak Topic Detection Radar
- Diagnostic algorithms analyze quiz accuracies and self-rated confidence to flag vulnerable syllabus areas and auto-prescribe micro-revisions.

### 5. 📑 AI Notes Summarizer & 3D Interactive Flashcards
- Transform lecture transcripts and textbook notes into structured cheat-sheets, high-yield exam traps, and interactive 3D flip flashcards.

### 6. 💬 StudyPilot Copilot (Socratic AI Tutor)
- Context-aware study tutor powered by Claude 3.5 Sonnet to explain difficult theorems using intuitive real-world analogies (Feynman technique).

### 7. ⏱️ Focus Pomodoro & Ambient Sound Studio
- Integrated 25/5 focus timer linked directly to study sessions with Web Audio ambient background noise (Rain, White Noise, 40Hz Binaural Focus Tone).

### 8. 📊 Comprehensive Analytics & Readiness Score
- Real-time **Readiness Index (0–100%)**, 7-Day Study Velocity vs Target Goal, and 30-Day GitHub-style Study Activity Heatmap.

---

## 🏗️ Architecture & Technology Stack

```
ai-study-planner/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI routers (auth, subjects, schedule, ai_tools, analytics)
│   │   ├── core/         # Config, JWT security, database manager (MongoDB + Local fallback)
│   │   ├── models/       # Pydantic schemas and validation models
│   │   ├── services/     # AI service (Claude API), adaptive scheduler, diagnostics engine
│   │   └── main.py       # FastAPI application entrypoint
│   ├── requirements.txt  # Python backend dependencies
│   ├── .env.example      # Example environment variables
│   └── seed_data.py      # Demo seed database
├── frontend/
│   ├── src/
│   │   ├── components/   # Dashboard, Calendar, Subjects, Quiz Arena, Notes, Assistant, Pomodoro, Analytics
│   │   ├── context/      # AuthContext, ThemeContext
│   │   ├── services/     # Axios API service clients
│   │   ├── App.jsx       # Tab coordinator and layout
│   │   ├── main.jsx      # React DOM bootstrap
│   │   └── index.css     # Tailwind & Glassmorphism design tokens
│   ├── index.html        # HTML shell with Outfit & Inter typography
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## 🚀 Local Quickstart

### Prerequisites
- **Node.js**: v18+ or v20+
- **Python**: v3.10+ or v3.11+
- **MongoDB** *(Optional)*: If MongoDB is not running, the application automatically uses a resilient, high-performance embedded JSON document store out of the box!

### 1. Backend Setup
```bash
# Navigate to backend folder
cd backend

# Create and activate virtual environment (optional)
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install requirements
pip install -r requirements.txt

# Run FastAPI server with hot-reload
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
 Backend will be live at: `http://localhost:8000`  
 Interactive Swagger API Docs: `http://localhost:8000/docs`

---

### 2. Frontend Setup
```bash
# Navigate to frontend folder
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
 Frontend will be live at: `http://localhost:5173`

---

## 🔑 Environment Variables Configuration

Create a `.env` file in the `backend/` directory:

```ini
PORT=8000
HOST=0.0.0.0
ENVIRONMENT=development

# JWT Secret
SECRET_KEY=studypilot_super_secret_jwt_key_change_in_production_2026_x89!
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# Database
MONGODB_URL=mongodb://localhost:27017
DATABASE_NAME=studypilot_db

# Anthropic Claude API Key (Optional override - built-in AI heuristics run out of the box!)
ANTHROPIC_API_KEY=your_anthropic_claude_api_key_here
DEFAULT_AI_MODEL=claude-3-5-sonnet-20241022
```

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/demo-login` | 1-Click demo student login (Alex Turner) |
| `POST` | `/api/v1/auth/register` | Register new student account |
| `POST` | `/api/v1/auth/login` | JWT login |
| `GET` | `/api/v1/subjects` | List subjects & syllabus topics with progress |
| `POST` | `/api/v1/subjects` | Create subject with subtopics |
| `GET` | `/api/v1/schedule` | Get weekly / daily study calendar |
| `POST` | `/api/v1/schedule/generate` | Generate adaptive AI study plan |
| `POST` | `/api/v1/schedule/reschedule` | 1-Click adaptive rescheduling for missed tasks |
| `POST` | `/api/v1/ai/quiz/generate` | Generate targeted MCQs practice quiz |
| `POST` | `/api/v1/ai/quiz/submit` | Submit quiz, compute score & flag weak topics |
| `POST` | `/api/v1/ai/notes/summarize` | Generate cheat-sheet & 3D flashcards |
| `POST` | `/api/v1/ai/chat` | Socratic AI tutor conversation |
| `GET` | `/api/v1/analytics/overview` | Readiness index, study velocity & heatmaps |
| `POST` | `/api/v1/analytics/pomodoro/log`| Log completed 25-minute Pomodoro focus session |

---

## 🚢 Deployment Guide

### Deploy Backend on Render / Railway
1. Push this repository to GitHub.
2. Create a new **Web Service** on [Render](https://render.com) or [Railway](https://railway.app).
3. Set **Root Directory** to `backend`.
4. Set **Build Command** to `pip install -r requirements.txt`.
5. Set **Start Command** to `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
6. Add environment variable `ANTHROPIC_API_KEY` (if using Claude API).

### Deploy Frontend on Vercel / Netlify
1. Create a new project on [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Set **Build Command** to `npm run build`.
4. Set **Output Directory** to `dist`.
5. Add environment variable: `VITE_API_URL=https://your-backend-render-url.onrender.com/api/v1`.

---

## 📄 License
MIT License © 2026 StudyPilot AI Team.
