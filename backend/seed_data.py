import uuid
from datetime import datetime, timedelta
from backend.app.core.database import db

async def seed_user_demo_data(user_id: str):
    today = datetime.now()
    
    # 1. Seed Realistic Subjects
    subjects = [
        {
            "id": "subj_ai_ml_01",
            "user_id": user_id,
            "name": "Machine Learning & Neural Nets",
            "code": "CS-401",
            "color": "#8B5CF6",  # Purple
            "exam_date": (today + timedelta(days=14)).strftime("%Y-%m-%d"),
            "target_score": 95,
            "topics": [
                {
                    "id": "top_ml_1",
                    "name": "Backpropagation & Gradient Descent",
                    "difficulty": "Hard",
                    "estimated_hours": 3.0,
                    "priority": "High",
                    "is_completed": True,
                    "confidence_score": 85,
                    "notes": "Chain rule applications in multi-layer perceptrons."
                },
                {
                    "id": "top_ml_2",
                    "name": "Transformer Architecture & Self-Attention",
                    "difficulty": "Hard",
                    "estimated_hours": 4.0,
                    "priority": "High",
                    "is_completed": False,
                    "confidence_score": 45,
                    "notes": "Query-Key-Value projection matrices and multi-head attention."
                },
                {
                    "id": "top_ml_3",
                    "name": "Loss Functions & Regularization (L1/L2/Dropout)",
                    "difficulty": "Medium",
                    "estimated_hours": 2.5,
                    "priority": "Medium",
                    "is_completed": True,
                    "confidence_score": 90,
                    "notes": "Preventing overfitting in deep networks."
                },
                {
                    "id": "top_ml_4",
                    "name": "Convolutional Neural Networks (CNNs) & Pooling",
                    "difficulty": "Medium",
                    "estimated_hours": 2.5,
                    "priority": "Medium",
                    "is_completed": False,
                    "confidence_score": 60,
                    "notes": "Spatial feature hierarchy extraction."
                }
            ],
            "created_at": datetime.utcnow().isoformat()
        },
        {
            "id": "subj_db_02",
            "user_id": user_id,
            "name": "Distributed Systems & Cloud",
            "code": "CS-405",
            "color": "#3B82F6",  # Blue
            "exam_date": (today + timedelta(days=21)).strftime("%Y-%m-%d"),
            "target_score": 92,
            "topics": [
                {
                    "id": "top_ds_1",
                    "name": "Raft Consensus Algorithm & Leader Election",
                    "difficulty": "Hard",
                    "estimated_hours": 3.5,
                    "priority": "High",
                    "is_completed": False,
                    "confidence_score": 38,
                    "notes": "Log replication and term elections."
                },
                {
                    "id": "top_ds_2",
                    "name": "CAP Theorem & PACELC Trade-offs",
                    "difficulty": "Medium",
                    "estimated_hours": 2.0,
                    "priority": "High",
                    "is_completed": True,
                    "confidence_score": 95,
                    "notes": "Consistency vs Availability during network partitions."
                },
                {
                    "id": "top_ds_3",
                    "name": "Consistent Hashing & Distributed Caching",
                    "difficulty": "Medium",
                    "estimated_hours": 2.5,
                    "priority": "Medium",
                    "is_completed": False,
                    "confidence_score": 65,
                    "notes": "Virtual nodes and partition redistribution."
                }
            ],
            "created_at": datetime.utcnow().isoformat()
        },
        {
            "id": "subj_dsa_03",
            "user_id": user_id,
            "name": "Algorithms & Optimization",
            "code": "CS-302",
            "color": "#10B981",  # Emerald Green
            "exam_date": (today + timedelta(days=8)).strftime("%Y-%m-%d"),
            "target_score": 90,
            "topics": [
                {
                    "id": "top_dsa_1",
                    "name": "Dynamic Programming (Knapsack & DP on Trees)",
                    "difficulty": "Hard",
                    "estimated_hours": 4.0,
                    "priority": "High",
                    "is_completed": False,
                    "confidence_score": 50,
                    "notes": "Optimal substructure and memoization state design."
                },
                {
                    "id": "top_dsa_2",
                    "name": "Graph Algorithms (Dijkstra, Bellman-Ford, A*)",
                    "difficulty": "Medium",
                    "estimated_hours": 3.0,
                    "priority": "High",
                    "is_completed": True,
                    "confidence_score": 88,
                    "notes": "Shortest path and heuristic exploration."
                },
                {
                    "id": "top_dsa_3",
                    "name": "Amortized Analysis & Disjoint Set Union (DSU)",
                    "difficulty": "Easy",
                    "estimated_hours": 1.5,
                    "priority": "Low",
                    "is_completed": True,
                    "confidence_score": 95,
                    "notes": "Path compression and union by rank."
                }
            ],
            "created_at": datetime.utcnow().isoformat()
        }
    ]

    for s in subjects:
        existing = await db.find_one("subjects", {"id": s["id"]})
        if not existing:
            await db.insert_one("subjects", s)

    # 2. Seed Initial Study Sessions for current week
    sessions = [
        # Completed yesterday
        {
            "id": "sess_01",
            "user_id": user_id,
            "subject_id": "subj_ai_ml_01",
            "subject_name": "Machine Learning & Neural Nets",
            "subject_color": "#8B5CF6",
            "topic_id": "top_ml_1",
            "topic_name": "Backpropagation & Gradient Descent",
            "date": (today - timedelta(days=1)).strftime("%Y-%m-%d"),
            "start_time": "09:00",
            "duration_minutes": 90,
            "session_type": "Study",
            "difficulty": "Hard",
            "is_completed": True,
            "is_missed": False,
            "notes": "Mastered matrix calculus proofs and SGD variants."
        },
        # Scheduled Today
        {
            "id": "sess_02",
            "user_id": user_id,
            "subject_id": "subj_ai_ml_01",
            "subject_name": "Machine Learning & Neural Nets",
            "subject_color": "#8B5CF6",
            "topic_id": "top_ml_2",
            "topic_name": "Transformer Architecture & Self-Attention",
            "date": today.strftime("%Y-%m-%d"),
            "start_time": "09:30",
            "duration_minutes": 90,
            "session_type": "Study",
            "difficulty": "Hard",
            "is_completed": False,
            "is_missed": False,
            "notes": "Focus on multi-head attention math and positional embeddings."
        },
        {
            "id": "sess_03",
            "user_id": user_id,
            "subject_id": "subj_dsa_03",
            "subject_name": "Algorithms & Optimization",
            "subject_color": "#10B981",
            "topic_id": "top_dsa_1",
            "topic_name": "Dynamic Programming (Knapsack & DP on Trees)",
            "date": today.strftime("%Y-%m-%d"),
            "start_time": "14:00",
            "duration_minutes": 75,
            "session_type": "Study",
            "difficulty": "Hard",
            "is_completed": False,
            "is_missed": False,
            "notes": "Solve 3 classic leetcode hard problems on DP state transitions."
        },
        # Scheduled Tomorrow
        {
            "id": "sess_04",
            "user_id": user_id,
            "subject_id": "subj_db_02",
            "subject_name": "Distributed Systems & Cloud",
            "subject_color": "#3B82F6",
            "topic_id": "top_ds_1",
            "topic_name": "Raft Consensus Algorithm & Leader Election",
            "date": (today + timedelta(days=1)).strftime("%Y-%m-%d"),
            "start_time": "10:00",
            "duration_minutes": 90,
            "session_type": "Study",
            "difficulty": "Hard",
            "is_completed": False,
            "is_missed": False,
            "notes": "Review state machine safety invariants and heartbeat timers."
        },
        # Scheduled Day After Tomorrow - Spaced Repetition Revision
        {
            "id": "sess_05",
            "user_id": user_id,
            "subject_id": "subj_ai_ml_01",
            "subject_name": "Machine Learning & Neural Nets",
            "subject_color": "#8B5CF6",
            "topic_id": "top_ml_1",
            "topic_name": "Revision: Backpropagation Proofs",
            "date": (today + timedelta(days=2)).strftime("%Y-%m-%d"),
            "start_time": "11:30",
            "duration_minutes": 45,
            "session_type": "Revision",
            "difficulty": "Medium",
            "is_completed": False,
            "is_missed": False,
            "notes": "Spaced repetition 3-day recall check."
        }
    ]

    for s in sessions:
        existing = await db.find_one("sessions", {"id": s["id"]})
        if not existing:
            await db.insert_one("sessions", s)
