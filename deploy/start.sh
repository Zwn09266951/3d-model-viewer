#!/bin/bash

# GLB Viewer 部署启动脚本

echo "=== GLB Viewer 部署启动 ==="
echo "注意: 此部署包不包含node_modules，将自动安装依赖"
echo ""

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "错误: 未找到Node.js，请先安装Node.js"
    exit 1
fi

# 检查npm是否安装
if ! command -v npm &> /dev/null; then
    echo "错误: 未找到npm，请先安装npm"
    exit 1
fi

echo "Node.js版本: $(node --version)"
echo "npm版本: $(npm --version)"

# 检查package.json是否存在
if [ ! -f "package.json" ]; then
    echo "错误: 未找到package.json文件"
    exit 1
fi

# 安装依赖
echo "正在安装依赖..."
npm install --omit=dev

if [ $? -ne 0 ]; then
    echo "错误: 依赖安装失败"
    exit 1
fi

# 检查models目录
if [ ! -d "models" ]; then
    echo "警告: models目录不存在，将创建空目录"
    mkdir -p models
fi

# 检查dist目录
if [ ! -d "dist" ]; then
    echo "错误: dist目录不存在，请确保前端文件已构建"
    exit 1
fi

echo "=== 启动服务器 ==="
echo "后端API服务: http://localhost:3001"
echo "按 Ctrl+C 停止服务"
echo ""

# 启动服务器
node server.js