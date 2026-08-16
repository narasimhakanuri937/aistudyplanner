import uuid
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

class SchedulerService:
    def _parse_date(self, date_str: str) -> datetime:
        try:
            return datetime.strptime(date_str, "%Y-%m-%d")
        except Exception:
            return datetime.now()

    def generate_heuristic_plan(
        self,
        subjects: List[Dict[str, Any]],
        start_date_str: Optional[str] = None,
        daily_target_hours: float = 4.0,
        weekend_target_hours: float = 6.0,
        preferred_time: str = "morning"
    ) -> List[Dict[str, Any]]:
        start_date = self._parse_date(start_date_str) if start_date_str else datetime.now()
        
        # Flatten all topics across subjects and compute priority score
        topic_queue = []
        for sub in subjects:
            exam_dt = self._parse_date(sub.get("exam_date", ""))
            days_to_exam = max(1, (exam_dt - start_date).days)
            
            for top in sub.get("topics", []):
                diff_weight = {"Hard": 3.0, "Medium": 2.0, "Easy": 1.0}.get(top.get("difficulty", "Medium"), 2.0)
                prio_weight = {"High": 3.0, "Medium": 2.0, "Low": 1.0}.get(top.get("priority", "Medium"), 2.0)
                
                # Earlier exam and harder topic = higher score
                urgency = 100.0 / (days_to_exam + 0.1)
                rank_score = (diff_weight * 2.0) + (prio_weight * 1.5) + (urgency * 1.2)
                
                # Check if already completed
                if not top.get("is_completed", False):
                    topic_queue.append({
                        "subject_id": sub.get("id"),
                        "subject_name": sub.get("name"),
                        "subject_color": sub.get("color", "#6366F1"),
                        "topic_id": top.get("id"),
                        "topic_name": top.get("name"),
                        "difficulty": top.get("difficulty", "Medium"),
                        "est_hours": float(top.get("estimated_hours", 2.0)),
                        "rank_score": rank_score,
                        "exam_date": sub.get("exam_date")
                    })

        # Sort queue by priority rank (highest first)
        topic_queue.sort(key=lambda x: x["rank_score"], reverse=True)

        # Build day-by-day timetable
        time_presets = {
            "morning": ["08:00", "09:30", "11:00", "14:00", "16:00", "18:00"],
            "afternoon": ["13:00", "14:30", "16:00", "17:30", "19:30", "21:00"],
            "evening": ["17:00", "18:30", "20:00", "21:30", "23:00"],
            "night": ["20:00", "21:30", "23:00", "00:30", "02:00"]
        }
        slot_times = time_presets.get(preferred_time.lower(), time_presets["morning"])

        sessions: List[Dict[str, Any]] = []
        current_day_offset = 0
        topic_idx = 0
        completed_topics_for_spaced_rep = []

        max_planning_days = 30
        
        while topic_idx < len(topic_queue) and current_day_offset < max_planning_days:
            target_day = start_date + timedelta(days=current_day_offset)
            target_day_str = target_day.strftime("%Y-%m-%d")
            is_weekend = target_day.weekday() >= 5
            day_capacity_hours = weekend_target_hours if is_weekend else daily_target_hours
            
            allocated_minutes = 0
            max_day_minutes = int(day_capacity_hours * 60)
            slot_idx = 0

            # 1. Spaced Repetition Check: Check if we have topics to revise on day +1, +3, +7
            if completed_topics_for_spaced_rep and slot_idx < len(slot_times) and (current_day_offset % 3 == 0):
                rev_topic = completed_topics_for_spaced_rep[0]
                sessions.append({
                    "id": str(uuid.uuid4()),
                    "subject_id": rev_topic["subject_id"],
                    "subject_name": rev_topic["subject_name"],
                    "subject_color": rev_topic["subject_color"],
                    "topic_id": rev_topic["topic_id"],
                    "topic_name": f"Revision: {rev_topic['topic_name']}",
                    "date": target_day_str,
                    "start_time": slot_times[slot_idx % len(slot_times)],
                    "duration_minutes": 45,
                    "session_type": "Revision",
                    "difficulty": rev_topic["difficulty"],
                    "is_completed": False,
                    "is_missed": False,
                    "notes": "Spaced repetition recall & active problem solving."
                })
                allocated_minutes += 45
                slot_idx += 1

            # 2. Fill primary study topics
            while allocated_minutes + 60 <= max_day_minutes and topic_idx < len(topic_queue) and slot_idx < len(slot_times):
                curr = topic_queue[topic_idx]
                session_duration = 60 if curr["difficulty"] == "Easy" else (75 if curr["difficulty"] == "Medium" else 90)
                
                sessions.append({
                    "id": str(uuid.uuid4()),
                    "subject_id": curr["subject_id"],
                    "subject_name": curr["subject_name"],
                    "subject_color": curr["subject_color"],
                    "topic_id": curr["topic_id"],
                    "topic_name": curr["topic_name"],
                    "date": target_day_str,
                    "start_time": slot_times[slot_idx % len(slot_times)],
                    "duration_minutes": session_duration,
                    "session_type": "Study",
                    "difficulty": curr["difficulty"],
                    "is_completed": False,
                    "is_missed": False,
                    "notes": f"Focus on understanding core mechanics of {curr['topic_name']}."
                })
                
                completed_topics_for_spaced_rep.append(curr)
                allocated_minutes += session_duration
                slot_idx += 1
                topic_idx += 1

            # 3. Add a Practice Quiz checkpoint on weekends
            if is_weekend and slot_idx < len(slot_times) and allocated_minutes + 30 <= max_day_minutes and completed_topics_for_spaced_rep:
                recent = completed_topics_for_spaced_rep[-1]
                sessions.append({
                    "id": str(uuid.uuid4()),
                    "subject_id": recent["subject_id"],
                    "subject_name": recent["subject_name"],
                    "subject_color": recent["subject_color"],
                    "topic_id": recent["topic_id"],
                    "topic_name": f"Quiz: {recent['topic_name']}",
                    "date": target_day_str,
                    "start_time": slot_times[slot_idx % len(slot_times)],
                    "duration_minutes": 30,
                    "session_type": "Practice Quiz",
                    "difficulty": recent["difficulty"],
                    "is_completed": False,
                    "is_missed": False,
                    "notes": "Timed diagnostic quiz to benchmark retention."
                })

            current_day_offset += 1

        return sessions

    def reschedule_missed_sessions(
        self,
        all_sessions: List[Dict[str, Any]],
        daily_target_hours: float = 4.0,
        weekend_target_hours: float = 6.0
    ) -> List[Dict[str, Any]]:
        today = datetime.now().date()
        
        # Identify overdue and incomplete sessions
        missed = []
        upcoming = []
        
        for s in all_sessions:
            s_date = self._parse_date(s.get("date", "")).date()
            if s_date < today and not s.get("is_completed", False):
                s["is_missed"] = True
                missed.append(s)
            else:
                upcoming.append(s)

        if not missed:
            return all_sessions

        # Calculate daily workloads in upcoming schedule
        daily_minutes: Dict[str, int] = {}
        for s in upcoming:
            d_str = s.get("date")
            daily_minutes[d_str] = daily_minutes.get(d_str, 0) + s.get("duration_minutes", 60)

        # Distribute missed sessions starting from today onwards
        future_day_idx = 0
        for m in missed:
            reallocated = False
            while not reallocated and future_day_idx < 30:
                candidate_date = today + timedelta(days=future_day_idx)
                c_date_str = candidate_date.strftime("%Y-%m-%d")
                is_weekend = candidate_date.weekday() >= 5
                cap_min = int((weekend_target_hours if is_weekend else daily_target_hours) * 60)
                
                curr_load = daily_minutes.get(c_date_str, 0)
                dur = m.get("duration_minutes", 60)
                
                if curr_load + dur <= cap_min:
                    # Move to this day
                    m["date"] = c_date_str
                    m["is_missed"] = False
                    m["notes"] = (m.get("notes") or "") + " [⚡ AI Rescheduled]"
                    daily_minutes[c_date_str] = curr_load + dur
                    upcoming.append(m)
                    reallocated = True
                else:
                    future_day_idx += 1

            if not reallocated:
                # Force onto furthest day
                far_date = (today + timedelta(days=7)).strftime("%Y-%m-%d")
                m["date"] = far_date
                m["is_missed"] = False
                m["notes"] = (m.get("notes") or "") + " [⚡ AI Rescheduled]"
                upcoming.append(m)

        # Sort all updated sessions chronologically
        upcoming.sort(key=lambda x: (x.get("date", ""), x.get("start_time", "")))
        return upcoming

scheduler_service = SchedulerService()
