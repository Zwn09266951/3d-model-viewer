# 3D模型查看器

一个基于Three.js和Vue.js的3D模型查看器，支持加载本地和服务器上的GLB/GLTF模型。

## 功能特点

- 支持加载本地GLB/GLTF模型文件
- 支持从服务器加载模型
- 模型控制功能：重置视图、线框模式、自动旋转
- 环境光照调节
- 模型信息显示
- 节点层次结构查看

## 技术栈

- 前端：Vue.js + Element Plus + Three.js
- 后端：Express.js

## 安装与运行

### 安装依赖

```bash
npm install
```

### 启动后端服务器

```bash
node server.js
```

服务器将在 http://localhost:3001 上运行，提供以下API：
- `GET /api/models` - 获取可用模型列表
- `GET /api/health` - 健康检查
- `GET /models/:filename` - 获取模型文件

### 启动前端开发服务器

```bash
npm run dev
```

前端应用将在 http://localhost:3002 上运行。

## 使用方法

1. 启动后端服务器和前端开发服务器
2. 打开浏览器访问 http://localhost:3002
3. 选择「加载本地模型」上传GLB/GLTF文件，或从「服务器加载」下拉菜单选择服务器上的模型
4. 使用鼠标控制模型视图：
   - 左键拖动：旋转模型
   - 右键拖动：平移模型
   - 滚轮：缩放模型

## 项目结构

- `server.js` - Express后端服务器
- `models/` - 服务器模型存储目录
- `src/components/GLBViewer.vue` - 主要的3D查看器组件
- `public/` - 静态资源文件