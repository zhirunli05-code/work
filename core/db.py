from pymongo import ASCENDING, DESCENDING, MongoClient
from redis import Redis

from core.config import Config


class Database:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialize()
        return cls._instance

    def _initialize(self):
        self.mongo_client = MongoClient(Config.MONGO_URI)
        self.db = self.mongo_client[Config.MONGO_DB_NAME]
        self.news_articles = self.db["news_articles"]
        self.event_library = self.db["event_library"]
        self.redis_client = Redis.from_url(Config.REDIS_URL, decode_responses=True)
        self._ensure_indexes()

    def _ensure_indexes(self):
        self.news_articles.create_index([("url", ASCENDING)], unique=True)
        self.news_articles.create_index([("event_id", ASCENDING)])
        self.news_articles.create_index([("publish_time", DESCENDING)])
        self.event_library.create_index([("updated_at", DESCENDING)])

    def ping(self):
        self.mongo_client.admin.command("ping")
        self.redis_client.ping()
