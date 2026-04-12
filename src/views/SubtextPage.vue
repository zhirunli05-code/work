<template>
  <div class="page-padding">
    <h1>🕵️ 潜台词实验室</h1>
    <div class="lab-layout">
      <div class="input-panel">
        <p>输入你听到的话，揭开背后的隐性动机：</p>
        <textarea v-model="userInput" placeholder="例如：我这都是为了你好..."></textarea>
        <button class="btn-primary" @click="getAnalysis">开始深度语义分析</button>
        
        <div class="quick-try">
          <span>试试这些：</span>
          <button v-for="p in presets" @click="userInput = p" class="btn-tag">{{p}}</button>
        </div>
      </div>

      <div class="result-panel" v-if="result">
        <h3>分析报告</h3>
        <div class="tag-row">
          <span v-for="tag in result.tags" :class="['tag', tag.type]">{{tag.text}}</span>
        </div>
        <p class="content">{{result.content}}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
// import axios from 'axios';

const userInput = ref('');
const presets = ["我只是怕你受伤", "你非要这么想我也没办法"];
const result = ref(null);

// 【后续接口：AI分析潜台词】
const getAnalysis = async () => {
  // const res = await axios.post('http://127.0.0.1:8000/api/analyze', { text: userInput.value });
  // result.value = res.data;
  
  // 模拟数据
  result.value = {
    tags: [{text: '情感操控', type: 'danger'}, {text: '责任转移', type: 'warning'}],
    content: "分析显示：该表述使用了『自我牺牲』的道德高地来掩盖对他人知情权的剥夺。对方试图通过建立受害者形象来避免正面冲突。"
  };
};
</script>

<style scoped>
.page-padding { padding: 40px; }
.lab-layout { display: flex; gap: 40px; margin-top: 30px; }
.input-panel { flex: 1; }
.result-panel { flex: 1; background: #1a202e; padding: 30px; border-radius: 12px; border-left: 5px solid #00d4ff; }
textarea { width: 100%; height: 150px; background: #000; border: 1px solid #333; color: #fff; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
.btn-primary { background: #00d4ff; border: none; padding: 12px 30px; border-radius: 6px; font-weight: bold; cursor: pointer; }
.btn-tag { background: #2c3e50; border: none; color: #ccc; padding: 5px 12px; border-radius: 15px; margin: 5px; cursor: pointer; font-size: 13px; }
.tag { padding: 4px 10px; border-radius: 4px; margin-right: 10px; font-size: 12px; }
.tag.danger { background: rgba(231, 76, 60, 0.2); color: #e74c3c; border: 1px solid #e74c3c; }
.tag.warning { background: rgba(243, 156, 18, 0.2); color: #f39c12; border: 1px solid #f39c12; }
</style>