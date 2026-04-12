import faiss
from datetime import datetime, timedelta
import os

from bson import ObjectId
from pymongo import UpdateOne
from sentence_transformers import SentenceTransformer
from snownlp import SnowNLP

from core.config import Config
from core.db import Database
from .llm_engine import LLMVerifier


class OpinionAnalyzer:
    def __init__(self):
        print("🧠 正在加载深度学习向量模型与 LLM 校验引擎...")
        os.environ.setdefault("HF_ENDPOINT", Config.HF_ENDPOINT)
        if Config.HF_HUB_DISABLE_TELEMETRY:
            os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
        self.model = SentenceTransformer(
            Config.BERT_MODEL,
            local_files_only=Config.SENTENCE_TRANSFORMERS_LOCAL_FILES_ONLY,
        )
        self.verifier = LLMVerifier()
        self.db = Database()

    def _build_event_index(self, existing_events):
        if not existing_events:
            return None

        event_titles = [event["main_title"] for event in existing_events]
        event_vecs = self.model.encode(event_titles).astype("float32")
        faiss.normalize_L2(event_vecs)
        index = faiss.IndexFlatIP(event_vecs.shape[1])
        index.add(event_vecs)
        return index

    def _recall_candidates(self, news_vec, existing_events, index, top_k):
        if not existing_events or index is None:
            return []

        distances, indices = index.search(news_vec.reshape(1, -1), k=top_k)
        candidates = []
        for score, idx in zip(distances[0], indices[0]):
            if idx < 0 or score < Config.RECALL_THRESHOLD:
                continue
            candidate = dict(existing_events[idx])
            candidate["similarity"] = float(score)
            candidates.append(candidate)
        return candidates

    def _serialize_event(self, event):
        return {
            "id": str(event["_id"]),
            "main_title": event["main_title"],
            "summary": event.get("summary") or event["main_title"],
            "total_heat": event.get("total_heat", 0),
            "updated_at": event.get("updated_at"),
        }

    def _decide_event(self, news, news_vec, existing_events, index):
        top_k = min(5, len(existing_events)) if existing_events else 0
        candidates = self._recall_candidates(news_vec, existing_events, index, top_k)

        for candidate in candidates:
            similarity = candidate["similarity"]
            event_summary = candidate.get("summary") or candidate["main_title"]

            if similarity >= Config.VERIFY_THRESHOLD:
                return {
                    "event_id": candidate["id"],
                    "reason": f"高相似度直连({similarity:.3f})",
                    "summary": event_summary,
                    "is_new": False,
                }

            verified, reason = self.verifier.verify_same_event(
                new_title=news["title"],
                event_title=candidate["main_title"],
                event_summary=event_summary,
            )
            if not verified:
                continue

            updated_summary = self.verifier.update_summary(
                new_title=news["title"],
                event_title=candidate["main_title"],
                old_summary=event_summary,
            )
            return {
                "event_id": candidate["id"],
                "reason": reason,
                "summary": updated_summary,
                "is_new": False,
            }

        return {
            "event_id": None,
            "reason": "事件首次爆发",
            "summary": news["title"],
            "is_new": True,
        }

    def _create_event(self, title):
        now = datetime.utcnow()
        event_doc = {
            "main_title": title,
            "summary": title,
            "total_heat": 100,
            "sentiment_score": SnowNLP(title).sentiments,
            "created_at": now,
            "updated_at": now,
        }
        result = self.db.event_library.insert_one(event_doc)
        event_doc["_id"] = result.inserted_id
        return self._serialize_event(event_doc)

    def run_analysis(self):
        lookback_time = datetime.utcnow() - timedelta(days=Config.LOOKBACK_DAYS)
        existing_events = [
            self._serialize_event(event)
            for event in self.db.event_library.find({"updated_at": {"$gte": lookback_time}})
        ]
        new_news = list(self.db.news_articles.find({"event_id": None}).sort("publish_time", 1).limit(500))

        if not new_news:
            return 0, "No new data"

        new_titles = [news["title"] for news in new_news]
        new_vecs = self.model.encode(new_titles).astype("float32")
        faiss.normalize_L2(new_vecs)

        index = self._build_event_index(existing_events)
        news_updates = []
        event_updates = []
        count_linked = 0
        count_new = 0

        for i, news in enumerate(new_news):
            decision = self._decide_event(news, new_vecs[i], existing_events, index)

            if decision["is_new"]:
                new_event = self._create_event(news["title"])
                existing_events.append(new_event)
                index = self._build_event_index(existing_events)
                news_updates.append(
                    UpdateOne(
                        {"_id": news["_id"]},
                        {
                            "$set": {
                                "event_id": new_event["id"],
                                "evolution_reason": decision["reason"],
                            }
                        },
                    )
                )
                count_new += 1
                continue

            news_updates.append(
                UpdateOne(
                    {"_id": news["_id"]},
                    {
                        "$set": {
                            "event_id": decision["event_id"],
                            "evolution_reason": decision["reason"],
                        }
                    },
                )
            )
            event_updates.append(
                UpdateOne(
                    {"_id": ObjectId(decision["event_id"])},
                    {
                        "$set": {
                            "summary": decision["summary"],
                            "updated_at": datetime.utcnow(),
                        },
                        "$inc": {"total_heat": 15},
                    },
                )
            )
            for event in existing_events:
                if event["id"] == decision["event_id"]:
                    event["summary"] = decision["summary"]
                    event["total_heat"] = event.get("total_heat", 0) + 15
                    event["updated_at"] = datetime.utcnow()
                    break
            count_linked += 1

        if news_updates:
            self.db.news_articles.bulk_write(news_updates, ordered=False)
        if event_updates:
            self.db.event_library.bulk_write(event_updates, ordered=False)

        return len(new_news), f"Linked: {count_linked}, New: {count_new}"
