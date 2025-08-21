# Vue3 Three.js GLB Viewer - 部署包

这是一个完整的部署包，包含前端静态文件和后端API服务。

## 目录结构

```
deploy/
├── dist/           # 前端静态文件（已构建）
├── models/         # 3D模型文件目录
├── server.js       # 后端API服务器
├── package.json    # 生产环境依赖
└── README.md       # 部署说明
```

## 部署包说明

**注意**：此部署包不包含 `node_modules` 目录，需要在部署时安装依赖。

压缩包大小主要组成：
- `models/` 目录：~88MB（3D模型文件）
- `dist/` 目录：~19MB（前端构建文件）
- 其他配置文件：<1MB

## 部署步骤

### 1. 安装依赖
```bash
npm install --omit=dev
# 或者（推荐用于CI/CD）
npm ci --omit=dev
```

### 2. 启动后端服务
```bash
npm start
# 或者直接运行
node server.js
```

后端服务将在端口 3001 启动，提供：
- 模型文件静态服务：`http://localhost:3001/models/`
- 模型列表API：`http://localhost:3001/api/models`
- 健康检查：`http://localhost:3001/api/health`

### 3. 部署前端静态文件

将 `dist/` 目录中的文件部署到Web服务器（如Nginx、Apache等）。

#### Nginx 配置示例：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /path/to/deploy/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # 代理后端API
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # 代理模型文件
    location /models/ {
        proxy_pass http://localhost:3001;
    }
}
```

## 环境要求

- Node.js >= 14.0.0
- npm >= 6.0.0

## 注意事项

1. 确保 `models/` 目录包含所需的GLB/GLTF模型文件
2. 如需修改端口，请编辑 `server.js` 中的 `PORT` 变量
3. 生产环境建议使用PM2等进程管理工具启动后端服务
4. 确保防火墙开放相应端口

## PM2 部署（推荐）

```bash
# 全局安装PM2
npm install -g pm2

# 启动服务
pm2 start server.js --name "glb-viewer-api"

# 查看状态
pm2 status

# 设置开机自启
pm2 startup
pm2 save
```

## 故障排除

- 如果模型加载失败，检查 `models/` 目录是否存在且包含文件
- 如果API调用失败，确认后端服务是否正常启动
- 检查浏览器控制台是否有CORS错误