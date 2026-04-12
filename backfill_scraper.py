import asyncio
import httpx
import pymysql
import time
from datetime import datetime, timedelta
# 尝试导入你的配置，如果路径不对请手动修改下面的 DB_CONFIG
try:
    from core.config import Config
    DB_HOST = Config.DB_HOST
    DB_USER = Config.DB_USER
    DB_PASS = Config.DB_PASS
    DB_NAME = Config.DB_NAME
except:
    DB_HOST = "localhost"
    DB_USER = "root"
    DB_PASS = "20060314Lzr." # 确认你的密码
    DB_NAME = "opinion_system"

class BackfillScraper:
    def __init__(self):
        self.cutoff_time = datetime.now() - timedelta(days=3)
        print(f"🕒 追溯目标：抓取 {self.cutoff_time.strftime('%Y-%m-%d %H:%M:%S')} 之后的所有新闻")

    def init_db(self):
        conn = pymysql.connect(host=DB_HOST, user=DB_USER, password=DB_PASS)
        with conn.cursor() as cur:
            cur.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME} CHARACTER SET utf8mb4")
            cur.execute(f"USE {DB_NAME}")
            cur.execute("""
                CREATE TABLE IF NOT EXISTS news_articles (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(500), url VARCHAR(500) UNIQUE,
                    publish_time DATETIME, source VARCHAR(100), 
                    event_id INT DEFAULT 0, INDEX(event_id), INDEX(publish_time)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            """)
        conn.commit()
        conn.close()

    async def fetch_page(self, client, lid, page):
        url = f"https://feed.mix.sina.com.cn/api/roll/get?pageid=153&lid={lid}&num=50&page={page}"
        try:
            res = await client.get(url, timeout=10)
            data = res.json()
            return data.get('result', {}).get('data', [])
        except Exception as e:
            print(f"❌ 抓取第 {page} 页失败: {e}")
            return []

    async def run(self):
        self.init_db()
        # 2509: 社会热点, 510: 国内新闻
        lids = ["2509", "510"]
        total_saved = 0

        async with httpx.AsyncClient(headers={"User-Agent":"Mozilla/5.0"}) as client:
            for lid in lids:
                print(f"📂 正在抓取频道 LID: {lid} ...")
                for page in range(1, 51): # 深入抓取 50 页
                    items = await self.fetch_page(client, lid, page)
                    if not items:
                        break
                    
                    page_saved = 0
                    stop_channel = False
                    
                    conn = pymysql.connect(host=DB_HOST, user=Config.DB_USER, password=DB_PASS, db=DB_NAME, autocommit=True)
                    with conn.cursor() as cur:
                        for item in items:
                            try:
                                # 解析时间
                                ts = int(item.get('ctime') or item.get('intime'))
                                p_time = datetime.fromtimestamp(ts)
                                
                                # 时间检查：如果新闻早于 3 天前，停止该频道抓取
                                if p_time < self.cutoff_time:
                                    stop_channel = True
                                    continue

                                cur.execute("""
                                    INSERT IGNORE INTO news_articles (title, url, publish_time, source)
                                    VALUES (%s, %s, %s, %s)
                                """, (item['title'], item['url'], p_time, item.get('media_name', '新浪新闻')))
                                if cur.rowcount > 0:
                                    page_saved += 1
                            except:
                                continue
                    conn.close()
                    
                    total_saved += page_saved
                    if page % 5 == 0:
                        print(f"  [第 {page} 页] 新存入 {page_saved} 条记录...")
                    
                    if stop_channel:
                        print(f"  🏁 已到达 3 天前的时间节点，停止抓取频道 {lid}")
                        break
                    
                    # 适当延迟，防止被封
                    await asyncio.sleep(0.5)

        print(f"✨ 追溯任务完成！累计补全 {total_saved} 条 3 日内的新闻数据。")

if __name__ == "__main__":
    scraper = BackfillScraper()
    asyncio.run(scraper.run())