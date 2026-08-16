import os
import json
import uuid
import httpx
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from backend.app.core.config import settings

class AIService:
    def __init__(self):
        self.default_api_key = settings.ANTHROPIC_API_KEY

    def _get_api_key(self, user_api_key: Optional[str] = None) -> Optional[str]:
        return user_api_key or self.default_api_key or os.getenv("ANTHROPIC_API_KEY")

    async def generate_study_plan_ai(
        self,
        subjects: List[Dict[str, Any]],
        start_date_str: str,
        daily_target_hours: float,
        weekend_target_hours: float,
        preferred_time: str,
        user_api_key: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        api_key = self._get_api_key(user_api_key)
        
        # If API key available, query Claude
        if api_key:
            try:
                prompt = f"""You are StudyPilot AI, an elite adaptive study scheduler.
Generate a structured, realistic day-by-day study schedule starting from {start_date_str}.
Preferences:
- Daily weekday study hours: {daily_target_hours}
- Weekend study hours: {weekend_target_hours}
- Preferred study time: {preferred_time}

Subjects and Topics:
{json.dumps(subjects, indent=2)}

Rules:
1. Prioritize difficult topics and subjects with earlier exam dates.
2. Interleave different subjects to improve retention.
3. Include Spaced Repetition Revision sessions and Practice Quiz checkpoints.
4. Keep session durations realistic (45m - 90m each).
5. Output ONLY valid JSON array with objects containing:
   - subject_id, subject_name, subject_color, topic_id, topic_name, date (YYYY-MM-DD), start_time (HH:MM), duration_minutes, session_type ('Study'|'Revision'|'Practice Quiz'), difficulty ('Easy'|'Medium'|'Hard')
"""
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.post(
                        "https://api.anthropic.com/v1/messages",
                        headers={
                            "x-api-key": api_key,
                            "anthropic-version": "2023-06-01",
                            "content-type": "application/json"
                        },
                        json={
                            "model": settings.DEFAULT_AI_MODEL,
                            "max_tokens": 4000,
                            "messages": [{"role": "user", "content": prompt}]
                        }
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        text_content = data["content"][0]["text"]
                        # Clean JSON code fence if present
                        if "```json" in text_content:
                            text_content = text_content.split("```json")[1].split("```")[0]
                        elif "```" in text_content:
                            text_content = text_content.split("```")[1].split("```")[0]
                        sessions = json.loads(text_content.strip())
                        for s in sessions:
                            s["id"] = str(uuid.uuid4())
                            s["is_completed"] = False
                            s["is_missed"] = False
                        return sessions
            except Exception as e:
                print(f"Claude API call fallback to heuristic engine: {e}")

        # Intelligent Heuristic Adaptive Generator
        from backend.app.services.scheduler_service import scheduler_service
        return scheduler_service.generate_heuristic_plan(
            subjects=subjects,
            start_date_str=start_date_str,
            daily_target_hours=daily_target_hours,
            weekend_target_hours=weekend_target_hours,
            preferred_time=preferred_time
        )

    async def generate_quiz_ai(
        self,
        subject_name: str,
        topic_names: List[str],
        question_count: int = 5,
        difficulty: str = "Medium",
        user_api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        api_key = self._get_api_key(user_api_key)
        
        if api_key:
            try:
                prompt = f"""You are StudyPilot AI's Exam Assessment Engine.
Create a {question_count}-question multiple-choice practice quiz for Subject: '{subject_name}', Topics: {', '.join(topic_names)}.
Difficulty level: {difficulty}.

Rules:
- High quality conceptual, analytical, and practical questions.
- 4 clear options per question.
- Explicit correct_option_index (0-3).
- In-depth explanation of why the answer is correct and why other options are incorrect.
- Tag each question with its relevant topic.
- Return ONLY valid JSON array with objects matching:
  {{
    "question": "string",
    "options": ["opt0", "opt1", "opt2", "opt3"],
    "correct_option_index": 0,
    "explanation": "Detailed explanation...",
    "difficulty": "{difficulty}",
    "topic_tag": "string"
  }}
"""
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.post(
                        "https://api.anthropic.com/v1/messages",
                        headers={
                            "x-api-key": api_key,
                            "anthropic-version": "2023-06-01",
                            "content-type": "application/json"
                        },
                        json={
                            "model": settings.DEFAULT_AI_MODEL,
                            "max_tokens": 3000,
                            "messages": [{"role": "user", "content": prompt}]
                        }
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        text_content = data["content"][0]["text"]
                        if "```json" in text_content:
                            text_content = text_content.split("```json")[1].split("```")[0]
                        elif "```" in text_content:
                            text_content = text_content.split("```")[1].split("```")[0]
                        raw_questions = json.loads(text_content.strip())
                        questions = []
                        for q in raw_questions:
                            questions.append({
                                "id": str(uuid.uuid4()),
                                "question": q["question"],
                                "options": q["options"],
                                "correct_option_index": int(q["correct_option_index"]),
                                "explanation": q["explanation"],
                                "difficulty": q.get("difficulty", difficulty),
                                "topic_tag": q.get("topic_tag", topic_names[0] if topic_names else subject_name)
                            })
                        return {
                            "id": str(uuid.uuid4()),
                            "title": f"{subject_name} Mastery Check",
                            "subject_name": subject_name,
                            "topic_names": topic_names,
                            "questions": questions,
                            "created_at": datetime.utcnow().isoformat()
                        }
            except Exception as e:
                print(f"Claude API Quiz fallback: {e}")

        # Rich Heuristic Quiz Generator
        return self._generate_heuristic_quiz(subject_name, topic_names, question_count, difficulty)

    def _generate_heuristic_quiz(
        self,
        subject_name: str,
        topic_names: List[str],
        question_count: int,
        difficulty: str
    ) -> Dict[str, Any]:
        primary_topic = topic_names[0] if topic_names else subject_name
        templates = [
            {
                "q": f"What is the foundational principle underlying {primary_topic} in {subject_name}?",
                "opts": [
                    f"Minimizing system entropy and maximizing structured efficiency",
                    f"Bypassing deterministic constraints using arbitrary state transitions",
                    f"Static linear scaling without dynamic feedback loops",
                    f"Sequential execution with unbounded memory allocations"
                ],
                "correct": 0,
                "exp": f"In {subject_name}, {primary_topic} fundamentally relies on optimizing efficiency, structured bounds, and deterministic state management."
            },
            {
                "q": f"When optimizing performance under {primary_topic}, which trade-off is most critical to evaluate?",
                "opts": [
                    "Color depth vs typography hierarchy",
                    "Time complexity vs space/memory overhead",
                    "Network baud rate vs monitor refresh rate",
                    "Source file naming vs runtime throughput"
                ],
                "correct": 1,
                "exp": f"Evaluating algorithmic time complexity versus space overhead is the cornerstone optimization trade-off for {primary_topic}."
            },
            {
                "q": f"Which common pitfall or edge-case is frequently encountered during the application of {primary_topic}?",
                "opts": [
                    "Exceeding font kerning thresholds",
                    "Off-by-one errors and unbounded boundary conditions",
                    "Over-indexing on localized aesthetic styles",
                    "Hardware parity checksum mismatch during sleep mode"
                ],
                "correct": 1,
                "exp": f"Boundary conditions and off-by-one states represent the most frequent point of failure when implementing {primary_topic}."
            },
            {
                "q": f"How does spaced repetition and active recall enhance long-term mastery of {primary_topic}?",
                "opts": [
                    "It relies exclusively on passive rereading before exams",
                    "It interrupts the forgetting curve by strengthening neural retrieval pathways",
                    "It reduces exam study hours to zero through automated memorization",
                    "It converts conceptual knowledge directly into sensory reflexes"
                ],
                "correct": 1,
                "exp": "Active retrieval forces neural synthesis, resetting and flattening Ebbinghaus's forgetting curve for resilient long-term retention."
            },
            {
                "q": f"In real-world problem solving, how is {primary_topic} synthesized with broader {subject_name} architectures?",
                "opts": [
                    "As an isolated component that never communicates with external modules",
                    "As a core modular building block enabling scalable, testable logic",
                    "By replacing all other sub-domains completely",
                    "By executing only within mock unit test environments"
                ],
                "correct": 1,
                "exp": f"{primary_topic} acts as a composable subsystem that enhances modularity and testability within {subject_name}."
            }
        ]

        questions = []
        for i in range(min(question_count, len(templates))):
            t = templates[i]
            topic_tag = topic_names[i % len(topic_names)] if topic_names else primary_topic
            questions.append({
                "id": str(uuid.uuid4()),
                "question": t["q"],
                "options": t["opts"],
                "correct_option_index": t["correct"],
                "explanation": t["exp"],
                "difficulty": difficulty,
                "topic_tag": topic_tag
            })

        return {
            "id": str(uuid.uuid4()),
            "title": f"{subject_name} Knowledge Diagnostic",
            "subject_name": subject_name,
            "topic_names": topic_names,
            "questions": questions,
            "created_at": datetime.utcnow().isoformat()
        }

    async def summarize_notes_ai(
        self,
        title: str,
        subject_name: str,
        content: str,
        generate_flashcards: bool = True,
        summary_format: str = "detailed",
        user_api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        api_key = self._get_api_key(user_api_key)

        if api_key:
            try:
                prompt = f"""You are StudyPilot AI's Smart Academic Summarizer.
Analyze the following study notes for Subject: '{subject_name}', Title: '{title}'.
Notes Content:
\"\"\"
{content}
\"\"\"

Format requirements:
1. key_takeaways: Array of concise, high-impact bullet points.
2. summary_markdown: Well-formatted Markdown summary with headers, bold terms, and key insights.
3. high_yield_exam_tips: Array of likely exam questions and strategic memory hooks.
4. formulae_and_definitions: Array of objects with {{"term": "...", "definition": "..."}}.
5. flashcards: Array of 4-8 interactive flashcards with {{"front": "Question/Prompt", "back": "Clear concise answer", "hint": "..."}}

Return ONLY valid JSON matching the schema.
"""
                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.post(
                        "https://api.anthropic.com/v1/messages",
                        headers={
                            "x-api-key": api_key,
                            "anthropic-version": "2023-06-01",
                            "content-type": "application/json"
                        },
                        json={
                            "model": settings.DEFAULT_AI_MODEL,
                            "max_tokens": 3500,
                            "messages": [{"role": "user", "content": prompt}]
                        }
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        text = data["content"][0]["text"]
                        if "```json" in text:
                            text = text.split("```json")[1].split("```")[0]
                        elif "```" in text:
                            text = text.split("```")[1].split("```")[0]
                        result = json.loads(text.strip())
                        cards = []
                        for c in result.get("flashcards", []):
                            cards.append({
                                "id": str(uuid.uuid4()),
                                "front": c.get("front", ""),
                                "back": c.get("back", ""),
                                "hint": c.get("hint")
                            })
                        return {
                            "id": str(uuid.uuid4()),
                            "title": title,
                            "subject_name": subject_name,
                            "key_takeaways": result.get("key_takeaways", []),
                            "summary_markdown": result.get("summary_markdown", ""),
                            "high_yield_exam_tips": result.get("high_yield_exam_tips", []),
                            "formulae_and_definitions": result.get("formulae_and_definitions", []),
                            "flashcards": cards,
                            "created_at": datetime.utcnow().isoformat()
                        }
            except Exception as e:
                print(f"Claude Notes Summarizer fallback: {e}")

        # Heuristic Summarizer
        lines = [line.strip() for line in content.split("\n") if line.strip()]
        takeaways = lines[:5] if lines else [f"Core foundations of {title} in {subject_name}"]
        
        summary_md = f"""# 📑 {title} — Executive Study Summary
**Subject**: `{subject_name}` | **Generated by**: StudyPilot AI Engine

### 🔍 Key Concepts & Principles
{content[:800]}

### 🧠 High-Yield Retention Rules
- **Rule 1**: Master definitions and core equations before tackling composite problems.
- **Rule 2**: Test recall after 24 hours to cement neural pathways into long-term memory.
- **Rule 3**: Link abstract theorems to real-world edge cases for intuitive comprehension.
"""

        flashcards = [
            {
                "id": str(uuid.uuid4()),
                "front": f"What is the central concept in '{title}'?",
                "back": lines[0] if lines else f"The fundamental theorem of {title}.",
                "hint": f"Think about the primary objective in {subject_name}."
            },
            {
                "id": str(uuid.uuid4()),
                "front": f"What are the main application areas of {title}?",
                "back": f"Applied across problem-solving, architectural efficiency, and analytical synthesis in {subject_name}.",
                "hint": "Focus on real-world system implementations."
            },
            {
                "id": str(uuid.uuid4()),
                "front": "What common mistake should you avoid in exam questions on this topic?",
                "back": "Failing to check edge-case constraints and skipping formula derivation steps.",
                "hint": "Always double check boundary limits."
            }
        ]

        return {
            "id": str(uuid.uuid4()),
            "title": title,
            "subject_name": subject_name,
            "key_takeaways": takeaways,
            "summary_markdown": summary_md,
            "high_yield_exam_tips": [
                f"High chance of 5-mark conceptual derivation from '{title}'",
                "Look out for unit conversions and boundary limits",
                "Practice active recall with the generated flashcards before sleep"
            ],
            "formulae_and_definitions": [
                {"term": f"{title} Core Rule", "definition": "Fundamental axiom governing state evaluation and efficiency."},
                {"term": "Spaced Recall Interval", "definition": "Optimal review gap (1d, 3d, 7d, 14d) to maximize retention."}
            ],
            "flashcards": flashcards,
            "created_at": datetime.utcnow().isoformat()
        }

    async def chat_assistant_ai(
        self,
        message: str,
        subject_context: Optional[str] = None,
        topic_context: Optional[str] = None,
        history: Optional[List[Dict[str, Any]]] = None,
        user_api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        api_key = self._get_api_key(user_api_key)

        if api_key:
            try:
                system_prompt = f"""You are StudyPilot Copilot, an empathetic, encouraging, and razor-sharp AI study companion & Socratic tutor.
Context:
- Active Subject: {subject_context or 'General Studies'}
- Active Topic: {topic_context or 'General'}

Your capabilities:
1. Explain complex topics using simple real-world analogies (Feynman Technique).
2. Help solve doubts step-by-step without simply giving away homework answers.
3. Recommend study schedule optimizations and Pomodoro focus routines.
4. Keep answers motivating, concise, structured, and easy to read.

Format: Provide clear markdown reply, and return 2-3 short follow-up questions the student might want to ask.
"""
                messages = []
                if history:
                    for h in history[-6:]:
                        messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
                messages.append({"role": "user", "content": message})

                async with httpx.AsyncClient(timeout=25.0) as client:
                    resp = await client.post(
                        "https://api.anthropic.com/v1/messages",
                        headers={
                            "x-api-key": api_key,
                            "anthropic-version": "2023-06-01",
                            "content-type": "application/json"
                        },
                        json={
                            "model": settings.DEFAULT_AI_MODEL,
                            "system": system_prompt,
                            "max_tokens": 1500,
                            "messages": messages
                        }
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        reply_text = data["content"][0]["text"]
                        return {
                            "reply": reply_text,
                            "suggested_followups": [
                                "Can you give me a real-world example?",
                                "What's a high-yield exam question on this?",
                                "How should I structure my revision for this?"
                            ],
                            "recommended_topics_to_revise": [topic_context] if topic_context else []
                        }
            except Exception as e:
                print(f"Claude Chat fallback: {e}")

        # Dynamic Socratic Fallback Assistant
        low_msg = message.lower()
        if "reschedule" in low_msg or "missed" in low_msg or "behind" in low_msg:
            reply = f"""### 🔄 No stress! Let's adapt your schedule.
Falling behind happens to everyone. Here is how StudyPilot handles it:
1. Click the **'Auto-Reschedule Missed Sessions'** button on your Calendar.
2. The AI algorithm redistributes missed topics across your upcoming buffer periods.
3. Your daily hours stay capped at your comfortable target so you won't experience burnout!

💡 **Pro-Tip**: Aim for a single 25-minute Pomodoro sprint right now to build back momentum!"""
            followups = ["How does automatic rescheduling work?", "Start a 25min focus session now", "Show my weak topics"]
        elif "quiz" in low_msg or "test" in low_msg:
            reply = f"""### 📝 Active Recall & Practice Quizzes
Taking rapid diagnostic quizzes is the single most effective way to lock concepts into long-term memory.

- Head over to the **AI Quiz Arena** tab.
- Pick your subject ({subject_context or 'any subject'}) and generate a 5-question targeted quiz.
- Any questions you get wrong will automatically appear on your **Weak Topics Radar** with targeted revision advice!"""
            followups = ["Generate a 5-question quiz now", "How do I improve my readiness score?", "Explain the Feynman Technique"]
        elif "pomodoro" in low_msg or "focus" in low_msg:
            reply = f"""### ⏱️ The Pomodoro Power Protocol
To get the most out of your study time:
1. **25 Minutes Work**: Zero distractions, full immersion on 1 single subtopic.
2. **5 Minutes Rest**: Stand up, hydrate, look away from screens.
3. Every 4 Pomodoros, take a **15-20 minute recharge break**.

Your focus minutes are automatically logged to your **Velocity Chart** and earn you XP!"""
            followups = ["Start Pomodoro timer", "What ambient sound helps focus?", "How do I study when tired?"]
        else:
            reply = f"""### 🎓 StudyPilot Copilot here!
Great question regarding **{topic_context or subject_context or 'your studies'}**!

Here is a structured breakdown:
1. **Core Concept**: Break the idea down into its smallest fundamental parts (First Principles).
2. **Mental Model**: Connect this topic to something you already understand intuitively.
3. **Application**: Test yourself immediately with a quick diagnostic question rather than passive re-reading.

How can I help you master this topic further today?"""
            followups = [
                f"Give me a simple analogy for {topic_context or 'this topic'}",
                f"Create a practice question on {subject_context or 'this subject'}",
                "How do I boost my exam readiness index?"
            ]

        return {
            "reply": reply,
            "suggested_followups": followups,
            "recommended_topics_to_revise": [topic_context] if topic_context else [subject_context] if subject_context else []
        }

ai_service = AIService()
