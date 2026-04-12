import httpx
from datetime import datetime

from core.config import Config
from core.db import Database


class AsyncScraper:
    def __init__(self):
        self.db = Database()

    async def scrape_sina(self):
        urls = [
            "https://feed.mix.sina.com.cn/api/roll/get?pageid=153&lid=2509&num=50",
            "https://feed.mix.sina.com.cn/api/roll/get?pageid=153&lid=510&num=50",
        ]
        all_news = []
        async with httpx.AsyncClient(headers={"User-Agent": "Mozilla/5.0"}, timeout=10) as client:
            for url in urls:
                try:
                    res = await client.get(url)
                    items = res.json().get("result", {}).get("data", [])
                    all_news.extend(items)
                except Exception as e:
                    print(f"抓取异常: {e}")

        return self._save(all_news)

    def _save(self, items):
        documents = []
        for item in items:
            try:
                url = item.get("url")
                title = item.get("title")
                ctime = item.get("ctime")
                if not url or not title or not ctime:
                    continue

                is_new = self.db.redis_client.sadd(Config.REDIS_DEDUP_KEY, url)
                if not is_new:
                    continue

                documents.append(
                    {
                        "title": title,
                        "url": url,
                        "publish_time": datetime.fromtimestamp(int(ctime)),
                        "source": item.get("media_name", "新浪新闻"),
                        "event_id": None,
                        "evolution_reason": None,
                        "created_at": datetime.utcnow(),
                    }
                )
            except Exception:
                continue

        if not documents:
            return 0

        try:
            result = self.db.news_articles.insert_many(documents, ordered=False)
            return len(result.inserted_ids)
        except Exception as e:
            print(f"MongoDB 写入异常: {e}")
            return 0
