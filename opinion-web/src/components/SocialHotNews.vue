<template>
  <div class="social-hot-news-wrapper">
    <!-- 页面标题 -->
    <header class="page-header">
      <h1>社会热点新闻</h1>
      <div class="header-actions">
        <button class="refresh-btn" @click="refreshData">
          <span v-if="!loading">🔄 刷新数据</span>
          <span v-else>加载中...</span>
        </button>
      </div>
    </header>

    <!-- 统计卡片 -->
    <div class="stats-section">
      <div class="stat-card">
        <div class="stat-value">{{ totalNews }}</div>
        <div class="stat-label">今日新闻总数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ avgLikes }}</div>
        <div class="stat-label">平均点赞数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ avgComments }}</div>
        <div class="stat-label">平均评论数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ hotNewsCount }}</div>
        <div class="stat-label">高热度新闻</div>
      </div>
    </div>

    <!-- 筛选区域 -->
    <div class="filter-section">
      <div class="filter-group">
        <label>时间范围：</label>
        <select v-model="timeFilter" @change="applyFilters">
          <option value="today">今天</option>
          <option value="week">最近一周</option>
          <option value="month">最近一月</option>
        </select>
      </div>
      <div class="filter-group">
        <label>热度排序：</label>
        <select v-model="sortBy" @change="applyFilters">
          <option value="likes">按点赞数</option>
          <option value="comments">按评论数</option>
          <option value="time">按时间</option>
        </select>
      </div>
      <div class="filter-group">
        <label>搜索：</label>
        <input 
          type="text" 
          v-model="searchKeyword" 
          placeholder="搜索新闻标题..." 
          @input="applyFilters"
        />
      </div>
    </div>

    <!-- 新闻列表 -->
    <div class="news-list">
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <p>正在加载新闻数据...</p>
      </div>
      
      <div v-else-if="filteredNews.length === 0" class="empty-state">
        <p>暂无符合条件的新闻数据</p>
      </div>
      
      <div v-else>
        <div 
          v-for="news in filteredNews" 
          :key="news.id" 
          class="news-card"
          @click="showNewsDetail(news)"
        >
          <div class="news-header">
            <h3 class="news-title">{{ news.title }}</h3>
            <div class="news-meta">
              <span class="news-source">{{ news.source }}</span>
              <span class="news-time">{{ formatTime(news.publish_time) }}</span>
            </div>
          </div>
          
          <div class="news-content">
            <p class="news-summary">{{ news.content.substring(0, 150) }}...</p>
          </div>
          
          <div class="news-stats">
            <div class="stat-item">
              <span class="stat-icon">👍</span>
              <span class="stat-number">{{ news.likes }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-icon">💬</span>
              <span class="stat-number">{{ news.comments }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-icon">🔥</span>
              <span class="stat-number">{{ news.likes + news.comments }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 新闻详情弹窗 -->
    <div v-if="selectedNews" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>{{ selectedNews.title }}</h2>
          <button class="close-btn" @click="closeModal">×</button>
        </div>
        <div class="modal-body">
          <div class="detail-meta">
            <span class="detail-source">来源：{{ selectedNews.source }}</span>
            <span class="detail-time">时间：{{ formatTime(selectedNews.publish_time) }}</span>
          </div>
          <div class="detail-content">
            <p>{{ selectedNews.content }}</p>
          </div>
          <div class="detail-stats">
            <div class="detail-stat">
              <span class="stat-label">点赞数：</span>
              <span class="stat-value">{{ selectedNews.likes }}</span>
            </div>
            <div class="detail-stat">
              <span class="stat-label">评论数：</span>
              <span class="stat-value">{{ selectedNews.comments }}</span>
            </div>
            <div class="detail-stat">
              <span class="stat-label">总热度：</span>
              <span class="stat-value">{{ selectedNews.likes + selectedNews.comments }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';

// 状态变量
const newsList = ref([]);
const loading = ref(false);
const timeFilter = ref('today');
const sortBy = ref('likes');
const searchKeyword = ref('');
const selectedNews = ref(null);

// 计算属性
const filteredNews = computed(() => {
  let filtered = [...newsList.value];
  
  // 搜索过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    filtered = filtered.filter(news => 
      news.title.toLowerCase().includes(keyword) ||
      news.content.toLowerCase().includes(keyword)
    );
  }
  
  // 排序
  filtered.sort((a, b) => {
    switch (sortBy.value) {
      case 'likes':
        return b.likes - a.likes;
      case 'comments':
        return b.comments - a.comments;
      case 'time':
        return new Date(b.publish_time) - new Date(a.publish_time);
      default:
        return 0;
    }
  });
  
  return filtered;
});

const totalNews = computed(() => filteredNews.value.length);
const avgLikes = computed(() => {
  if (filteredNews.value.length === 0) return 0;
  const total = filteredNews.value.reduce((sum, news) => sum + news.likes, 0);
  return Math.round(total / filteredNews.value.length);
});
const avgComments = computed(() => {
  if (filteredNews.value.length === 0) return 0;
  const total = filteredNews.value.reduce((sum, news) => sum + news.comments, 0);
  return Math.round(total / filteredNews.value.length);
});
const hotNewsCount = computed(() => {
  return filteredNews.value.filter(news => news.likes + news.comments > 100).length;
});

// 方法
const formatTime = (timeStr) => {
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return date.toLocaleDateString();
};

const showNewsDetail = (news) => {
  selectedNews.value = news;
};

const closeModal = () => {
  selectedNews.value = null;
};

const applyFilters = () => {
  // 过滤逻辑已在计算属性中实现
};

const refreshData = async () => {
  await fetchNewsData();
};

// ==================== 接口位置 ====================
// 📍 这里是获取社会热点新闻数据的接口
// 接口地址：http://127.0.0.1:8000/api/social-hot-news
// 请求方法：GET
// 请求参数：
//   - time_range: 时间范围 (today/week/month)
// 返回数据格式：
//   [
//     {
//       "id": 1,
//       "title": "新闻标题",
//       "content": "新闻正文内容",
//       "url": "新闻链接",
//       "publish_time": "发布时间",
//       "likes": 点赞数,
//       "comments": 评论数,
//       "source": "新闻来源",
//       "channel_type": "频道类型"
//     }
//   ]
// ================================================

const fetchNewsData = async () => {
  loading.value = true;
  try {
    // 🔧 接口调用位置
    const response = await axios.get('http://127.0.0.1:8000/api/social-hot-news', {
      params: {
        time_range: timeFilter.value
      }
    });
    
    newsList.value = response.data;
    console.log('获取到新闻数据:', response.data.length, '条');
  } catch (error) {
    console.error('获取新闻数据失败:', error);
    // 模拟数据用于测试
    newsList.value = generateMockData();
  } finally {
    loading.value = false;
  }
};

// 模拟数据生成（用于测试）
const generateMockData = () => {
  return [
    {
      id: 1,
      title: "某地发生重大交通事故，多部门紧急救援",
      content: "今日上午，某地发生一起重大交通事故，造成多人受伤。事故发生后，当地公安、消防、医疗等部门迅速赶赴现场进行救援。目前伤者已被送往医院救治，事故原因正在进一步调查中。",
      url: "http://example.com/news/1",
      publish_time: new Date(Date.now() - 3600000).toISOString(),
      likes: 1250,
      comments: 320,
      source: "新华网",
      channel_type: "social"
    },
    {
      id: 2,
      title: "教育部发布最新政策，减轻学生课业负担",
      content: "教育部今日发布最新政策，进一步减轻学生课业负担。政策要求各地严格执行双减政策，规范校外培训行为，保障学生身心健康。家长和教师对此表示支持。",
      url: "http://example.com/news/2",
      publish_time: new Date(Date.now() - 7200000).toISOString(),
      likes: 890,
      comments: 156,
      source: "人民网",
      channel_type: "social"
    },
    {
      id: 3,
      title: "多地启动防汛应急响应，保障人民生命财产安全",
      content: "受持续强降雨影响，多地启动防汛应急响应。相关部门加强巡查排险，及时转移危险区域群众，全力保障人民生命财产安全。气象部门提醒市民注意防范。",
      url: "http://example.com/news/3",
      publish_time: new Date(Date.now() - 10800000).toISOString(),
      likes: 2100,
      comments: 580,
      source: "央视新闻",
      channel_type: "social"
    }
  ];
};

// 生命周期钩子
onMounted(() => {
  fetchNewsData();
});
</script>

<style scoped>
/* 页面容器 */
.social-hot-news-wrapper {
  padding: 20px;
  background: #0b0f1a;
  color: #e0e0e0;
  min-height: 100vh;
  font-family: 'PingFang SC', sans-serif;
}

/* 页面标题 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.page-header h1 {
  font-size: 28px;
  margin: 0;
  color: #00d4ff;
}

.header-actions button {
  background: rgba(0, 212, 255, 0.2);
  color: #00d4ff;
  border: 1px solid #00d4ff;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
}

.header-actions button:hover {
  background: rgba(0, 212, 255, 0.3);
}

/* 统计卡片 */
.stats-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #00d4ff;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #888;
}

/* 筛选区域 */
.filter-section {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-group label {
  font-size: 14px;
  color: #aaa;
}

.filter-group select,
.filter-group input {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #e0e0e0;
  padding: 8px 12px;
  border-radius: 6px;
  outline: none;
}

.filter-group input {
  min-width: 200px;
}

/* 新闻列表 */
.news-list {
  display: grid;
  gap: 20px;
}

.loading-state,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #666;
}

.loading-spinner {
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top: 3px solid #00d4ff;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 新闻卡片 */
.news-card {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.news-card:hover {
  background: rgba(255, 255, 255, 0.08);
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.news-header {
  margin-bottom: 15px;
}

.news-title {
  font-size: 18px;
  margin: 0 0 10px 0;
  color: #fff;
  line-height: 1.4;
}

.news-meta {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #888;
}

.news-content {
  margin-bottom: 15px;
}

.news-summary {
  color: #aaa;
  line-height: 1.6;
  margin: 0;
}

.news-stats {
  display: flex;
  gap: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-icon {
  font-size: 16px;
}

.stat-number {
  font-size: 14px;
  color: #00d4ff;
  font-weight: 500;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: #0b0f1a;
  border-radius: 12px;
  max-width: 800px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.modal-header h2 {
  margin: 0;
  font-size: 20px;
  color: #00d4ff;
}

.close-btn {
  background: none;
  border: none;
  color: #888;
  font-size: 32px;
  cursor: pointer;
  padding: 0;
  line-height: 1;
}

.close-btn:hover {
  color: #fff;
}

.modal-body {
  padding: 20px;
}

.detail-meta {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  font-size: 14px;
  color: #888;
}

.detail-content {
  margin-bottom: 20px;
  line-height: 1.8;
  color: #e0e0e0;
}

.detail-stats {
  display: flex;
  gap: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.detail-stat {
  display: flex;
  gap: 10px;
}

.detail-stat .stat-label {
  color: #888;
}

.detail-stat .stat-value {
  color: #00d4ff;
  font-weight: bold;
}
</style>