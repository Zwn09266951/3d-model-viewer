const express = require('express')
const path = require('path')
const cors = require('cors')
const fs = require('fs')

const app = express()
const PORT = 3001

// 启用CORS以允许前端访问
app.use(cors())

// 静态文件服务
app.use('/models', express.static(path.join(__dirname, 'models')))

// API路由：获取可用模型列表
app.get('/api/models', (req, res) => {
  const modelsDir = path.join(__dirname, 'models')
  
  // 确保models目录存在
  if (!fs.existsSync(modelsDir)) {
    fs.mkdirSync(modelsDir, { recursive: true })
  }
  
  try {
    const files = fs.readdirSync(modelsDir)
    const glbFiles = files.filter(file => 
      file.toLowerCase().endsWith('.glb') || file.toLowerCase().endsWith('.gltf')
    )
    
    const models = glbFiles.map(file => ({
      name: file,
      url: `http://localhost:${PORT}/models/${file}`,
      size: fs.statSync(path.join(modelsDir, file)).size
    }))
    
    res.json({
      success: true,
      models: models,
      count: models.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '读取模型目录失败',
      message: error.message
    })
  }
})

// API路由：获取特定模型信息
app.get('/api/models/:filename', (req, res) => {
  const filename = req.params.filename
  const filePath = path.join(__dirname, 'models', filename)
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      success: false,
      error: '模型文件不存在'
    })
  }
  
  try {
    const stats = fs.statSync(filePath)
    res.json({
      success: true,
      model: {
        name: filename,
        url: `http://localhost:${PORT}/models/${filename}`,
        size: stats.size,
        modified: stats.mtime
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取模型信息失败',
      message: error.message
    })
  }
})

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'GLB模型服务器运行正常',
    timestamp: new Date().toISOString()
  })
})

// 启动服务器
app.listen(PORT, () => {
  console.log(`GLB模型服务器已启动: http://localhost:${PORT}`)
  console.log(`模型API: http://localhost:${PORT}/api/models`)
  console.log(`健康检查: http://localhost:${PORT}/api/health`)
  
  // 检查并创建models目录
  const modelsDir = path.join(__dirname, 'models')
  if (!fs.existsSync(modelsDir)) {
    fs.mkdirSync(modelsDir, { recursive: true })
    console.log('已创建models目录')
  }
  
  // 检查demo.glb是否存在，如果存在则复制到models目录
  const demoPath = path.join(__dirname, 'demo.glb')
  const targetPath = path.join(modelsDir, 'demo.glb')
  
  if (fs.existsSync(demoPath) && !fs.existsSync(targetPath)) {
    try {
      fs.copyFileSync(demoPath, targetPath)
      console.log('已将demo.glb复制到models目录')
    } catch (error) {
      console.log('复制demo.glb失败:', error.message)
    }
  }
})

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n正在关闭GLB模型服务器...')
  process.exit(0)
})

module.exports = app