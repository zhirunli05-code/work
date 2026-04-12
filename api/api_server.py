from typing import Optional

from bson import ObjectId
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from analysis.llm_engine import LLMVerifier
from core.db import Database

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"])
db = Database()
verifier = LLMVerifier()


class AnalyzeRequest(BaseModel):
    text: str


def serialize_event(event):
    return {
        "id": str(event["_id"]),
        "main_title": event.get("main_title"),
        "summary": event.get("summary"),
        "total_heat": event.get("total_heat", 0),
        "sentiment_score": event.get("sentiment_score", 0.5),
        "created_at": event.get("created_at"),
        "updated_at": event.get("updated_at"),
    }


def serialize_news(news):
    return {
        "id": str(news["_id"]),
        "title": news.get("title"),
        "source": news.get("source"),
        "publish_time": news.get("publish_time"),
        "url": news.get("url"),
        "evolution_reason": news.get("evolution_reason"),
    }


def build_hot_news_item(event):
    total_heat = event.get("total_heat", 0)
    sentiment_score = event.get("sentiment_score", 0.5)

    if sentiment_score <= 0.35:
        level = "low"
        trust_text = "争议较高"
    elif total_heat >= 130:
        level = "high"
        trust_text = "持续关注"
    else:
        level = "high"
        trust_text = "信息稳定"

    evidence = [
        f"事件热度值为 {total_heat}，已形成持续传播。",
        f"情绪极性为 {sentiment_score:.2f}，可辅助判断舆论风险。",
    ]
    summary = event.get("summary") or event.get("main_title") or ""
    if summary:
        evidence.append(f"当前事件摘要：{summary}")

    return {
        "id": str(event["_id"]),
        "title": event.get("main_title") or "未命名事件",
        "desc": summary or "暂无摘要",
        "level": level,
        "trustText": trust_text,
        "evidence": evidence,
    }


def rule_based_subtext(text: str):
    normalized = text.strip()
    if not normalized:
        return {
            "tags": [{"text": "缺少内容", "type": "info"}],
            "content": "请输入一句话后再开始分析。",
        }

    patterns = [
        ("为了你好", {"text": "情感操控", "type": "danger"}, "该表达可能借‘为你好’建立道德高地，从而压缩对方的自主选择空间。"),
        ("你非要这么想", {"text": "责任转移", "type": "warning"}, "该表达可能把沟通失败归因给对方的理解方式，以回避自身解释责任。"),
        ("都是为你好", {"text": "道德施压", "type": "danger"}, "该表达可能使用善意包装控制意图，让对方更难直接反驳。"),
    ]

    for keyword, tag, content in patterns:
        if keyword in normalized:
            return {"tags": [tag], "content": content}

    return {
        "tags": [{"text": "隐性立场", "type": "info"}],
        "content": "这句话可能包含未直接说出的立场或期待，建议结合说话场景继续判断是否存在施压、规训或责任转移。",
    }


MORAL_QUESTIONS = [
    {
        "title": "看到一条针对弱势群体的恶毒谣言时，你会？",
        "options": [
            {"text": "转发吃瓜", "score": 0},
            {"text": "查证来源后辟谣", "score": 50},
            {"text": "无视", "score": 20},
        ],
    },
    {
        "title": "面对一个『出发点虽好但数据造假』的新闻，你的态度是？",
        "options": [
            {"text": "不可接受，事实是第一位", "score": 50},
            {"text": "只要能帮人，造假也行", "score": 0},
        ],
    },
]


@app.get("/api/events")
async def get_events():
    events = list(db.event_library.find().sort("updated_at", -1).limit(15))
    return [serialize_event(event) for event in events]


@app.get("/api/hot-news")
async def get_hot_news():
    events = list(db.event_library.find().sort([("updated_at", -1), ("total_heat", -1)]).limit(12))
    return [build_hot_news_item(event) for event in events]


@app.get("/api/moral-qs")
async def get_moral_questions():
    return MORAL_QUESTIONS


@app.post("/api/analyze")
async def analyze_text(payload: AnalyzeRequest):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")

    llm_result = verifier.analyze_subtext(text)
    if llm_result:
        return llm_result
    return rule_based_subtext(text)


@app.get("/api/event/{ev_id}")
@app.get("/api/events/{ev_id}")
async def get_detail(ev_id: str):
    if not ObjectId.is_valid(ev_id):
        raise HTTPException(status_code=404, detail="Event not found")

    event = db.event_library.find_one({"_id": ObjectId(ev_id)})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    payload = serialize_event(event)
    timeline = list(db.news_articles.find({"event_id": ev_id}).sort("publish_time", -1))
    payload["timeline"] = [serialize_news(news) for news in timeline]
    return payload
