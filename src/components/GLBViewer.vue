<template>
  <div class="glb-viewer">
    <!-- 控制面板 -->
    <div class="control-panel">
      <el-card class="control-card">
        <template #header>
          <div class="card-header">
            <span>模型控制</span>
          </div>
        </template>
        
        <div class="control-group">
          <el-button type="primary" @click="loadModel" :loading="loading">
            <el-icon><Upload /></el-icon>
            加载本地模型
          </el-button>
        </div>
        
        <div class="control-group">
          <el-divider content-position="left">服务器加载</el-divider>
          <div class="server-load-section">
            <el-select 
              v-model="selectedServerModel" 
              placeholder="选择服务器模型"
              :loading="loadingServerModels"
              @focus="fetchServerModels"
              style="width: 100%; margin-bottom: 10px;"
            >
              <el-option
                v-for="model in serverModels"
                :key="model.name"
                :label="model.name"
                :value="model.url"
              >
                <span style="float: left">{{ model.name }}</span>
                <span style="float: right; color: #8492a6; font-size: 13px">
                  {{ formatFileSize(model.size) }}
                </span>
              </el-option>
            </el-select>
            <el-button 
              type="success" 
              @click="loadModelFromServer" 
              :loading="loading"
              :disabled="!selectedServerModel"
              style="width: 100%;"
            >
              <el-icon><Download /></el-icon>
              从服务器加载
            </el-button>
          </div>
        </div>
        
        <div class="control-group" v-if="modelLoaded">
          <el-divider content-position="left">视图控制</el-divider>
          <el-button-group>
            <el-button @click="resetCamera">
              <el-icon><Refresh /></el-icon>
              重置视角
            </el-button>
            <el-button @click="toggleWireframe">
              <el-icon><Grid /></el-icon>
              {{ wireframe ? '实体' : '线框' }}
            </el-button>
            <el-button @click="toggleAutoRotate">
              <el-icon><VideoPlay /></el-icon>
              {{ autoRotate ? '停止' : '自动' }}旋转
            </el-button>

          </el-button-group>
        </div>
        
        <div class="control-group" v-if="modelLoaded">
          <el-divider content-position="left">环境设置</el-divider>
          <div class="slider-group">
            <label>环境光强度:</label>
            <el-slider v-model="ambientIntensity" :min="0" :max="2" :step="0.1" @change="updateLighting" />
          </div>
          <div class="slider-group">
            <label>方向光强度:</label>
            <el-slider v-model="directionalIntensity" :min="0" :max="3" :step="0.1" @change="updateLighting" />
          </div>
        </div>
        
        <div class="control-group" v-if="modelLoaded">
          <el-divider content-position="left">视角限制</el-divider>
          <div class="slider-group">
            <label>最小距离:</label>
            <el-slider v-model="minDistance" :min="0.1" :max="10" :step="0.1" @change="updateCameraLimits" />
          </div>
          <div class="slider-group">
            <label>最大距离:</label>
            <el-slider v-model="maxDistance" :min="5" :max="50" :step="1" @change="updateCameraLimits" />
          </div>
          <div class="slider-group">
            <label>垂直角度限制:</label>
            <el-slider v-model="maxPolarAngle" :min="30" :max="180" :step="5" :format-tooltip="formatAngle" @change="updateCameraLimits" />
          </div>
          <div class="slider-group">
            <label>水平角度范围:</label>
            <el-slider v-model="azimuthRange" :min="90" :max="360" :step="15" :format-tooltip="formatAngle" @change="updateCameraLimits" />
          </div>
          <el-button @click="resetCameraLimits" size="small" type="info">
            <el-icon><Refresh /></el-icon>
            重置限制
          </el-button>
        </div>
        
        <div class="control-group" v-if="modelLoaded">
          <el-divider content-position="left">标记点管理</el-divider>
          <el-button @click="fetchMarkerImage" type="primary" :loading="loading">
            <el-icon><Picture /></el-icon>
            获取标记图片
          </el-button>
          <div v-if="markerImage" class="marker-preview">
            <img :src="markerImage" alt="标记图片" class="marker-img" />
            <p class="marker-uuid">UUID: {{ markerUuid }}</p>
          </div>
          <el-button @click="addMarkerToRoof" :disabled="!markerImage" type="success">
            <el-icon><Aim /></el-icon>
            添加到屋顶
          </el-button>
          <el-button @click="clearAllMarkers" :disabled="markers.length === 0" type="danger">
            <el-icon><Delete /></el-icon>
            清除标记
          </el-button>
          <el-switch v-model="showMarkers" active-text="显示标记" inactive-text="隐藏标记" @change="toggleMarkers" />
        </div>
        
        <div class="control-group" v-if="modelLoaded">
          <el-divider content-position="left">标记点样式</el-divider>
          <div class="slider-group">
            <label>大小:</label>
            <el-slider v-model="markerSize" :min="0.01" :max="3.0" :step="0.01" @change="updateMarkerStyles" />
          </div>
          <div class="slider-group">
            <label>样式:</label>
            <el-select v-model="markerStyle" @change="updateMarkerStyles" size="small" style="width: 100%;">
              <el-option label="标记点" value="pin" />
              <el-option label="圆形" value="circle" />
              <el-option label="方形" value="square" />
            </el-select>
          </div>
          <div class="slider-group">
            <label>颜色:</label>
            <el-color-picker v-model="markerColor" @change="updateMarkerStyles" size="small" />
          </div>
        </div>
        
        <div class="control-group" v-if="modelLoaded">
          <el-divider content-position="left">位置调整</el-divider>
          <div class="slider-group">
            <label>X偏移:</label>
            <el-slider v-model="markerOffsetX" :min="-5" :max="5" :step="0.1" @change="updateMarkerPositions" />
          </div>
          <div class="slider-group">
            <label>Y偏移:</label>
            <el-slider v-model="markerOffsetY" :min="-2" :max="5" :step="0.1" @change="updateMarkerPositions" />
          </div>
          <div class="slider-group">
            <label>Z偏移:</label>
            <el-slider v-model="markerOffsetZ" :min="-5" :max="5" :step="0.1" @change="updateMarkerPositions" />
          </div>
          <el-button @click="resetMarkerTransform" size="small" type="info">
            <el-icon><Refresh /></el-icon>
            重置位置
          </el-button>
        </div>
        
        <div class="control-group" v-if="modelLoaded && markers.length > 0">
          <el-divider content-position="left">标记点列表</el-divider>
          <div class="marker-list">
            <div v-for="(marker, index) in markers" :key="marker.id" 
                 :class="['marker-item', selectedMarker && selectedMarker.id === marker.id ? 'selected' : '']"
                 @click="selectMarker(marker)">
              <div class="marker-info">
                <img :src="marker.imageUrl" alt="标记" class="marker-thumbnail" />
                <div class="marker-details">
                  <div class="marker-name">标记点 {{ index + 1 }}</div>
                  <div class="marker-uuid">{{ marker.id.substring(0, 8) }}...</div>
                  <div class="marker-position">
                    X: {{ marker.sprite.position.x }}, 
                    Y: {{ marker.sprite.position.y }}, 
                    Z: {{ marker.sprite.position.z }}
                  </div>
                </div>
              </div>
              <div class="marker-actions">
                <el-button size="small" type="primary" @click.stop="focusOnMarker(marker)">
                  <el-icon><Aim /></el-icon>
                </el-button>
                <el-button size="small" type="danger" @click.stop="removeMarker(marker)">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>
            </div>
          </div>
        </div>
        
        <div class="control-group" v-if="modelLoaded && selectedMarker">
          <el-divider content-position="left">选中标记点控制</el-divider>
          <div class="marker-control-tabs">
            <el-tabs v-model="controlMode" type="card">
              <el-tab-pane label="3D控制" name="3d">
                <div class="coordinate-controls">
                  <div class="axis-control">
                    <label>X轴位置:</label>
                    <el-slider v-model="selectedMarkerPosition.x" :min="-10" :max="10" :step="0.01" 
                               @change="updateSelectedMarkerPosition" />
                    <el-input-number v-model="selectedMarkerPosition.x" :precision="2" :step="0.01" 
                                     size="small" @change="updateSelectedMarkerPosition" />
                  </div>
                  <div class="axis-control">
                    <label>Y轴位置:</label>
                    <el-slider v-model="selectedMarkerPosition.y" :min="-5" :max="15" :step="0.01" 
                               @change="updateSelectedMarkerPosition" />
                    <el-input-number v-model="selectedMarkerPosition.y" :precision="2" :step="0.01" 
                                     size="small" @change="updateSelectedMarkerPosition" />
                  </div>
                  <div class="axis-control">
                    <label>Z轴位置:</label>
                    <el-slider v-model="selectedMarkerPosition.z" :min="-10" :max="10" :step="0.01" 
                               @change="updateSelectedMarkerPosition" />
                    <el-input-number v-model="selectedMarkerPosition.z" :precision="2" :step="0.01" 
                                     size="small" @change="updateSelectedMarkerPosition" />
                  </div>
                </div>
              </el-tab-pane>
              <el-tab-pane label="坐标输入" name="input">
                <div class="coordinate-input">
                  <div class="input-group">
                    <label>X坐标:</label>
                    <el-input-number v-model="inputCoordinates.x" :precision="3" :step="0.01" size="small" />
                  </div>
                  <div class="input-group">
                    <label>Y坐标:</label>
                    <el-input-number v-model="inputCoordinates.y" :precision="3" :step="0.01" size="small" />
                  </div>
                  <div class="input-group">
                    <label>Z坐标:</label>
                    <el-input-number v-model="inputCoordinates.z" :precision="3" :step="0.01" size="small" />
                  </div>
                  <div class="input-actions">
                    <el-button type="primary" @click="applyInputCoordinates" size="small">
                      应用坐标
                    </el-button>
                    <el-button @click="resetToOriginalPosition" size="small">
                      重置到原始位置
                    </el-button>
                  </div>
                </div>
              </el-tab-pane>
            </el-tabs>
          </div>
        </div>

      </el-card>
    </div>
    
    <!-- 3D渲染区域 -->
    <div class="canvas-container">
      <canvas ref="canvasRef"></canvas>
      <div v-if="!modelLoaded" class="placeholder">
        <el-empty description="请加载GLB模型文件">
          <el-button type="primary" @click="loadModel">选择文件</el-button>
        </el-empty>
      </div>
      <div v-if="loading" class="loading-overlay">
        <el-loading-spinner size="50" />
        <p>正在加载模型...</p>
      </div>
    </div>
    
    <!-- 右侧模型结构查看面板 -->
    <div class="model-structure-panel" v-if="modelLoaded">
      <el-card class="control-card">
        <template #header>
          <div class="card-header">
            <span>模型结构</span>
            <el-button @click="refreshModelStructure" size="small" type="primary">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </template>
        
        <!-- 模型基本信息 -->
        <div class="control-group">
          <el-divider content-position="left">基本信息</el-divider>
          <div class="model-info">
            <div class="info-item">
              <span class="info-label">总节点数:</span>
              <span class="info-value">{{ modelStats.totalNodes }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">网格数:</span>
              <span class="info-value">{{ modelStats.meshCount }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">材质数:</span>
              <span class="info-value">{{ modelStats.materialCount }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">纹理数:</span>
              <span class="info-value">{{ modelStats.textureCount }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">总顶点数:</span>
              <span class="info-value">{{ modelStats.totalVertices }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">总面数:</span>
              <span class="info-value">{{ modelStats.totalFaces }}</span>
            </div>
          </div>
        </div>
        
        <!-- 层级结构树 -->
        <div class="control-group">
          <el-divider content-position="left">层级结构</el-divider>
          <el-button @click="showModelHierarchy" type="info" style="width: 100%; margin-bottom: 10px;">
            <el-icon><List /></el-icon>
            {{ hierarchyVisible ? '隐藏' : '查看' }}层级结构
          </el-button>
          <div v-if="hierarchyVisible" class="hierarchy-container">
            <!-- 控制按钮 -->
            <div class="hierarchy-controls">
              <el-button-group size="small">
                <el-button @click="expandAllNodes" :disabled="allExpanded">
                  <el-icon><Plus /></el-icon>
                  全部展开
                </el-button>
                <el-button @click="collapseAllNodes" :disabled="!allExpanded && expandedNodes.size === 0">
                  <el-icon><Minus /></el-icon>
                  全部折叠
                </el-button>
              </el-button-group>
            </div>
            
            <div class="hierarchy-tree">
              <div v-for="(node, index) in modelHierarchy" :key="index" 
                   v-show="shouldShowNode(node)"
                   :class="['hierarchy-node', `level-${node.level}`, selectedNode && selectedNode.uuid === node.uuid ? 'selected' : '']"
                   @click="selectNode(node)">
                <span class="node-indent" :style="{marginLeft: node.level * 16 + 'px'}"></span>
                
                <!-- 展开/折叠图标 -->
                <span class="expand-toggle" 
                      v-if="hasChildren(node)"
                      @click.stop="toggleNodeExpansion(node)">
                  <el-icon v-if="expandedNodes.has(node.uuid)">
                    <ArrowDown />
                  </el-icon>
                  <el-icon v-else>
                    <ArrowRight />
                  </el-icon>
                </span>
                <span v-else class="expand-placeholder"></span>
                
                <!-- 节点类型图标 -->
                <span class="node-icon">
                  <el-icon v-if="node.type === 'Mesh'">
                    <Box />
                  </el-icon>
                  <el-icon v-else-if="node.type === 'Group'">
                    <Folder />
                  </el-icon>
                  <el-icon v-else-if="node.type === 'Scene'">
                    <Picture />
                  </el-icon>
                  <el-icon v-else-if="node.type === 'Camera'">
                    <Camera />
                  </el-icon>
                  <el-icon v-else-if="node.type === 'Light'">
                    <Sunny />
                  </el-icon>
                  <el-icon v-else>
                    <More />
                  </el-icon>
                </span>
                
                <span class="node-type">{{ node.type }}</span>
                <span class="node-name">{{ node.name || '未命名' }}</span>
                <span class="node-info" v-if="node.info">({{ node.info }})</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 节点操作 -->
        <div class="control-group">
          <el-divider content-position="left">节点操作</el-divider>
          <div class="node-actions">
            <el-button @click="highlightSelectedNode" size="small" type="warning">
              <el-icon><View /></el-icon>
              高亮选中
            </el-button>
            <el-button @click="focusOnSelectedNode" size="small" type="success">
              <el-icon><Aim /></el-icon>
              聚焦节点
            </el-button>
            <el-button @click="exportStructureInfo" size="small" type="info">
              <el-icon><Document /></el-icon>
              导出结构
            </el-button>
          </div>
        </div>
      </el-card>
    </div>
    
    <!-- 隐藏的文件输入 -->
    <input 
      ref="fileInput" 
      type="file" 
      accept=".glb,.gltf" 
      @change="handleFileSelect" 
      style="display: none"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { ElMessage } from 'element-plus'
import { 
  Upload, 
  Download,
  Refresh, 
  Grid, 
  VideoPlay, 
  Aim, 
  FullScreen, 
  Document,
  List,
  Plus,
  Minus,
  ArrowRight,
  ArrowDown,
  View,
  Box,
  Folder,
  Picture,
  Camera,
  Sunny,
  More,
  Delete
} from '@element-plus/icons-vue'

// 响应式数据
const canvasRef = ref(null)
const fileInput = ref(null)
const loading = ref(false)
const modelLoaded = ref(false)
const wireframe = ref(false)
const autoRotate = ref(false)

// 服务器模型加载相关
const serverModels = ref([])
const selectedServerModel = ref('')
const loadingServerModels = ref(false)
// const showGrid = ref(true) // 已移除
const ambientIntensity = ref(0.4)
const directionalIntensity = ref(1)

// 视角限制相关
const minDistance = ref(1)
const maxDistance = ref(20)
const maxPolarAngle = ref(120) // 垂直角度限制（度）
const azimuthRange = ref(360) // 水平角度范围（度）

// 标记点相关
const markers = ref([])
const showMarkers = ref(true)
const markerImage = ref(null)
const markerUuid = ref(null)

// 标记点样式控制
const markerSize = ref(1.0)
const markerOffsetX = ref(0)
const markerOffsetY = ref(0.5)
const markerOffsetZ = ref(0)
const markerStyle = ref('pin') // pin, circle, square
const markerColor = ref('#ff4444')

// 标记点列表和选择控制
const selectedMarker = ref(null)
const controlMode = ref('3d') // 3d 或 input
const selectedMarkerPosition = ref({ x: 0, y: 0, z: 0 })
const inputCoordinates = ref({ x: 0, y: 0, z: 0 })

// 模型层级结构相关
const hierarchyVisible = ref(false)
const modelHierarchy = ref([])
const expandedNodes = ref(new Set()) // 展开的节点集合
const allExpanded = ref(false) // 全部展开状态

// 详细模型结构数据
const modelStats = ref({
  totalNodes: 0,
  meshCount: 0,
  materialCount: 0,
  textureCount: 0,
  totalVertices: 0,
  totalFaces: 0
})

const selectedNode = ref(null)

// 模型操作控制
const modelScale = ref(1)
const modelRotationX = ref(0)
const modelRotationY = ref(0)
const modelRotationZ = ref(0)
const modelPositionX = ref(0)
const modelPositionY = ref(0)
const modelPositionZ = ref(0)
const showBoundingBox = ref(false)
const showAxesHelper = ref(false)

// Three.js 对象
let scene, camera, renderer, controls
let ambientLight, directionalLight
// let gridHelper = null // 已移除
let boundingBoxHelper = null
let axesHelper = null
let currentModel = null
let animationId = null

// 初始化Three.js场景
const initThreeJS = () => {
  // 创建场景
  scene = new THREE.Scene()
  
  // 添加HDR天空盒
  const rgbeLoader = new RGBELoader()
  
  rgbeLoader.load('/qwantani_dusk_2_puresky_4k.hdr', (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping
    scene.background = texture
    scene.environment = texture // 环境光照
    console.log('HDR天空盒加载成功')
  }, (progress) => {
    console.log('HDR加载进度:', (progress.loaded / progress.total * 100) + '%')
  }, (error) => {
    console.error('HDR加载失败:', error)
    // 如果HDR加载失败，使用备用天空盒
    scene.background = new THREE.Color(0x87CEEB)
  })
  
  // 创建相机 - 优化参数以支持大模型
  camera = new THREE.PerspectiveCamera(
    50, // 减小FOV以获得更好的透视效果
    canvasRef.value.clientWidth / canvasRef.value.clientHeight, 
    0.0001, // 极小的近平面
    1000000 // 极大的远平面以支持大模型
  )
  camera.position.set(10, 10, 10)
  
  // 创建渲染器 - 优化设置
  renderer = new THREE.WebGLRenderer({ 
    canvas: canvasRef.value,
    antialias: true,
    alpha: true,
    logarithmicDepthBuffer: true // 启用对数深度缓冲以处理大范围场景
  })
  renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)) // 限制像素比以提高性能
  
  // 启用阴影
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  
  // 设置渲染器参数以确保模型可见
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  
  // 启用物理正确的光照
  renderer.physicallyCorrectLights = true
  
  console.log('Enhanced renderer settings:', {
    shadowMapEnabled: renderer.shadowMap.enabled,
    outputColorSpace: renderer.outputColorSpace,
    toneMapping: renderer.toneMapping,
    toneMappingExposure: renderer.toneMappingExposure,
    logarithmicDepthBuffer: renderer.capabilities.logarithmicDepthBuffer,
    physicallyCorrectLights: renderer.physicallyCorrectLights
  })
  
  // 创建控制器 - 优化设置
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.screenSpacePanning = false
  controls.minDistance = 0.1
  controls.maxDistance = 100000 // 支持大范围缩放
  controls.maxPolarAngle = Math.PI
  
  // 设置视角限制
  updateCameraLimits()
  
  // 创建增强光源系统
  // 环境光 - 提供基础照明
  ambientLight = new THREE.AmbientLight(0x404040, 0.4)
  scene.add(ambientLight)
  
  // 主方向光 - 模拟太阳光
  directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(50, 50, 25)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 4096
  directionalLight.shadow.mapSize.height = 4096
  directionalLight.shadow.camera.near = 0.1
  directionalLight.shadow.camera.far = 1000
  directionalLight.shadow.camera.left = -100
  directionalLight.shadow.camera.right = 100
  directionalLight.shadow.camera.top = 100
  directionalLight.shadow.camera.bottom = -100
  scene.add(directionalLight)
  
  // 添加辅助光源以确保模型可见
  const hemisphereLight = new THREE.HemisphereLight(0x87CEEB, 0x362d1d, 0.3)
  scene.add(hemisphereLight)
  
  console.log('Enhanced lighting system initialized')
  
  // 开始渲染循环
  animate()
  
  // 处理窗口大小变化
  window.addEventListener('resize', handleResize)
}

// 动画循环
const animate = () => {
  animationId = requestAnimationFrame(animate)
  
  if (autoRotate.value && currentModel) {
    currentModel.rotation.y += 0.01
  }
  
  controls.update()
  renderer.render(scene, camera)
}

// 处理窗口大小变化
const handleResize = () => {
  if (!canvasRef.value) return
  
  camera.aspect = canvasRef.value.clientWidth / canvasRef.value.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight)
}

// 加载模型
const loadModel = () => {
  fileInput.value.click()
}

// 处理文件选择
const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
    ElMessage.error('请选择GLB或GLTF格式的文件')
    return
  }
  
  loading.value = true
  
  const reader = new FileReader()
  reader.onload = (e) => {
    loadGLBFromArrayBuffer(e.target.result, file.name)
  }
  reader.readAsArrayBuffer(file)
}

// 从ArrayBuffer加载GLB模型
const loadGLBFromArrayBuffer = (arrayBuffer, fileName) => {
  const loader = new GLTFLoader()
  
  loader.parse(arrayBuffer, '', (gltf) => {
    // 移除之前的模型
    if (currentModel) {
      scene.remove(currentModel)
    }
    
    currentModel = gltf.scene
    
    // 计算原始边界框
    const originalBox = new THREE.Box3().setFromObject(currentModel)
    const originalSize = originalBox.getSize(new THREE.Vector3())
    const originalCenter = originalBox.getCenter(new THREE.Vector3())
    
    console.log('Original model size:', originalSize)
    console.log('Original model center:', originalCenter)
    
    // 根据模型大小分类处理
    const maxDim = Math.max(originalSize.x, originalSize.y, originalSize.z)
    let scale = 1
    
    if (maxDim > 1000000) {
      // 超大模型 (>1M units)
      scale = 10 / maxDim
      console.log('Ultra large model detected, scale:', scale)
    } else if (maxDim > 10000) {
      // 大模型 (>10K units)
      scale = 50 / maxDim
      console.log('Large model detected, scale:', scale)
    } else if (maxDim > 100) {
      // 中等模型 (>100 units)
      scale = 10 / maxDim
      console.log('Medium model detected, scale:', scale)
    } else if (maxDim < 0.01) {
      // 微小模型 (<0.01 units)
      scale = 1 / maxDim
      console.log('Micro model detected, scale:', scale)
    } else {
      // 标准模型
      scale = 5 / maxDim
      console.log('Standard model detected, scale:', scale)
    }
    
    // 应用缩放
    currentModel.scale.setScalar(scale)
    
    // 重新计算缩放后的边界框
    const scaledBox = new THREE.Box3().setFromObject(currentModel)
    const scaledCenter = scaledBox.getCenter(new THREE.Vector3())
    
    // 将模型移动到原点
    currentModel.position.sub(scaledCenter)
    
    console.log('Final model scale:', scale)
    console.log('Final model position:', currentModel.position)
    
    // 启用阴影并优化材质
    currentModel.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
        
        // 优化材质设置
        if (child.material) {
          // 确保材质可见
          child.material.visible = true
          
          // 处理透明度
          if (child.material.opacity === 0) {
            child.material.opacity = 1
          }
          if (child.material.transparent && child.material.opacity < 0.1) {
            child.material.opacity = 1
          }
          
          // 强制双面渲染
          child.material.side = THREE.DoubleSide
          
          // 禁用视锥体剔除（对于极小或极大的模型）
          child.frustumCulled = false
          
          child.material.needsUpdate = true
          
          console.log('Material optimized:', {
            type: child.material.type,
            opacity: child.material.opacity,
            visible: child.material.visible,
            side: child.material.side,
            frustumCulled: child.frustumCulled
          })
        }
        
        // 确保几何体信息
        if (child.geometry) {
          console.log('Geometry info:', {
            type: child.geometry.type,
            vertices: child.geometry.attributes.position?.count,
            boundingBox: child.geometry.boundingBox
          })
        }
        
        // 确保mesh可见
        child.visible = true
        child.frustumCulled = false
      }
    })
    
    scene.add(currentModel)
    
    // 添加调试线框（仅对第一个有几何体的子对象）
    let wireframeAdded = false
    currentModel.traverse((child) => {
      if (child.isMesh && child.geometry && !wireframeAdded) {
        const wireframe = new THREE.WireframeGeometry(child.geometry)
        const line = new THREE.LineSegments(wireframe, new THREE.LineBasicMaterial({
          color: 0xff0000,
          opacity: 0.5,
          transparent: true,
          depthTest: false
        }))
        
        // 复制变换
        line.position.copy(child.worldToLocal(child.localToWorld(new THREE.Vector3())))
        line.scale.copy(currentModel.scale)
        line.position.copy(currentModel.position)
        
        scene.add(line)
        wireframeAdded = true
        
        console.log('Debug wireframe added at position:', line.position)
      }
    })
    
    fitCameraToModel()
    
    // 添加调试日志
    console.log('Loaded model:', fileName)
    console.log('Model successfully added to scene')
    console.log('Scene children count:', scene.children.length)
    
    loading.value = false
    modelLoaded.value = true
    
    // 清除之前的选中状态
    selectedNode.value = null
    clearHighlight()
    
    // 清除之前的标记点
    clearAllMarkers(false)
    
    ElMessage.success(`模型 ${fileName} 加载成功！`)
  }, (error) => {
    loading.value = false
    ElMessage.error('模型加载失败：' + error.message)
    console.error('GLB loading error:', error)
  })
}

// 检查是否有默认的demo.glb文件
const loadDefaultModel = async () => {
  try {
    const response = await fetch('/demo.glb')
    if (response.ok) {
      loading.value = true
      const arrayBuffer = await response.arrayBuffer()
      loadGLBFromArrayBuffer(arrayBuffer, 'demo.glb')
    }
  } catch (error) {
    console.log('No default model found')
  }
}

// 获取服务器模型列表
const fetchServerModels = async () => {
  if (serverModels.value.length > 0) return // 已经加载过了
  
  loadingServerModels.value = true
  try {
    const response = await fetch('http://localhost:3001/api/models')
    if (response.ok) {
      const data = await response.json()
      if (data.success) {
        serverModels.value = data.models
        ElMessage.success(`发现 ${data.count} 个服务器模型`)
      } else {
        ElMessage.error('获取服务器模型列表失败：' + data.error)
      }
    } else {
      ElMessage.error('无法连接到模型服务器')
    }
  } catch (error) {
    console.error('获取服务器模型失败:', error)
    ElMessage.error('获取服务器模型失败：请确保模型服务器正在运行')
  } finally {
    loadingServerModels.value = false
  }
}

// 从服务器加载模型
const loadModelFromServer = async () => {
  if (!selectedServerModel.value) {
    ElMessage.warning('请先选择一个模型')
    return
  }
  
  loading.value = true
  try {
    const response = await fetch(selectedServerModel.value)
    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer()
      const modelName = selectedServerModel.value.split('/').pop()
      loadGLBFromArrayBuffer(arrayBuffer, modelName)
      ElMessage.success('服务器模型加载成功！')
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
  } catch (error) {
    loading.value = false
    console.error('服务器模型加载失败:', error)
    ElMessage.error('服务器模型加载失败：' + error.message)
  }
}

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 重置相机
const resetCamera = () => {
  camera.position.set(5, 5, 5)
  controls.reset()
  // 重新应用视角限制
  updateCameraLimits()
}

// 切换线框模式
const toggleWireframe = () => {
  if (!currentModel) return
  
  wireframe.value = !wireframe.value
  currentModel.traverse((child) => {
    if (child.isMesh) {
      child.material.wireframe = wireframe.value
    }
  })
}

// 切换自动旋转
const toggleAutoRotate = () => {
  autoRotate.value = !autoRotate.value
}

// 网格基面功能已移除

// 更新光照
const updateLighting = () => {
  if (ambientLight) {
    ambientLight.intensity = ambientIntensity.value
  }
  if (directionalLight) {
    directionalLight.intensity = directionalIntensity.value
  }
}

// 更新相机限制
const updateCameraLimits = () => {
  if (!controls) return
  
  // 设置距离限制
  controls.minDistance = minDistance.value
  controls.maxDistance = maxDistance.value
  
  // 设置垂直角度限制（转换为弧度）
  controls.minPolarAngle = 0 // 最小垂直角度（顶部限制）
  controls.maxPolarAngle = (maxPolarAngle.value * Math.PI) / 180 // 最大垂直角度（底部限制）
  
  // 设置水平角度限制
  if (azimuthRange.value < 360) {
    // 计算水平角度范围（转换为弧度）
    const range = (azimuthRange.value * Math.PI) / 180
    const halfRange = range / 2
    
    // 设置水平角度限制
    controls.minAzimuthAngle = -halfRange // 左侧限制
    controls.maxAzimuthAngle = halfRange // 右侧限制
  } else {
    // 如果是360度，则不限制水平旋转
    controls.minAzimuthAngle = -Infinity
    controls.maxAzimuthAngle = Infinity
  }
}

// 适配相机到模型 - 增强版本支持大模型
function fitCameraToModel() {
  console.log('Fitting camera to model with enhanced algorithm');
  if (!currentModel) return
  
  // 计算模型的边界框
  const box = new THREE.Box3().setFromObject(currentModel)
  console.log('Model bounding box min:', box.min, 'max:', box.max);
  
  const sizeVec = box.getSize(new THREE.Vector3());
  const size = sizeVec.length();
  console.log('Model size vector:', sizeVec, 'total length:', size);
  
  const center = box.getCenter(new THREE.Vector3());
  console.log('Model center:', center);
  
  // 使用模型的实际位置作为目标
  const modelCenter = new THREE.Vector3();
  modelCenter.copy(center);
  console.log('Model center used for camera:', modelCenter);
  
  // 智能距离计算 - 适应不同大小的模型
  let distance;
  const maxDimension = Math.max(sizeVec.x, sizeVec.y, sizeVec.z);
  
  if (maxDimension < 0.1) {
    // 极小模型
    distance = 1;
    console.log('Detected micro model, using close distance:', distance);
  } else if (maxDimension < 10) {
    // 小模型
    distance = maxDimension * 2.5;
    console.log('Detected small model, distance:', distance);
  } else if (maxDimension < 100) {
    // 中等模型
    distance = maxDimension * 2;
    console.log('Detected medium model, distance:', distance);
  } else {
    // 大模型
    distance = maxDimension * 1.5;
    console.log('Detected large model, distance:', distance);
  }
  
  // 智能相机位置计算
  let cameraPosition = new THREE.Vector3();
  
  // 检查模型的主要方向
  if (sizeVec.y < sizeVec.x * 0.1 && sizeVec.y < sizeVec.z * 0.1) {
    // 扁平模型（如地图、地形）- 从上方俯视
    cameraPosition.set(
      modelCenter.x,
      modelCenter.y + distance,
      modelCenter.z + distance * 0.3
    );
    console.log('Flat model detected - using top-down view');
  } else if (sizeVec.x > sizeVec.y && sizeVec.x > sizeVec.z) {
    // 水平延伸模型 - 从侧面观看
    cameraPosition.set(
      modelCenter.x + distance,
      modelCenter.y + distance * 0.5,
      modelCenter.z
    );
    console.log('Horizontal model detected - using side view');
  } else {
    // 标准模型 - 斜角观看
    cameraPosition.set(
      modelCenter.x + distance * 0.7,
      modelCenter.y + distance * 0.7,
      modelCenter.z + distance * 0.7
    );
    console.log('Standard model detected - using diagonal view');
  }
  
  console.log('Calculated camera position:', cameraPosition);
  
  // 设置相机位置和目标
  camera.position.copy(cameraPosition);
  camera.lookAt(modelCenter);
  
  // 更新控制器目标
  controls.target.copy(modelCenter);
  controls.update();
  
  // 动态调整控制器限制
  controls.minDistance = distance * 0.1;
  controls.maxDistance = distance * 10;
  
  console.log('Camera fitted - position:', camera.position, 'target:', controls.target);
  console.log('Controls - minDistance:', controls.minDistance, 'maxDistance:', controls.maxDistance);
}

// 格式化角度显示
const formatAngle = (val) => {
  return `${val}°`
}

// 重置相机限制
const resetCameraLimits = () => {
  minDistance.value = 1
  maxDistance.value = 20
  maxPolarAngle.value = 120
  azimuthRange.value = 360
  updateCameraLimits()
  ElMessage.success('已重置视角限制')
}

// 获取标记图片
const fetchMarkerImage = async () => {
  try {
    loading.value = true
    const response = await fetch('http://139.9.208.21:9991/api/User/getVierificationCode')
    const data = await response.json()
    
    if (data.img && data.uuid) {
      // 将base64图片数据转换为data URL
      markerImage.value = `data:image/png;base64,${data.img}`
      markerUuid.value = data.uuid
      ElMessage.success('标记图片获取成功')
    } else {
      ElMessage.error('获取标记图片失败：数据格式错误')
    }
  } catch (error) {
    console.error('获取标记图片失败:', error)
    ElMessage.error('获取标记图片失败：网络错误')
  } finally {
    loading.value = false
  }
}

// 添加标记到屋顶
const addMarkerToRoof = async () => {
  if (!currentModel || !markerImage.value) return
  
  // 找到模型的最高点作为屋顶位置
     const box = new THREE.Box3().setFromObject(currentModel)
     const basePosition = new THREE.Vector3(
       (box.min.x + box.max.x) / 2, // X轴中心
       box.max.y + 0.2, // Y轴最高点稍微上方
       (box.min.z + box.max.z) / 2  // Z轴中心
     )
     
     // 应用当前偏移设置
     const roofPosition = basePosition.clone()
     roofPosition.x += markerOffsetX.value
     roofPosition.y += markerOffsetY.value
     roofPosition.z += markerOffsetZ.value
     
     // 创建标记点
      const marker = await createMarker(roofPosition, markerImage.value, markerUuid.value)
     
     // 应用当前样式设置
     marker.sprite.scale.set(
       0.8 * markerSize.value,
       1.0 * markerSize.value,
       1
     )
     
     // 应用位置偏移
     marker.sprite.position.copy(roofPosition)
     
     // 如果不是默认样式，重新创建纹理
     if (markerStyle.value !== 'pin' || markerColor.value !== '#ff4444') {
       recreateMarkerTexture(marker)
     }
  ElMessage.success('标记点已添加到屋顶')
}

// 创建标记点
const createMarker = (position, imageUrl, uuid) => {
  // 创建纹理
  const textureLoader = new THREE.TextureLoader()
  const texture = textureLoader.load(imageUrl)
  
  // 创建材质
  const material = new THREE.SpriteMaterial({ 
    map: texture,
    transparent: true,
    alphaTest: 0.1
  })
  
  // 创建精灵
  const sprite = new THREE.Sprite(material)
  sprite.position.copy(position)
  sprite.scale.set(0.5, 0.5, 1) // 调整标记大小
  
  // 添加到场景
  scene.add(sprite)
  
  // 保存标记信息
  const marker = {
    id: uuid,
    sprite: sprite,
    position: position.clone(),
    originalPosition: position.clone(), // 保存原始位置用于偏移计算
    imageUrl: imageUrl
  }
  
  markers.value.push(marker)
}

// 清除所有标记
const clearAllMarkers = (showMessage = true) => {
  console.log('Before clearing, scene children count:', scene.children.length);
for (let i = markers.value.length - 1; i >= 0; i--) {
    const marker = markers.value[i];
    if (marker.sprite) {
      console.log('Removing marker:', marker.id);
      if (marker.sprite.parent) {
        marker.sprite.parent.remove(marker.sprite);
      }
      if (marker.sprite.material) {
        if (marker.sprite.material.map) {
          marker.sprite.material.map.dispose();
        }
        marker.sprite.material.dispose();
      }
      if (marker.sprite.geometry) {
        marker.sprite.geometry.dispose();
      }
      marker.sprite = null;
      if (scene.getObjectById(marker.sprite && marker.sprite.id)) {
        console.log('Sprite still in scene after remove:', marker.id);
      }
    }
  }
console.log('After clearing, scene children count:', scene.children.length);
  const hadMarkers = markers.value.length > 0;
  markers.value = [];
  renderer.render(scene, camera);
  renderer.renderLists.dispose();
  if (showMessage && hadMarkers) {
    ElMessage.success('已清除所有标记点');
  }
}

// 切换标记显示
  const toggleMarkers = () => {
    markers.value.forEach(marker => {
      marker.sprite.visible = showMarkers.value
    })
  }
  
  // 更新标记点样式
  const updateMarkerStyles = () => {
    markers.value.forEach(marker => {
      // 更新大小
      marker.sprite.scale.set(
        0.8 * markerSize.value, 
        1.0 * markerSize.value, 
        1
      )
      
      // 重新创建纹理以应用新样式
      recreateMarkerTexture(marker)
    })
  }
  
  // 更新标记点位置
  const updateMarkerPositions = () => {
    markers.value.forEach(marker => {
      const newPosition = marker.originalPosition.clone()
      newPosition.x += markerOffsetX.value
      newPosition.y += markerOffsetY.value
      newPosition.z += markerOffsetZ.value
      marker.sprite.position.copy(newPosition)
    })
  }
  
  // 重置标记点变换
  const resetMarkerTransform = () => {
    markerSize.value = 1.0
    markerOffsetX.value = 0
    markerOffsetY.value = 0.5
    markerOffsetZ.value = 0
    markerStyle.value = 'pin'
    markerColor.value = '#ff4444'
    
    updateMarkerStyles()
    updateMarkerPositions()
    
    ElMessage.success('标记点样式和位置已重置')
  }
  
  // 重新创建标记点纹理
  const recreateMarkerTexture = (marker) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    
    img.onload = () => {
      canvas.width = 80
      canvas.height = 100
      
      // 清除画布
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      if (markerStyle.value === 'pin') {
        // 绘制标记点背景（水滴形状）
        ctx.fillStyle = markerColor.value
        ctx.beginPath()
        ctx.arc(40, 30, 25, 0, Math.PI * 2)
        ctx.fill()
        
        // 绘制标记点尖端
        ctx.beginPath()
        ctx.moveTo(40, 55)
        ctx.lineTo(25, 35)
        ctx.lineTo(55, 35)
        ctx.closePath()
        ctx.fill()
        
        // 绘制内部白色圆圈
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(40, 30, 18, 0, Math.PI * 2)
        ctx.fill()
        
        // 绘制验证码图片（圆形裁剪）
        ctx.save()
        ctx.beginPath()
        ctx.arc(40, 30, 15, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(img, 25, 15, 30, 30)
        ctx.restore()
        
        // 添加边框
        const borderColor = markerColor.value === '#ff4444' ? '#cc3333' : 
                           markerColor.value.replace('#', '#').slice(0, 7).replace(/./g, (c, i) => 
                           i === 0 ? '#' : String.fromCharCode(Math.max(48, c.charCodeAt(0) - 20)))
        ctx.strokeStyle = borderColor
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(40, 30, 25, 0, Math.PI * 2)
        ctx.stroke()
      } else if (markerStyle.value === 'circle') {
        // 绘制圆形标记
        ctx.fillStyle = markerColor.value
        ctx.beginPath()
        ctx.arc(40, 50, 30, 0, Math.PI * 2)
        ctx.fill()
        
        // 绘制内部白色圆圈
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(40, 50, 22, 0, Math.PI * 2)
        ctx.fill()
        
        // 绘制验证码图片
        ctx.save()
        ctx.beginPath()
        ctx.arc(40, 50, 18, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(img, 22, 32, 36, 36)
        ctx.restore()
      } else if (markerStyle.value === 'square') {
        // 绘制方形标记
        ctx.fillStyle = markerColor.value
        ctx.fillRect(10, 20, 60, 60)
        
        // 绘制内部白色方形
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(18, 28, 44, 44)
        
        // 绘制验证码图片
        ctx.drawImage(img, 22, 32, 36, 36)
      }
      
      const texture = new THREE.CanvasTexture(canvas)
      marker.sprite.material.map = texture
      marker.sprite.material.needsUpdate = true
    }
    
    img.src = marker.imageUrl
  }
  
  // 选择标记点
  const selectMarker = (marker) => {
    selectedMarker.value = marker
    // 同步当前位置到控制变量
    selectedMarkerPosition.value = {
      x: marker.sprite.position.x,
      y: marker.sprite.position.y,
      z: marker.sprite.position.z
    }
    inputCoordinates.value = {
      x: marker.sprite.position.x,
      y: marker.sprite.position.y,
      z: marker.sprite.position.z
    }
    ElMessage.info(`已选中标记点: ${marker.id.substring(0, 8)}...`)
  }
  
  // 聚焦到标记点
  const focusOnMarker = (marker) => {
    if (!marker || !controls) return
    
    // 设置相机目标为标记点位置
    controls.target.copy(marker.sprite.position)
    
    // 计算相机位置（在标记点周围）
    const distance = 3
    const angle = Math.PI / 4
    camera.position.set(
      marker.sprite.position.x + distance * Math.cos(angle),
      marker.sprite.position.y + distance * 0.5,
      marker.sprite.position.z + distance * Math.sin(angle)
    )
    
    controls.update()
    ElMessage.success('已聚焦到标记点')
  }
  
  // 删除单个标记点
  const removeMarker = (marker) => {
    const index = markers.value.findIndex(m => m.id === marker.id)
    if (index !== -1) {
      scene.remove(marker.sprite)
      markers.value.splice(index, 1)
      
      // 如果删除的是选中的标记点，清除选择
      if (selectedMarker.value && selectedMarker.value.id === marker.id) {
        selectedMarker.value = null
      }
      
      ElMessage.success('标记点已删除')
    }
  }
  
  // 更新选中标记点位置
  const updateSelectedMarkerPosition = () => {
    if (!selectedMarker.value) return
    
    selectedMarker.value.sprite.position.set(
      selectedMarkerPosition.value.x,
      selectedMarkerPosition.value.y,
      selectedMarkerPosition.value.z
    )
    
    // 同步到输入坐标
    inputCoordinates.value = {
      x: selectedMarkerPosition.value.x,
      y: selectedMarkerPosition.value.y,
      z: selectedMarkerPosition.value.z
    }
  }
  
  // 应用输入的坐标
  const applyInputCoordinates = () => {
    if (!selectedMarker.value) return
    
    selectedMarker.value.sprite.position.set(
      inputCoordinates.value.x,
      inputCoordinates.value.y,
      inputCoordinates.value.z
    )
    
    // 同步到滑块控制
    selectedMarkerPosition.value = {
      x: inputCoordinates.value.x,
      y: inputCoordinates.value.y,
      z: inputCoordinates.value.z
    }
    
    ElMessage.success('坐标已应用')
  }
  
  // 重置到原始位置
  const resetToOriginalPosition = () => {
    if (!selectedMarker.value) return
    
    const originalPos = selectedMarker.value.originalPosition
    selectedMarker.value.sprite.position.copy(originalPos)
    
    // 同步到控制变量
    selectedMarkerPosition.value = {
      x: originalPos.x,
      y: originalPos.y,
      z: originalPos.z
    }
    inputCoordinates.value = {
      x: originalPos.x,
      y: originalPos.y,
      z: originalPos.z
    }
    
    ElMessage.success('已重置到原始位置')
  }

// 更新模型变换
const updateModelTransform = () => {
  if (!currentModel) return
  
  // 应用缩放
  currentModel.scale.setScalar(modelScale.value)
  
  // 应用旋转（转换为弧度）
  currentModel.rotation.x = (modelRotationX.value * Math.PI) / 180
  currentModel.rotation.y = (modelRotationY.value * Math.PI) / 180
  currentModel.rotation.z = (modelRotationZ.value * Math.PI) / 180
  
  // 应用位置
  currentModel.position.x = modelPositionX.value
  currentModel.position.y = modelPositionY.value
  currentModel.position.z = modelPositionZ.value
  
  // 更新边界框
  if (showBoundingBox.value && boundingBoxHelper) {
    updateBoundingBox()
  }
}

// 重置模型变换
const resetModelTransform = () => {
  modelScale.value = 1
  modelRotationX.value = 0
  modelRotationY.value = 0
  modelRotationZ.value = 0
  modelPositionX.value = 0
  modelPositionY.value = 0
  modelPositionZ.value = 0
  updateModelTransform()
}

// 居中模型
const centerModel = () => {
  if (!currentModel) return
  
  const box = new THREE.Box3().setFromObject(currentModel)
  const center = box.getCenter(new THREE.Vector3())
  
  modelPositionX.value = -center.x
  modelPositionY.value = -center.y
  modelPositionZ.value = -center.z
  updateModelTransform()
}

// 适应视图
const fitModelToView = () => {
  if (!currentModel) return
  
  const box = new THREE.Box3().setFromObject(currentModel)
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z)
  
  // 计算合适的缩放比例
  const targetSize = 3
  const scale = targetSize / maxDim
  
  modelScale.value = Math.round(scale * 10) / 10
  centerModel()
}

// 切换边界框显示
const toggleBoundingBox = () => {
  showBoundingBox.value = !showBoundingBox.value
  
  if (showBoundingBox.value) {
    createBoundingBox()
  } else {
    removeBoundingBox()
  }
}

// 创建边界框
const createBoundingBox = () => {
  if (!currentModel || boundingBoxHelper) return
  
  const box = new THREE.Box3().setFromObject(currentModel)
  boundingBoxHelper = new THREE.Box3Helper(box, 0xff0000)
  scene.add(boundingBoxHelper)
}

// 移除边界框
const removeBoundingBox = () => {
  if (boundingBoxHelper) {
    scene.remove(boundingBoxHelper)
    boundingBoxHelper = null
  }
}

// 更新边界框
const updateBoundingBox = () => {
  if (!showBoundingBox.value || !currentModel) return
  
  removeBoundingBox()
  createBoundingBox()
}

// 切换坐标轴显示
const toggleAxesHelper = () => {
  showAxesHelper.value = !showAxesHelper.value
  
  if (showAxesHelper.value) {
    if (!axesHelper) {
      axesHelper = new THREE.AxesHelper(2)
      scene.add(axesHelper)
    }
    axesHelper.visible = true
  } else if (axesHelper) {
    axesHelper.visible = false
  }
}

// 分析模型层级结构并计算统计信息
const analyzeModelHierarchy = (object, level = 0, hierarchy = [], stats = null) => {
  if (!object) return hierarchy
  
  // 初始化统计信息（仅在根节点时）
  if (level === 0 && !stats) {
    stats = {
      totalNodes: 0,
      meshCount: 0,
      materialCount: 0,
      textureCount: 0,
      totalVertices: 0,
      totalFaces: 0
    }
    const materials = new Set()
    const textures = new Set()
    
    // 遍历整个模型收集统计信息
    object.traverse((child) => {
      stats.totalNodes++
      
      if (child.isMesh || child.isSkinnedMesh) {
        stats.meshCount++
        
        if (child.geometry) {
          const vertices = child.geometry.attributes.position ? child.geometry.attributes.position.count : 0
          let faces = 0
          if (child.geometry.index) {
            faces = child.geometry.index.count / 3
          } else {
            faces = vertices / 3
          }
          stats.totalVertices += vertices
          stats.totalFaces += faces
        }
        
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => {
              materials.add(mat.uuid)
              if (mat.map) textures.add(mat.map.uuid)
              if (mat.normalMap) textures.add(mat.normalMap.uuid)
              if (mat.roughnessMap) textures.add(mat.roughnessMap.uuid)
              if (mat.metalnessMap) textures.add(mat.metalnessMap.uuid)
            })
          } else {
            materials.add(child.material.uuid)
            if (child.material.map) textures.add(child.material.map.uuid)
            if (child.material.normalMap) textures.add(child.material.normalMap.uuid)
            if (child.material.roughnessMap) textures.add(child.material.roughnessMap.uuid)
            if (child.material.metalnessMap) textures.add(child.material.metalnessMap.uuid)
          }
        }
      }
    })
    
    stats.materialCount = materials.size
    stats.textureCount = textures.size
    stats.totalFaces = Math.floor(stats.totalFaces)
    
    // 更新模型统计信息
    modelStats.value = stats
  }
  
  // 获取节点信息
  let nodeType = 'Object3D'
  let nodeInfo = ''
  
  if (object.isMesh) {
    nodeType = 'Mesh'
    if (object.geometry) {
      const vertexCount = object.geometry.attributes.position ? object.geometry.attributes.position.count : 0
      nodeInfo = `${vertexCount} 顶点`
    }
  } else if (object.isGroup) {
    nodeType = 'Group'
    nodeInfo = `${object.children.length} 子对象`
  } else if (object.isScene) {
    nodeType = 'Scene'
    nodeInfo = `${object.children.length} 子对象`
  } else if (object.isCamera) {
    nodeType = 'Camera'
  } else if (object.isLight) {
    nodeType = 'Light'
  } else if (object.isBone) {
    nodeType = 'Bone'
  } else if (object.isSkinnedMesh) {
    nodeType = 'SkinnedMesh'
    if (object.geometry) {
      const vertexCount = object.geometry.attributes.position ? object.geometry.attributes.position.count : 0
      nodeInfo = `${vertexCount} 顶点`
    }
  }
  
  // 添加当前节点到层级结构
  hierarchy.push({
    name: object.name,
    type: nodeType,
    level: level,
    info: nodeInfo,
    uuid: object.uuid
  })
  
  // 递归处理子对象
  if (object.children && object.children.length > 0) {
    object.children.forEach(child => {
      analyzeModelHierarchy(child, level + 1, hierarchy, stats)
    })
  }
  
  return hierarchy
}

// 显示模型层级结构
const showModelHierarchy = () => {
  if (!currentModel) {
    ElMessage.warning('请先加载模型')
    return
  }
  
  if (hierarchyVisible.value) {
    hierarchyVisible.value = false
    return
  }
  
  // 默认展开第一级节点
  expandedNodes.value.clear()
  modelHierarchy.value.forEach(node => {
    if (node.level === 0) {
      expandedNodes.value.add(node.uuid)
    }
  })
  allExpanded.value = false
  
  // 分析模型层级结构
  const hierarchy = analyzeModelHierarchy(currentModel)
  modelHierarchy.value = hierarchy
  hierarchyVisible.value = true
  
  console.log('模型层级结构:', hierarchy)
  ElMessage.success(`发现 ${hierarchy.length} 个节点`)
}

// 切换节点展开状态
const toggleNodeExpansion = (node) => {
  if (expandedNodes.value.has(node.uuid)) {
    expandedNodes.value.delete(node.uuid)
  } else {
    expandedNodes.value.add(node.uuid)
  }
}

// 展开所有节点
const expandAllNodes = () => {
  expandedNodes.value.clear()
  modelHierarchy.value.forEach(node => {
    expandedNodes.value.add(node.uuid)
  })
  allExpanded.value = true
}

// 折叠所有节点
const collapseAllNodes = () => {
  expandedNodes.value.clear()
  allExpanded.value = false
}

// 检查节点是否应该显示
const shouldShowNode = (node) => {
  if (node.level === 0) return true
  
  // 查找父节点
  const nodeIndex = modelHierarchy.value.indexOf(node)
  let parentNode = null
  
  // 向前查找最近的上一级节点
  for (let i = nodeIndex - 1; i >= 0; i--) {
    if (modelHierarchy.value[i].level === node.level - 1) {
      parentNode = modelHierarchy.value[i]
      break
    }
  }
  
  if (!parentNode) return true
  
  return expandedNodes.value.has(parentNode.uuid) && shouldShowNode(parentNode)
}

// 检查节点是否有子节点
const hasChildren = (node) => {
  const nodeIndex = modelHierarchy.value.indexOf(node)
  const nextNode = modelHierarchy.value[nodeIndex + 1]
  return nextNode && nextNode.level > node.level
}



// 刷新模型结构
const refreshModelStructure = () => {
  if (!currentModel) {
    ElMessage.warning('请先加载模型')
    return
  }
  // 重新分析模型层级结构
  const hierarchy = analyzeModelHierarchy(currentModel)
  modelHierarchy.value = hierarchy
  ElMessage.success('模型结构已刷新')
}



// 选中节点
const selectNode = (node) => {
  selectedNode.value = node
  highlightSelectedNode()
}

// 高亮选中节点
let highlightedObject = null
const highlightSelectedNode = () => {
  if (!selectedNode.value || !currentModel) {
    if (!selectedNode.value) {
      ElMessage.warning('请先选择一个节点')
    }
    return
  }
  
  // 清除之前的高亮
  clearHighlight()
  
  // 根据uuid找到对应的3D对象
  const targetObject = findObjectByUuid(currentModel, selectedNode.value.uuid)
  
  if (targetObject) {
    // 应用高亮效果
    applyHighlight(targetObject)
    ElMessage.success(`已高亮节点: ${selectedNode.value.name || '未命名'}`)
  } else {
    ElMessage.error('未找到对应的3D对象')
  }
}

// 根据uuid查找3D对象
const findObjectByUuid = (object, uuid) => {
  if (object.uuid === uuid) {
    return object
  }
  
  for (let child of object.children) {
    const found = findObjectByUuid(child, uuid)
    if (found) {
      return found
    }
  }
  
  return null
}

// 应用高亮效果
const applyHighlight = (object) => {
  if (object.isMesh) {
    // 保存原始材质
    if (!object.userData.originalMaterial) {
      object.userData.originalMaterial = object.material
    }
    
    // 创建高亮材质
    const highlightMaterial = object.material.clone()
    if (highlightMaterial.emissive) {
      highlightMaterial.emissive.setHex(0x444444)
    }
    if (highlightMaterial.color) {
      highlightMaterial.color.multiplyScalar(1.5)
    }
    
    object.material = highlightMaterial
    highlightedObject = object
  }
  
  // 递归处理子对象
  object.children.forEach(child => {
    if (child.isMesh) {
      applyHighlight(child)
    }
  })
}

// 清除高亮效果
const clearHighlight = () => {
  if (highlightedObject) {
    restoreOriginalMaterial(highlightedObject)
    highlightedObject = null
  }
  
  // 清除所有可能的高亮
  if (currentModel) {
    currentModel.traverse((child) => {
      if (child.isMesh && child.userData.originalMaterial) {
        restoreOriginalMaterial(child)
      }
    })
  }
}

// 恢复原始材质
const restoreOriginalMaterial = (object) => {
  if (object.userData.originalMaterial) {
    object.material = object.userData.originalMaterial
    delete object.userData.originalMaterial
  }
  
  object.children.forEach(child => {
    if (child.isMesh && child.userData.originalMaterial) {
      restoreOriginalMaterial(child)
    }
  })
}

// 聚焦到选中节点
const focusOnSelectedNode = () => {
  if (!selectedNode.value) {
    ElMessage.warning('请先选择一个节点')
    return
  }
  ElMessage.info(`聚焦到节点: ${selectedNode.value.name || '未命名'}`)
}

// 导出结构信息
const exportStructureInfo = () => {
  if (!currentModel) {
    ElMessage.warning('请先加载模型')
    return
  }
  
  const structureData = {
    stats: modelStats.value,
    hierarchy: modelHierarchy.value
  }
  
  const dataStr = JSON.stringify(structureData, null, 2)
  const dataBlob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(dataBlob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = 'model-structure.json'
  link.click()
  
  URL.revokeObjectURL(url)
  ElMessage.success('结构信息已导出')
}

// 导出模型信息
const exportModelInfo = () => {
  if (!currentModel) return
  
  const box = new THREE.Box3().setFromObject(currentModel)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  
  let vertexCount = 0
  let faceCount = 0
  let materialCount = 0
  const materials = new Set()
  
  currentModel.traverse((child) => {
    if (child.isMesh) {
      if (child.geometry) {
        const geometry = child.geometry
        if (geometry.attributes.position) {
          vertexCount += geometry.attributes.position.count
        }
        if (geometry.index) {
          faceCount += geometry.index.count / 3
        } else if (geometry.attributes.position) {
          faceCount += geometry.attributes.position.count / 3
        }
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(mat => materials.add(mat.name || mat.type))
        } else {
          materials.add(child.material.name || child.material.type)
        }
      }
    }
  })
  
  materialCount = materials.size
  
  const info = {
    '模型尺寸': {
      '宽度 (X)': size.x.toFixed(3),
      '高度 (Y)': size.y.toFixed(3),
      '深度 (Z)': size.z.toFixed(3)
    },
    '模型中心': {
      'X': center.x.toFixed(3),
      'Y': center.y.toFixed(3),
      'Z': center.z.toFixed(3)
    },
    '几何信息': {
      '顶点数': vertexCount,
      '面数': Math.round(faceCount),
      '材质数': materialCount
    },
    '当前变换': {
      '缩放': modelScale.value,
      '旋转': `(${modelRotationX.value}°, ${modelRotationY.value}°, ${modelRotationZ.value}°)`,
      '位置': `(${modelPositionX.value}, ${modelPositionY.value}, ${modelPositionZ.value})`
    }
  }
  
  console.log('模型信息:', info)
  ElMessage.success('模型信息已输出到控制台')
  
  // 也可以显示在弹窗中
  const infoText = JSON.stringify(info, null, 2)
  ElMessage({
    message: '模型信息已复制到剪贴板',
    type: 'success',
    duration: 2000
  })
  
  // 复制到剪贴板
  navigator.clipboard.writeText(infoText).catch(() => {
    console.log('无法复制到剪贴板')
  })
}

// 组件挂载
onMounted(() => {
  initThreeJS()
  // 默认不加载模型
})

// 组件卸载
onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
  if (renderer) {
    renderer.dispose()
  }
})
</script>

<style scoped>
.glb-viewer {
  display: flex;
  height: 100%;
  background: #f5f5f5;
}

.control-panel {
  width: 280px;
  padding: 20px;
  background: white;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
}

.model-structure-panel {
  width: 320px;
  padding: 20px;
  background: white;
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  border-left: 1px solid #e4e7ed;
}

.control-card {
  margin-bottom: 20px;
}

.card-header {
  font-weight: bold;
  font-size: 16px;
}

.control-group {
  margin-bottom: 20px;
}

.slider-group {
  margin-bottom: 15px;
  position: relative;
}

.slider-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.slider-group .el-slider {
  margin-bottom: 5px;
}

.value-display {
  position: absolute;
  right: 0;
  top: 0;
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 4px;
  min-width: 40px;
  text-align: center;
}

.canvas-container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.canvas-container canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.placeholder {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.loading-overlay p {
  margin-top: 20px;
  font-size: 16px;
  color: #409eff;
}

.helper-buttons {
  width: 100%;
}

.helper-buttons .el-button {
  flex: 1;
}

.quick-actions {
  width: 100%;
  margin-bottom: 10px;
}

.quick-actions .el-button {
  flex: 1;
  font-size: 12px;
}

@media (max-width: 1200px) {
  .glb-viewer {
    flex-direction: column;
  }
  
  .control-panel,
  .model-structure-panel {
    width: 100%;
    height: auto;
    max-height: 300px;
    display: flex;
    overflow-x: auto;
  }
  
  .control-panel .control-card,
  .model-structure-panel .control-card {
    min-width: 300px;
    margin-right: 20px;
  }
  
  .canvas-container {
    height: calc(100vh - 360px);
  }
}

/* 层级结构样式 */
.hierarchy-container {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fafafa;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.hierarchy-controls {
  padding: 8px 10px;
  border-bottom: 1px solid #e4e7ed;
  background: #f8f9fa;
  border-radius: 6px 6px 0 0;
}

.hierarchy-tree {
  padding: 8px;
}

.hierarchy-node {
  display: flex;
  align-items: center;
  padding: 6px 4px;
  font-size: 12px;
  line-height: 1.4;
  border-bottom: 1px solid #f0f0f0;
  border-radius: 4px;
  margin-bottom: 2px;
}

.hierarchy-node:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.expand-toggle {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin-right: 4px;
  color: #909399;
}

.expand-toggle:hover {
  color: #409eff;
}

.expand-placeholder {
  width: 16px;
  margin-right: 4px;
}

.node-icon {
  margin-right: 6px;
  color: #606266;
  display: flex;
  align-items: center;
  justify-content: center;
}

.node-type {
  background: #409eff;
  color: white;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 500;
  margin-right: 8px;
  min-width: 45px;
  text-align: center;
  white-space: nowrap;
}

.hierarchy-node.level-0 .node-type {
  background: #e6a23c;
}

.hierarchy-node.level-1 .node-type {
  background: #67c23a;
}

.hierarchy-node.level-2 .node-type {
  background: #409eff;
}

.hierarchy-node.level-3 .node-type {
  background: #909399;
}

.node-name {
  font-weight: 500;
  color: #303133;
  margin-right: 8px;
}

.node-info {
  color: #909399;
  font-size: 11px;
}

.hierarchy-node:hover {
  background: #f0f9ff;
  transform: translateX(2px);
}

.hierarchy-node.selected {
  background: #e6f7ff;
  border-left: 3px solid #409eff;
  box-shadow: 0 1px 3px rgba(64, 158, 255, 0.2);
}

.hierarchy-node {
  cursor: pointer;
  transition: all 0.2s ease;
}

/* 模型结构面板样式 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.model-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  background: #f8f9fa;
  border-radius: 4px;
  font-size: 12px;
}

.info-label {
  color: #606266;
  font-weight: 500;
}

.info-value {
  color: #303133;
  font-weight: bold;
}

.node-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.node-actions .el-button {
  flex: 1;
  min-width: 80px;
}

@media (max-width: 768px) {
  .control-panel,
  .model-structure-panel {
    padding: 10px;
  }
  
  .model-structure-panel {
    width: 300px;
  }
  
  .slider-group {
    margin-bottom: 20px;
  }
  
  .value-display {
    position: static;
    display: inline-block;
    margin-left: 10px;
  }
  
  .hierarchy-container,
  .hierarchy-container-detailed {
    max-height: 200px;
  }
  
  .node-type,
  .node-type-badge {
    min-width: 40px;
    font-size: 9px;
  }
  
  .model-info {
    grid-template-columns: 1fr;
  }
  
  .node-actions {
    flex-direction: column;
  }
  
  .node-actions .el-button {
  width: 100%;
}

/* 标记点预览样式 */
.marker-preview {
  margin: 10px 0;
  padding: 10px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #f8f9fa;
  text-align: center;
}

.marker-img {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin-bottom: 8px;
}

.marker-uuid {
  font-size: 12px;
  color: #909399;
  margin: 0;
  word-break: break-all;
}

/* 标记点列表样式 */
.marker-list {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fafafa;
}

.marker-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border-bottom: 1px solid #e4e7ed;
  cursor: pointer;
  transition: all 0.2s ease;
}

.marker-item:last-child {
  border-bottom: none;
}

.marker-item:hover {
  background: #f0f9ff;
  transform: translateX(2px);
}

.marker-item.selected {
  background: #e6f7ff;
  border-left: 3px solid #409eff;
  box-shadow: 0 1px 3px rgba(64, 158, 255, 0.2);
}

.marker-thumbnail {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  margin-right: 12px;
  object-fit: cover;
  border: 1px solid #e4e7ed;
}

.marker-details {
  flex: 1;
  min-width: 0;
}

.marker-id {
  font-size: 12px;
  color: #606266;
  font-weight: 500;
  margin-bottom: 4px;
  word-break: break-all;
}

.marker-coordinates {
  font-size: 11px;
  color: #909399;
  font-family: monospace;
}

.marker-actions {
  display: flex;
  gap: 4px;
  margin-left: 8px;
}

.marker-actions .el-button {
  padding: 4px 8px;
  font-size: 12px;
}

/* 选中标记点控制样式 */
.selected-marker-control {
  border: 1px solid #409eff;
  border-radius: 6px;
  background: #f0f9ff;
}

.coordinate-input-group {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.coordinate-input-group label {
  min-width: 20px;
  font-weight: 500;
  color: #606266;
}

.coordinate-input-group .el-input-number {
  flex: 1;
}

.coordinate-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.coordinate-actions .el-button {
  flex: 1;
}

/* 3D控制面板样式 */
.control-3d {
  padding: 16px;
}

.control-3d .slider-group {
  margin-bottom: 20px;
}

.control-3d .slider-group:last-child {
  margin-bottom: 0;
}

/* 坐标输入面板样式 */
.coordinate-input {
  padding: 16px;
}

/* 空状态样式 */
.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #909399;
}

.empty-state .el-icon {
  font-size: 48px;
  margin-bottom: 16px;
  color: #c0c4cc;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .marker-item {
    padding: 8px;
  }
  
  .marker-thumbnail {
    width: 32px;
    height: 32px;
    margin-right: 8px;
  }
  
  .marker-actions .el-button {
    padding: 2px 6px;
    font-size: 11px;
  }
  
  .coordinate-input-group {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
  }
  
  .coordinate-input-group label {
    min-width: auto;
  }
}
}
</style>