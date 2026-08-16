from typing import List, Dict, Any

class DiagnosticsService:
    def analyze_weak_topics(
        self,
        subjects: List[Dict[str, Any]],
        quiz_submissions: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        # Topic accuracy tracking: topic_name -> { "correct": int, "total": int, "subject": str, "difficulty": str }
        topic_stats: Dict[str, Dict[str, Any]] = {}

        # 1. Evaluate quiz breakdown
        for sub in quiz_submissions:
            breakdown = sub.get("question_breakdown", [])
            for q in breakdown:
                t_tag = q.get("topic_tag", "General Concept")
                sub_name = sub.get("subject_name", "General")
                is_corr = q.get("is_correct", False)
                diff = q.get("difficulty", "Medium")

                if t_tag not in topic_stats:
                    topic_stats[t_tag] = {
                        "correct": 0,
                        "total": 0,
                        "subject": sub_name,
                        "difficulty": diff
                    }
                topic_stats[t_tag]["total"] += 1
                if is_corr:
                    topic_stats[t_tag]["correct"] += 1

        # 2. Check low confidence or hard incomplete topics from subjects
        for s in subjects:
            for top in s.get("topics", []):
                t_name = top.get("name", "")
                conf = top.get("confidence_score", 50)
                diff = top.get("difficulty", "Medium")
                if t_name not in topic_stats and conf < 60:
                    topic_stats[t_name] = {
                        "correct": int(conf / 20),
                        "total": 5,
                        "subject": s.get("name", "General"),
                        "difficulty": diff
                    }

        weak_list = []
        for t_name, stats in topic_stats.items():
            total = stats["total"]
            corr = stats["correct"]
            acc = round((corr / max(1, total)) * 100, 1)

            if acc < 70:
                if acc < 40:
                    status_badge = "Critical"
                    rec = f"Prioritize immediate Feynman technique review and 3 practice problems on {t_name}."
                elif acc < 60:
                    status_badge = "Needs Review"
                    rec = f"Schedule a 30m active recall session and review flashcards for {t_name}."
                else:
                    status_badge = "Moderate"
                    rec = f"Take a quick 5-question micro-quiz on {t_name} to solidify mastery."

                weak_list.append({
                    "topic_name": t_name,
                    "subject_name": stats["subject"],
                    "accuracy": acc,
                    "difficulty": stats["difficulty"],
                    "status": status_badge,
                    "recommendation": rec
                })

        # Sort weakest first
        weak_list.sort(key=lambda x: x["accuracy"])
        return weak_list

    def calculate_readiness_score(
        self,
        subjects: List[Dict[str, Any]],
        sessions: List[Dict[str, Any]],
        quiz_submissions: List[Dict[str, Any]]
    ) -> int:
        # Component 1: Syllabus Coverage (40%)
        total_topics = 0
        completed_topics = 0
        for s in subjects:
            for t in s.get("topics", []):
                total_topics += 1
                if t.get("is_completed", False):
                    completed_topics += 1
        coverage_pct = (completed_topics / max(1, total_topics)) * 100

        # Component 2: Schedule Adherence (30%)
        total_sched = len(sessions)
        completed_sched = sum(1 for s in sessions if s.get("is_completed", False))
        adherence_pct = (completed_sched / max(1, total_sched)) * 100 if total_sched > 0 else 50.0

        # Component 3: Quiz Mastery (30%)
        if quiz_submissions:
            avg_quiz_score = sum(q.get("score_percentage", 50) for q in quiz_submissions) / len(quiz_submissions)
        else:
            avg_quiz_score = 65.0

        readiness = int((coverage_pct * 0.40) + (adherence_pct * 0.30) + (avg_quiz_score * 0.30))
        return min(100, max(5, readiness))

diagnostics_service = DiagnosticsService()
