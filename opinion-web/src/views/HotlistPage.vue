<template>
  <div class="page-padding">
    <header class="page-header">
      <h1>🔥 社会热点可信度清单</h1>
      <p>实时监测全网热点新闻，多维算法评估信息真实性</p>
    </header>

    <div class="news-grid">
      <div v-for="news in hotNews" :key="news.id" class="news-card">
        <div :class="['trust-tag', news.level]">{{ news.trustText }}</div>
        <h3>{{ news.title }}</h3>
        <p class="news-desc">{{ news.desc }}</p>
        <div class="card-action">
          <button @click="showRebuttal(news)" class="btn-outline">生成辟谣卡片</button>
        </div>
      </div>
    </div>

    <!-- 模拟生成卡片的弹窗 -->
    <div v-if="showingCard" class="modal-overlay" @click.self="showingCard = false">
      <div class="rebuttal-card" id="share-card">
        <div class="card-header">【舆鉴 · 辟谣卫士】</div>
        <h2 class="card-title">{{ currentNews.title }}</h2>
        <div class="status-box">结论：{{ currentNews.trustText }}</div>
        <div class="evidence">
          <h4>判定依据：</h4>
          <ul>
            <li v-for="e in currentNews.evidence" :key="e">{{ e }}</li>
          </ul>
        </div>
        <div class="card-footer">扫描二维码，帮家人识破真相</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
// import axios from 'axios';

const hotNews = ref([
  { id: 1, title: '芦山山体滑坡视频', desc: '网传“芦山滑坡人员被困”，实为AI生成。', level: 'low', trustText: '高度虚假', evidence: ['视频边缘融合生硬，符合AI生成特征','官方通报已辟谣','画面中地理标识与实地不符'] },
  { id: 2, title: '3·15晚会：问题鸡爪', desc: '双氧水漂白变质鸡爪，涉及多家非法作坊。', level: 'high', trustText: '官方核实', evidence: ['媒体实地暗访证据','相关企业已被查封','行政处罚文书公示'] }
]);

const showingCard = ref(false);
const currentNews = ref(null);

// 【后续接口：获取热点新闻列表】
// onMounted(async () => {
//   const res = await axios.get('http://127.0.0.1:8000/api/hot-news');
//   hotNews.value = res.data;
// });

const showRebuttal = (news) => {
  currentNews.value = news;
  showingCard.value = true;
};
</script>

<style scoped>
.page-padding { padding: 40px; }
.news-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 25px; margin-top: 30px; }
.news-card { background: #1e2533; border-radius: 12px; padding: 25px; border: 1px solid rgba(255,255,255,0.05); transition: 0.3s; }
.news-card:hover { transform: translateY(-5px); border-color: #00d4ff; }
.trust-tag { display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 12px; margin-bottom: 15px; }
.trust-tag.high { background: #27ae60; }
.trust-tag.low { background: #e74c3c; }
.btn-outline { background: transparent; border: 1px solid #00d4ff; color: #00d4ff; padding: 8px 15px; border-radius: 6px; cursor: pointer; }

/* 卡片弹窗样式 */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.rebuttal-card { width: 350px; background: white; color: #333; padding: 30px; border-radius: 15px; background: linear-gradient(135deg, #fff 0%, #f0faff 100%); border: 8px solid #00d4ff; }
.card-header { font-weight: bold; color: #00d4ff; border-bottom: 2px solid #00d4ff; padding-bottom: 10px; margin-bottom: 20px; }
.status-box { background: #e74c3c; color: white; padding: 10px; text-align: center; font-weight: bold; margin: 15px 0; border-radius: 4px; }
.evidence ul { padding-left: 20px; font-size: 14px; }
.card-footer { margin-top: 30px; text-align: center; font-size: 12px; color: #888; border-top: 1px dashed #ccc; padding-top: 15px; }
</style>