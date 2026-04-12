<template>
  <div class="app-wrapper">
    <aside class="sidebar">
      <h2 class="sidebar-title">舆情事件库</h2>
      <div class="event-list">
        <div v-for="evt in eventGroups" :key="evt.id" 
          :class="['event-item', { active: currentGroupId === evt.id }]"
          @click="loadEvent(evt)">
          <div class="evt-name">{{ evt.event_group }}</div>
          <div class="evt-count">{{ evt.count }} 条关联报道</div>
        </div>
      </div>
    </aside>

    <main class="page-content">
      <header class="header" v-if="currentGroupTitle">
        <h1>{{ currentGroupTitle }} - 演化轨迹</h1>
      </header>
      <div id="radar-chart" ref="radarChartRef"></div>
      
      <!-- 详情与时间轴保持原样 -->
      <div v-if="evolutionData.length" class="detail-section">
        <div class="info-card">
          <div class="card-meta">
            <span class="timestamp">{{ currentPoint?.timestamp }}</span>
            <span class="source-tag">来源：{{ currentPoint?.source }}</span>
          </div>
          <h3 class="description">{{ currentPoint?.description }}</h3>
        </div>
        <input type="range" :min="0" :max="evolutionData.length - 1" v-model.number="currentIndex" class="custom-slider" />
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue';
import * as echarts from 'echarts';
import axios from 'axios';

const eventGroups = ref([]);
const currentGroupId = ref(null);
const currentGroupTitle = ref('');
const evolutionData = ref([]);
const currentIndex = ref(0);
const currentPoint = ref(null);
let myChart = null;

// 【接口1：获取左侧列表】
onMounted(async () => {
  try {
    const res = await axios.get('http://127.0.0.1:8000/api/events');
    eventGroups.value = res.data;
    if (res.data.length > 0) loadEvent(res.data[0]);
  } catch (err) { console.error("加载失败", err); }
});

// 【接口2：加载详情】
const loadEvent = async (evt) => {
  currentGroupId.value = evt.id;
  currentGroupTitle.value = evt.event_group;
  try {
    const res = await axios.get(`http://127.0.0.1:8000/api/event/${evt.id}`);
    evolutionData.value = res.data.evolution.map(item => ({
      timestamp: item.time, description: item.event, source: item.source || '未知媒体'
    }));
    currentIndex.value = 0;
    currentPoint.value = evolutionData.value[0];
    await nextTick();
    renderRadarChart(res.data.radar);
  } catch (err) { console.error(err); }
};

const renderRadarChart = (radarMetrics) => {
  const chartDom = document.getElementById('radar-chart');
  if (!chartDom) return;
  if (!myChart) myChart = echarts.init(chartDom, 'dark');
  myChart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: [
        { name: '传播广度', max: 100 }, { name: '热度指数', max: 100 },
        { name: '权威度', max: 100 }, { name: '持续时间', max: 100 }, { name: '情感偏向', max: 100 }
      ]
    },
    series: [{ type: 'radar', data: [{ value: [radarMetrics.spread, radarMetrics.heat, radarMetrics.authority, radarMetrics.duration, radarMetrics.sentiment], areaStyle: { color: 'rgba(0, 212, 255, 0.4)' } }] }]
  });
};

watch(currentIndex, (newIdx) => { if (evolutionData.value[newIdx]) currentPoint.value = evolutionData.value[newIdx]; });
</script>

<style scoped>
.app-wrapper { display: flex; height: 100%; }
.sidebar { width: 280px; background: rgba(255,255,255,0.02); border-right: 1px solid rgba(255,255,255,0.05); }
.page-content { flex: 1; padding: 40px; }
#radar-chart { height: 400px; width: 100%; }
.info-card { background: rgba(255,255,255,0.05); padding: 25px; border-radius: 12px; margin: 20px 0; border: 1px solid rgba(255,255,255,0.1); }
.custom-slider { width: 100%; accent-color: #00d4ff; }
.event-item { padding: 15px 20px; cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.05); }
.event-item.active { background: rgba(0, 212, 255, 0.1); border-left: 4px solid #00d4ff; }
</style>