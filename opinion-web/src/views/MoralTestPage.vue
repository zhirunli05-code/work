<template>
  <div class="page-padding">
    <h1>⚖️ 道德敏感度测试</h1>

    <div v-if="!finished" class="test-container">
      <div class="progress">题目 {{ currentIdx + 1 }} / {{ questions.length }}</div>
      <h2 class="q-title">{{ questions[currentIdx].title }}</h2>
      <div class="options">
        <button v-for="opt in questions[currentIdx].options" @click="next(opt.score)" class="opt-btn">
          {{ opt.text }}
        </button>
      </div>
    </div>

    <div v-else class="result-card">
      <div class="card-title">🧾 道德敏感度测评</div>
      <div class="card-type">你的人格：{{ moralType }}</div>
      <div class="card-rate">舆论免疫力：{{ immunityRate }}%</div>
      <div class="card-desc">{{ resultDesc }}</div>
      <div class="card-tip">本测试结果仅供娱乐与参考，不构成专业评价与诊断</div>
      <button @click="reset" class="reset-btn">重新测试</button>
    </div>
  </div>

</template>

<script setup>
import { ref, computed } from 'vue';
import questions from './moralTestQuestions.js';

const currentIdx = ref(0);
const totalScore = ref(0);
const finished = ref(false);

// 1. 道德人格类型
const moralType = computed(() => {
  const s = totalScore.value;
  if (s >= 600) return '真相守护者';
  if (s >= 450) return '温和理性派';
  if (s >= 250) return '中立观望者';
  if (s >= 100) return '情绪跟随者';
  return '利己务实型';
});

// 2. 舆论免疫力百分比
const immunityRate = computed(() => {
  return Math.round((totalScore.value / 750) * 100);
});

// 3. 卡片描述文案
const resultDesc = computed(() => {
  const type = moralType.value;
  if (type === '真相守护者') {
    return '你能清晰识别舆论陷阱，不易被带节奏，重视真相与公平。';
  }
  if (type === '温和理性派') {
    return '你有稳定的道德判断，能理性看待舆情，不易极端站队。';
  }
  if (type === '中立观望者') {
    return '你习惯中立观察，不易参与争吵，但对隐性道德风险不够敏感。';
  }
  if (type === '情绪跟随者') {
    return '你容易被情绪带动，轻信立场性言论，需要加强事实核查意识。';
  }
  return '你更关注自身利益，对公共议题与弱势群体关注度较低。';
});

const next = (s) => {
  totalScore.value += s;
  if (currentIdx.value < questions.length - 1) currentIdx.value++;
  else finished.value = true;
};

const reset = () => {
  currentIdx.value = 0;
  totalScore.value = 0;
  finished.value = false;
};
</script>

<style scoped>
/* 下面是卡片样式 */
.result-card {
  margin-top: 30px;
  padding: 30px;
  background: #fdfdfd;
  border-radius: 16px;
  box-shadow: 0 2px 15px rgba(0,0,0,0.08);
  text-align: center;
  line-height: 1.8;
}
.card-title {
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 10px;
  color: #222;
}
.card-type {
  font-size: 16px;
  color: #42b983;
  font-weight: 500;
}
.card-rate {
  font-size: 16px;
  color: #2d8cf0;
  margin: 8px 0;
}
.card-desc {
  margin: 14px 0;
  color: #555;
  font-size: 15px;
}
/* 小字提示样式 */
.card-tip {
  margin-top: 12px;
  font-size: 12px;
  color: #999;
  text-align: center;
}
.reset-btn {
  margin-top: 10px;
  padding: 10px 22px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.page-padding { padding: 20px; }
.test-container { margin: 30px 0; }
.progress { color: #666; margin-bottom: 10px; }
.q-title { font-size: 18px; margin-bottom: 20px; }
.options { display: flex; flex-direction: column; gap: 12px; }
.opt-btn { padding: 12px 16px; border: 1px solid #ddd; border-radius: 8px; background: #f9f9f9; cursor: pointer; }
.opt-btn:hover { background: #eee; }
</style>