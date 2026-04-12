import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "opinion_system")

    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    REDIS_DEDUP_KEY = os.getenv("REDIS_DEDUP_KEY", "news:url_set")

    MODEL_NAME = os.getenv("MODEL_NAME", "paraphrase-multilingual-MiniLM-L12-v2")
    BERT_MODEL = MODEL_NAME
    HF_ENDPOINT = os.getenv("HF_ENDPOINT", "https://hf-mirror.com")
    HF_HUB_DISABLE_TELEMETRY = os.getenv("HF_HUB_DISABLE_TELEMETRY", "1") == "1"
    SENTENCE_TRANSFORMERS_LOCAL_FILES_ONLY = os.getenv("SENTENCE_TRANSFORMERS_LOCAL_FILES_ONLY", "0") == "1"

    LOOKBACK_DAYS = int(os.getenv("LOOKBACK_DAYS", "3"))
    RECALL_THRESHOLD = float(os.getenv("RECALL_THRESHOLD", "0.6"))
    VERIFY_THRESHOLD = float(os.getenv("VERIFY_THRESHOLD", "0.88"))

    OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL = os.getenv("OPENAI_MODEL", "")
    LLM_TIMEOUT = int(os.getenv("LLM_TIMEOUT", "30"))
    LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0"))
