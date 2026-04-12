import os
# 强制使用国内镜像源
os.environ["HF_ENDPOINT"] = "https://hf-mirror.com"

# 然后再写原来的 import
import asyncio
from sentence_transformers import SentenceTransformer

import asyncio

import uvicorn
from apscheduler.schedulers.background import BackgroundScheduler

from analysis.advanced_analyzer import OpinionAnalyzer
from api.api_server import app
from core.db import Database
from scrapers.async_scraper import AsyncScraper


db = Database()
scraper = AsyncScraper()
analyzer = OpinionAnalyzer()


def job_pipeline():
    print("--- 🚀 开启周期性任务流水线 ---")
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        new_count = loop.run_until_complete(scraper.scrape_sina())
        print(f"✅ 抓取完成，新增 {new_count} 条原始报道")

        total_processed, msg = analyzer.run_analysis()
        print(f"🧠 分析完成: 处理 {total_processed} 条新闻 | {msg}")
    except Exception as e:
        print(f"❌ 流水线执行失败: {e}")
    finally:
        try:
            loop.close()
        except Exception:
            pass


if __name__ == "__main__":
    db.ping()

    scheduler = BackgroundScheduler()
    scheduler.add_job(job_pipeline, "interval", minutes=20)
    scheduler.start()

    job_pipeline()

    print("🌐 API 服务启动于 http://127.0.0.1:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)
