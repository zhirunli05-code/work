@echo off
:: 1. 进入项目所在目录
cd /d C:\Users\Lzr06\Desktop\spiders

:: 2. 记录开始时间到日志文件
echo [%date% %time%] --- 任务启动 --- >> task_log.txt

:: 3. 运行爬虫 (采集 10,000 条数据并计算指纹)
echo [%date% %time%] 正在运行爬虫程序... >> task_log.txt
python scraper.py >> task_log.txt 2>&1

:: 4. 运行 Simhash 分析 (快速聚类并生成 Top 10 事件)
echo [%date% %time%] 正在进行 Simhash 聚类分析... >> task_log.txt
python analyze_simhash.py >> task_log.txt 2>&1

:: 5. (可选) 如果你想更精准，可以再运行向量分析
:: echo [%date% %time%] 正在进行向量深度分析... >> task_log.txt
:: python vector_analyze.py >> task_log.txt 2>&1

:: 6. 任务结束记录
echo [%date% %time%] --- 任务顺利完成 --- >> task_log.txt
echo --------------------------------------- >> task_log.txt

exit