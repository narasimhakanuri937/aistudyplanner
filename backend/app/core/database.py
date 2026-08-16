import os
import json
import asyncio
from typing import Dict, Any, List, Optional
import motor.motor_asyncio
from backend.app.core.config import settings

class DatabaseManager:
    def __init__(self):
        self.client = None
        self.mongo_db = None
        self.use_mongodb = False
        self.local_db_path = os.path.join(os.path.dirname(__file__), "..", "..", "data_store.json")
        self._memory_data: Dict[str, List[Dict[str, Any]]] = {
            "users": [],
            "subjects": [],
            "study_plans": [],
            "sessions": [],
            "quizzes": [],
            "quiz_submissions": [],
            "notes": [],
            "chat_messages": [],
            "analytics": []
        }
        self._lock = asyncio.Lock()

    async def connect(self):
        # Try connecting to MongoDB with a short timeout
        try:
            self.client = motor.motor_asyncio.AsyncIOMotorClient(
                settings.MONGODB_URL,
                serverSelectionTimeoutMS=2000
            )
            # Check server connection
            await self.client.admin.command('ping')
            self.mongo_db = self.client[settings.DATABASE_NAME]
            self.use_mongodb = True
            print("[DB] Connected to MongoDB successfully!")
        except Exception as e:
            self.use_mongodb = False
            print(f"[DB] MongoDB not detected or unreachable. Using resilient Local JSON DataStore.")
            self._load_local_data()

    def _load_local_data(self):
        os.makedirs(os.path.dirname(self.local_db_path), exist_ok=True)
        if os.path.exists(self.local_db_path):
            try:
                with open(self.local_db_path, "r", encoding="utf-8") as f:
                    saved = json.load(f)
                    for k in self._memory_data:
                        if k in saved:
                            self._memory_data[k] = saved[k]
            except Exception as ex:
                print(f"Error loading local store: {ex}")

    def _save_local_data(self):
        try:
            with open(self.local_db_path, "w", encoding="utf-8") as f:
                json.dump(self._memory_data, f, indent=2, default=str)
        except Exception as ex:
            print(f"Error saving local store: {ex}")

    # Generic Collection Methods
    async def find_one(self, collection: str, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self.use_mongodb:
            res = await self.mongo_db[collection].find_one(query)
            if res and "_id" in res:
                res["id"] = str(res["_id"])
            return res
        
        async with self._lock:
            items = self._memory_data.get(collection, [])
            for item in items:
                match = all(item.get(k) == v for k, v in query.items())
                if match:
                    return dict(item)
            return None

    async def find_many(self, collection: str, query: Dict[str, Any] = None, sort_by: str = None, reverse: bool = False) -> List[Dict[str, Any]]:
        if self.use_mongodb:
            cursor = self.mongo_db[collection].find(query or {})
            if sort_by:
                cursor = cursor.sort(sort_by, -1 if reverse else 1)
            results = await cursor.to_list(length=1000)
            for res in results:
                if "_id" in res:
                    res["id"] = str(res["_id"])
            return results
        
        async with self._lock:
            items = self._memory_data.get(collection, [])
            if not query:
                res = [dict(i) for i in items]
            else:
                res = [dict(i) for i in items if all(i.get(k) == v for k, v in query.items())]
            
            if sort_by:
                res = sorted(res, key=lambda x: str(x.get(sort_by, "")), reverse=reverse)
            return res

    async def insert_one(self, collection: str, document: Dict[str, Any]) -> Dict[str, Any]:
        if "id" not in document:
            import uuid
            document["id"] = str(uuid.uuid4())
        
        if self.use_mongodb:
            doc_copy = dict(document)
            if "id" in doc_copy:
                doc_copy["_id"] = doc_copy["id"]
            await self.mongo_db[collection].insert_one(doc_copy)
            return document

        async with self._lock:
            if collection not in self._memory_data:
                self._memory_data[collection] = []
            self._memory_data[collection].append(document)
            self._save_local_data()
            return document

    async def update_one(self, collection: str, query: Dict[str, Any], update_data: Dict[str, Any]) -> bool:
        if self.use_mongodb:
            res = await self.mongo_db[collection].update_one(query, {"$set": update_data})
            return res.modified_count > 0

        async with self._lock:
            items = self._memory_data.get(collection, [])
            for item in items:
                if all(item.get(k) == v for k, v in query.items()):
                    item.update(update_data)
                    self._save_local_data()
                    return True
            return False

    async def delete_one(self, collection: str, query: Dict[str, Any]) -> bool:
        if self.use_mongodb:
            res = await self.mongo_db[collection].delete_one(query)
            return res.deleted_count > 0

        async with self._lock:
            items = self._memory_data.get(collection, [])
            for i, item in enumerate(items):
                if all(item.get(k) == v for k, v in query.items()):
                    del items[i]
                    self._save_local_data()
                    return True
            return False

    async def delete_many(self, collection: str, query: Dict[str, Any]) -> int:
        if self.use_mongodb:
            res = await self.mongo_db[collection].delete_many(query)
            return res.deleted_count

        async with self._lock:
            items = self._memory_data.get(collection, [])
            before = len(items)
            self._memory_data[collection] = [
                item for item in items if not all(item.get(k) == v for k, v in query.items())
            ]
            self._save_local_data()
            return before - len(self._memory_data[collection])

    # User helper methods
    async def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        return await self.find_one("users", {"email": email.lower()})

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        return await self.find_one("users", {"id": user_id})

db = DatabaseManager()
