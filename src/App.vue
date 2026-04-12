<template>
  <div class="main-container">
    <!-- 全局左侧导航轨 -->
    <nav class="nav-rail">
      <div class="logo">舆鉴</div>
      <div 
        v-for="tab in tabs" 
        :key="tab.id" 
        :class="['nav-item', { active: currentTab === tab.id }]"
        @click="currentTab = tab.id"
      >
        <span class="nav-icon">{{ tab.icon }}</span>
        <span class="nav-label">{{ tab.name }}</span>
      </div>
    </nav>

    <!-- 主内容区：根据状态切换组件 -->
    <main class="content-area">
      <Transition name="fade" mode="out-in">
        <component :is="currentView" />
      </Transition>
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import EvolutionPage from './views/EvolutionPage.vue';
import HotlistPage from './views/HotlistPage.vue';
import SubtextPage from './views/SubtextPage.vue';
import MoralTestPage from './views/MoralTestPage.vue';

const currentTab = ref('evolution');
const tabs = [
  { id: 'evolution', name: '舆情演化', icon: '📈' },
  { id: 'hotlist', name: '热点清单', icon: '🔥' },
  { id: 'subtext', name: '潜台词', icon: '🕵️' },
  { id: 'moral', name: '道德测试', icon: '⚖️' }
];

// 动态组件映射
const currentView = computed(() => {
  switch (currentTab.value) {
    case 'evolution': return EvolutionPage;
    case 'hotlist': return HotlistPage;
    case 'subtext': return SubtextPage;
    case 'moral': return MoralTestPage;
    default: return EvolutionPage;
  }
});
</script>

<style>
/* 全局基础样式 */
:root { --primary: #00d4ff; --bg: #0b0f1a; --sidebar: #151b2b; }
body { margin: 0; font-family: 'PingFang SC', sans-serif; background: var(--bg); color: #e0e0e0; }

.main-container { display: flex; height: 100vh; overflow: hidden; }

/* 导航轨样式 */
.nav-rail { width: 80px; background: var(--sidebar); display: flex; flex-direction: column; align-items: center; padding: 20px 0; border-right: 1px solid rgba(255,255,255,0.1); z-index: 100; }
.logo { font-weight: bold; color: var(--primary); margin-bottom: 40px; font-size: 18px; }
.nav-item { width: 100%; padding: 15px 0; text-align: center; cursor: pointer; transition: 0.3s; opacity: 0.6; }
.nav-item.active { opacity: 1; background: rgba(0,212,255,0.1); border-right: 3px solid var(--primary); }
.nav-icon { display: block; font-size: 24px; margin-bottom: 5px; }
.nav-label { font-size: 11px; }

.content-area { flex: 1; position: relative; overflow-y: auto; }

/* 切换动画 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s, transform 0.3s; }
.fade-enter-from { opacity: 0; transform: translateY(10px); }
.fade-leave-to { opacity: 0; transform: translateY(-10px); }
</style>