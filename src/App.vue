<template>
  <div id="app">
    <el-container>
      <el-header>
        <h1>Vue3 + Three.js GLB模型展示器</h1>
      </el-header>
      <el-main>
        <GLBViewer />
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import GLBViewer from './components/GLBViewer.vue'
</script>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  height: 100vh;
  margin: 0;
  padding: 0;
}

body {
  margin: 0;
  padding: 0;
}

.el-header {
  background-color: #409eff;
  color: white;
  text-align: center;
  line-height: 60px;
}

.el-header h1 {
  margin: 0;
  font-size: 24px;
}

.el-main {
  padding: 0;
  height: calc(100vh - 60px);
}
</style>