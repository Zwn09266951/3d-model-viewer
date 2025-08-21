<template>
  <div class="glb-viewer">
    <!-- 浮动控制按钮 -->
    <div class="floating-controls">
      <el-button 
        type="primary" 
        circle 
        @click="showControlPanel = true"
        class="control-btn"
        title="模型控制"
      >
        <el-icon><Setting /></el-icon>
      </el-button>
      <el-button 
        v-if="modelLoaded"
        type="success" 
        circle 
        @click="showStructurePanel = true"
        class="structure-btn"
        title="模型结构"
      >
        <el-icon><List /></el-icon>
      </el-button>
      <el-button 
        v-if="modelLoaded && selectedNode"
        type="info" 
        circle 
        @click="showInfoPanel = true"
        class="info-btn"
        title="节点信息"
      >
        <el-icon><Document /></el-icon>
      </el-button>
    </div>

    <!-- 控制面板弹窗 -->
    <el-dialog 
      v-model="showControlPanel" 
      title="模型控制" 
      width="400px"
      :modal="false"
      draggable
      class="control-dialog"
    >
      <div class="dialog-content">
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
            <el-slider v-model="minDistance" :min="0.01" :max="10" :step="0.01" @change="updateCameraLimits" />
          </div>
          <div class="slider-group">
            <label>最大距离:</label>
            <el-slider v-model="maxDistance" :min="0.01" :max="10" :step="0.01" @change="updateCameraLimits" />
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
    </el-dialog>
    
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
    
    <!-- 模型结构弹窗 -->
    <el-dialog 
      v-model="showStructurePanel" 
      title="模型结构" 
      width="450px"
      :modal="false"
      draggable
      class="structure-dialog"
    >
      <div class="dialog-content">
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
                   :class="['hierarchy-node', 'level-' + node.level, selectedNode && selectedNode.uuid === node.uuid ? 'selected' : '']"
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
    </el-dialog>
    
    <!-- 节点信息面板弹窗 -->
    <el-dialog 
      v-model="showInfoPanel" 
      title="节点信息" 
      width="400px"
      :modal="false"
      draggable
      class="info-dialog"
    >
      <div class="dialog-content">
        <el-card class="control-card">
          <template #header>
            <div class="card-header">
              <span>{{ selectedNodeInfo.name || '节点信息' }}</span>
              <el-tag v-if="selectedNodeInfo.type" type="info" size="small">{{ selectedNodeInfo.type }}</el-tag>
            </div>
          </template>
          
          <!-- 基本信息 -->
          <div class="control-group">
            <el-divider content-position="left">基本信息</el-divider>
            <div class="node-basic-info">
              <div class="info-item">
                <span class="info-label">节点名称:</span>
                <span class="info-value">{{ selectedNodeInfo.name || '未命名' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">节点类型:</span>
                <span class="info-value">{{ selectedNodeInfo.type || 'Unknown' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">UUID:</span>
                <span class="info-value uuid-text">{{ selectedNodeInfo.uuid || 'N/A' }}</span>
              </div>
            </div>
          </div>
          
          <!-- 建筑信息 -->
          <div class="control-group" v-if="selectedNodeInfo.buildingInfo">
            <el-divider content-position="left">建筑信息</el-divider>
            <div class="building-info">
              <div class="info-item">
                <span class="info-label">建筑类型:</span>
                <span class="info-value">{{ selectedNodeInfo.buildingInfo.type }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">建筑面积:</span>
                <span class="info-value">{{ selectedNodeInfo.buildingInfo.area }} m²</span>
              </div>
              <div class="info-item">
                <span class="info-label">建筑高度:</span>
                <span class="info-value">{{ selectedNodeInfo.buildingInfo.height }} m</span>
              </div>
              <div class="info-item">
                <span class="info-label">建造年份:</span>
                <span class="info-value">{{ selectedNodeInfo.buildingInfo.year }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">使用状态:</span>
                <el-tag :type="selectedNodeInfo.buildingInfo.status === '正常' ? 'success' : 'warning'" size="small">
                  {{ selectedNodeInfo.buildingInfo.status }}
                </el-tag>
              </div>
            </div>
          </div>
          
          <!-- 技术参数 -->
          <div class="control-group" v-if="selectedNodeInfo.technicalInfo">
            <el-divider content-position="left">技术参数</el-divider>
            <div class="technical-info">
              <div class="info-item">
                <span class="info-label">材质:</span>
                <span class="info-value">{{ selectedNodeInfo.technicalInfo.material }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">顶点数:</span>
                <span class="info-value">{{ selectedNodeInfo.technicalInfo.vertices }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">面数:</span>
                <span class="info-value">{{ selectedNodeInfo.technicalInfo.faces }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">纹理:</span>
                <span class="info-value">{{ selectedNodeInfo.technicalInfo.texture || '无' }}</span>
              </div>
            </div>
          </div>
          
          <!-- 位置信息 -->
          <div class="control-group" v-if="selectedNodeInfo.position">
            <el-divider content-position="left">位置信息</el-divider>
            <div class="position-info">
              <div class="info-item">
                <span class="info-label">X坐标:</span>
                <span class="info-value">{{ selectedNodeInfo.position.x.toFixed(3) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Y坐标:</span>
                <span class="info-value">{{ selectedNodeInfo.position.y.toFixed(3) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Z坐标:</span>
                <span class="info-value">{{ selectedNodeInfo.position.z.toFixed(3) }}</span>
              </div>
            </div>
          </div>
          
          <!-- 视角控制 -->
          <div class="control-group">
            <el-divider content-position="left">视角控制</el-divider>
            <div class="view-controls">
              <!-- 快速视角按钮 -->
              <div class="quick-view-buttons">
                <el-button-group size="small">
                  <el-button @click="setViewAngle('front')" type="info">前视图</el-button>
                  <el-button @click="setViewAngle('back')" type="info">后视图</el-button>
                  <el-button @click="setViewAngle('left')" type="info">左视图</el-button>
                  <el-button @click="setViewAngle('right')" type="info">右视图</el-button>
                </el-button-group>
              </div>
              <div class="quick-view-buttons" style="margin-top: 8px;">
                <el-button-group size="small">
                  <el-button @click="setViewAngle('top')" type="info">俯视图</el-button>
                  <el-button @click="setViewAngle('bottom')" type="info">仰视图</el-button>
                  <el-button @click="setViewAngle('iso')" type="warning">等轴视图</el-button>
                  <el-button @click="resetCameraView" type="success">重置视角</el-button>
                </el-button-group>
              </div>
              
              <!-- 相机距离控制 -->
              <div class="camera-distance-control" style="margin-top: 12px;">
                <label>相机距离:</label>
                <el-slider 
                  v-model="cameraDistance" 
                  :min="5" 
                  :max="50" 
                  :step="0.5"
                  @input="updateCameraDistance"
                  show-input
                  input-size="small"
                />
              </div>
            </div>
          </div>
          
          <!-- 操作按钮 -->
          <div class="control-group">
            <el-divider content-position="left">操作</el-divider>
            <div class="info-actions">
              <el-button type="primary" size="small" @click="highlightSelectedNode">
                <el-icon><View /></el-icon>
                高亮节点
              </el-button>
              <el-button type="success" size="small" @click="focusOnSelectedNode">
                <el-icon><Aim /></el-icon>
                聚焦节点
              </el-button>
            </div>
          </div>
        </el-card>
      </div>
    </el-dialog>
    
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
  Delete,
  Setting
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
const minDistance = ref(0.01)
const maxDistance = ref(10)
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
const currentNodeMarker = ref(null) // 当前节点的标记点

// 模型操作控制
const modelScale = ref(1)
const modelRotationX = ref(0)
const modelRotationY = ref(0)
const modelRotationZ = ref(0)
const modelPositionX = ref(0)
const modelPositionY = ref(0)
const modelPositionZ = ref(0)
const showAxesHelper = ref(false)

// 弹窗控制
const showControlPanel = ref(false)
const showStructurePanel = ref(false)
const showInfoPanel = ref(false)

// 节点信息数据
const selectedNodeInfo = ref({})

// 相机距离控制
const cameraDistance = ref(20)

// 模拟建筑数据生成函数
const generateBuildingInfo = (node) => {
  const buildingTypes = ['住宅楼', '办公楼', '商业建筑', '工业厂房', '公共设施', '停车场', '绿化区域']
  const materials = ['混凝土', '钢结构', '砖混结构', '木结构', '玻璃幕墙']
  const statuses = ['正常', '维修中', '待改造']
  
  return {
    type: buildingTypes[Math.floor(Math.random() * buildingTypes.length)],
    area: Math.floor(Math.random() * 5000) + 100, // 100-5100 m²
    height: Math.floor(Math.random() * 50) + 5, // 5-55 m
    year: Math.floor(Math.random() * 30) + 1990, // 1990-2020
    status: statuses[Math.floor(Math.random() * statuses.length)],
    material: materials[Math.floor(Math.random() * materials.length)],
    vertices: Math.floor(Math.random() * 10000) + 100,
    faces: Math.floor(Math.random() * 8000) + 50,
    texture: Math.random() > 0.3 ? '标准纹理' : null
  }
}

// Three.js 对象
let scene, camera, renderer, controls
let ambientLight, directionalLight
// let gridHelper = null // 已移除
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
  controls.minDistance = 0.01
  controls.maxDistance = 10 // 支持大范围缩放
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
    
    // 调试线框已移除
    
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
  controls.minDistance = Math.max(0.01, distance * 0.01);
  controls.maxDistance = Math.min(10, distance * 2);
  
  console.log('Camera fitted - position:', camera.position, 'target:', controls.target);
  console.log('Controls - minDistance:', controls.minDistance, 'maxDistance:', controls.maxDistance);
}

// 格式化角度显示
const formatAngle = (val) => {
  return `${val}°`
}

// 重置相机限制
const resetCameraLimits = () => {
  minDistance.value = 0.01
  maxDistance.value = 10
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
  return new Promise((resolve, reject) => {
    // 创建材质
    const material = new THREE.SpriteMaterial({ 
      transparent: true,
      alphaTest: 0.1
    })
    
    // 创建精灵
    const sprite = new THREE.Sprite(material)
    sprite.position.copy(position)
    sprite.scale.set(0.5, 0.5, 1) // 调整标记大小
    
    // 保存标记信息
    const marker = {
      id: uuid,
      sprite: sprite,
      position: position.clone(),
      originalPosition: position.clone(), // 保存原始位置用于偏移计算
      imageUrl: imageUrl
    }
    
    // 创建纹理
    const textureLoader = new THREE.TextureLoader()
    const texture = textureLoader.load(
      imageUrl,
      // onLoad callback
      () => {
        console.log('Marker texture loaded successfully for:', uuid)
        // 设置纹理到材质
        material.map = texture
        material.needsUpdate = true
        
        // 添加到场景
        scene.add(sprite)
        
        // 只有在纹理加载成功后才添加到数组
        markers.value.push(marker)
        
        console.log('Marker added to scene and array:', uuid)
        console.log('Current markers count:', markers.value.length)
        
        // 纹理加载完成后强制渲染
        if (renderer) {
          renderer.render(scene, camera)
        }
        resolve(marker)
      },
      // onProgress callback
      undefined,
      // onError callback
      (error) => {
        console.error('Failed to load marker texture:', error)
        // 清理失败的精灵对象
        if (sprite.material) {
          sprite.material.dispose()
        }
        reject(error)
      }
    )
  })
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
  
  // 边界框更新已移除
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

// 边界框功能已完全移除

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
  
  // 生成节点信息
  const buildingInfo = generateBuildingInfo(node)
  const targetObject = findObjectByUuid(currentModel, node.uuid)
  
  selectedNodeInfo.value = {
    name: node.name || '未命名节点',
    type: node.type,
    uuid: node.uuid,
    buildingInfo: {
      type: buildingInfo.type,
      area: buildingInfo.area,
      height: buildingInfo.height,
      year: buildingInfo.year,
      status: buildingInfo.status
    },
    technicalInfo: {
      material: buildingInfo.material,
      vertices: buildingInfo.vertices,
      faces: buildingInfo.faces,
      texture: buildingInfo.texture
    },
    position: targetObject ? {
      x: targetObject.position.x,
      y: targetObject.position.y,
      z: targetObject.position.z
    } : { x: 0, y: 0, z: 0 }
  }
  
  // 自动打开信息面板
  showInfoPanel.value = true
  
  highlightSelectedNode()
}

// 高亮选中节点
let highlightedObject = null
const highlightSelectedNode = async () => {
  if (!selectedNode.value || !currentModel) {
    if (!selectedNode.value) {
      ElMessage.warning('请先选择一个节点')
    }
    return
  }
  
  // 清除之前的高亮
  clearHighlight()
  
  // 清除所有现有的标记点 - 更彻底的清理方式
  console.log('Before clearing markers, scene children:', scene.children.length)
  console.log('Markers array length:', markers.value.length)
  
  // 方法1：从markers数组中清理
  markers.value.forEach(marker => {
    if (marker.sprite) {
      console.log('Removing marker from array:', marker.id)
      scene.remove(marker.sprite)
      // 释放材质资源
      if (marker.sprite.material) {
        if (marker.sprite.material.map) {
          marker.sprite.material.map.dispose()
        }
        marker.sprite.material.dispose()
      }
    }
  })
  
  // 方法2：直接从场景中查找并移除所有精灵对象
  const spritesToRemove = []
  scene.traverse((child) => {
    if (child instanceof THREE.Sprite) {
      spritesToRemove.push(child)
    }
  })
  
  spritesToRemove.forEach(sprite => {
    console.log('Removing sprite from scene:', sprite.uuid)
    scene.remove(sprite)
    // 释放材质资源
    if (sprite.material) {
      if (sprite.material.map) {
        sprite.material.map.dispose()
      }
      sprite.material.dispose()
    }
  })
  
  // 清空标记点数组
  markers.value = []
  currentNodeMarker.value = null
  
  console.log('After clearing markers, scene children:', scene.children.length)
  console.log('Removed sprites count:', spritesToRemove.length)
  
  // 根据uuid找到对应的3D对象
  const targetObject = findObjectByUuid(currentModel, selectedNode.value.uuid)
  
  if (targetObject) {
    // 应用高亮效果
    applyHighlight(targetObject)
    
    // 移动镜头到节点附近
    focusCameraOnObject(targetObject)
    
    // 等待标记点创建完成后再渲染
    await addMarkerToSelectedNode(targetObject)
    
    // 强制刷新渲染器以确保新标记点显示
    if (renderer) {
      renderer.render(scene, camera)
    }
    
    ElMessage.success(`已高亮节点并添加标记: ${selectedNode.value.name || '未命名'}`)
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
      highlightMaterial.emissive.setHex(0xff0000)
    }
    // 设置基础颜色为红色以确保高亮效果
    if (highlightMaterial.color) {
      highlightMaterial.color.setHex(0xff0000)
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

// 将镜头聚焦到指定对象
const focusCameraOnObject = (object) => {
  if (!object || !camera || !controls) return
  
  // 计算对象的边界框
  const box = new THREE.Box3().setFromObject(object)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  
  // 计算合适的距离
  const maxDim = Math.max(size.x, size.y, size.z)
  const distance = maxDim * 2.5 // 调整这个倍数来控制距离
  
  // 获取当前相机方向
  const direction = new THREE.Vector3()
  camera.getWorldDirection(direction)
  
  // 计算新的相机位置
  const newPosition = center.clone().sub(direction.multiplyScalar(distance))
  
  // 平滑移动相机
  const startPosition = camera.position.clone()
  const startTarget = controls.target.clone()
  
  let progress = 0
  const duration = 1000 // 动画持续时间（毫秒）
  const startTime = Date.now()
  
  const animateCamera = () => {
    const elapsed = Date.now() - startTime
    progress = Math.min(elapsed / duration, 1)
    
    // 使用缓动函数
    const easeProgress = 1 - Math.pow(1 - progress, 3)
    
    // 插值相机位置
    camera.position.lerpVectors(startPosition, newPosition, easeProgress)
    
    // 插值控制器目标
    controls.target.lerpVectors(startTarget, center, easeProgress)
    
    controls.update()
    
    if (progress < 1) {
      requestAnimationFrame(animateCamera)
    }
  }
  
  animateCamera()
}

// 为选中的节点添加标记点
const addMarkerToSelectedNode = async (targetObject) => {
  if (!targetObject) return
  
  // 计算对象的边界框和中心点
  const box = new THREE.Box3().setFromObject(targetObject)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  
  // 计算标记点位置：节点顶端稍微上方
  const markerPosition = center.clone()
  markerPosition.y = box.max.y + Math.max(size.y * 0.1, 0.1) // 在顶端上方，至少0.1单位
  
  // 根据节点大小计算标记点大小
  const nodeSize = Math.max(size.x, size.y, size.z)
  const adaptiveScale = Math.min(Math.max(nodeSize * 0.3, 0.2), 2.0) // 限制在0.2-2.0之间
  
  // 创建显示节点名称的标记图片
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  canvas.width = 240
  canvas.height = 110
  
  // 获取节点名称
  const nodeName = selectedNode.value?.name || targetObject.name || '未命名节点'
  
  // 设置高质量渲染
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  
  // 设置字体 - 使用更大更粗的字体提高可读性
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  
  // 绘制外层阴影
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
  ctx.roundRect(12, 22, 216, 56, 14)
  ctx.fill()
  
  // 绘制主背景 - 使用更高对比度的渐变效果
  const gradient = ctx.createLinearGradient(0, 20, 0, 76)
  gradient.addColorStop(0, 'rgba(30, 41, 59, 0.98)')
  gradient.addColorStop(1, 'rgba(15, 23, 42, 0.98)')
  ctx.fillStyle = gradient
  ctx.roundRect(10, 20, 220, 56, 14)
  ctx.fill()
  
  // 绘制边框 - 使用更亮的蓝色高亮
  ctx.strokeStyle = '#3b82f6'
  ctx.lineWidth = 3
  ctx.roundRect(10, 20, 220, 56, 14)
  ctx.stroke()
  
  // 绘制文字外轮廓 - 增强对比度
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)'
  ctx.lineWidth = 4
  ctx.strokeText(nodeName, 120, 48)
  
  // 绘制文字阴影 - 更深的阴影
  ctx.fillStyle = 'rgba(0, 0, 0, 0.9)'
  ctx.fillText(nodeName, 122, 50)
  
  // 绘制主文字 - 使用更亮的白色
  ctx.fillStyle = '#ffffff'
  ctx.fillText(nodeName, 120, 48)
  
  // 绘制指示箭头 - 使用更鲜艳的颜色
  const arrowGradient = ctx.createLinearGradient(0, 76, 0, 95)
  arrowGradient.addColorStop(0, '#f56565')
  arrowGradient.addColorStop(1, '#e53e3e')
  ctx.fillStyle = arrowGradient
  ctx.beginPath()
  ctx.moveTo(120, 76)
  ctx.lineTo(108, 95)
  ctx.lineTo(132, 95)
  ctx.closePath()
  ctx.fill()
  
  // 箭头边框
  ctx.strokeStyle = '#c53030'
  ctx.lineWidth = 2
  ctx.stroke()
  
  const imageUrl = canvas.toDataURL('image/png')
  const uuid = 'node-marker-' + selectedNode.value?.uuid || Date.now()
  
  // 创建标记点
  const marker = await createMarker(markerPosition, imageUrl, uuid)
  
  // 应用自适应大小
  marker.sprite.scale.set(
    adaptiveScale,
    adaptiveScale,
    1
  )
  
  // 保存当前节点标记的引用
  currentNodeMarker.value = marker
}

// 聚焦到选中节点
const focusOnSelectedNode = () => {
  if (!selectedNode.value) {
    ElMessage.warning('请先选择一个节点')
    return
  }
  ElMessage.info(`聚焦到节点: ${selectedNode.value.name || '未命名'}`)
}

// 设置视角
const setViewAngle = (angle) => {
  if (!camera || !currentModel) {
    ElMessage.warning('相机或模型未初始化')
    return
  }
  
  // 获取模型边界框
  const box = new THREE.Box3().setFromObject(currentModel)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z)
  const distance = cameraDistance.value
  
  let position = new THREE.Vector3()
  
  switch (angle) {
    case 'front':
      position.set(center.x, center.y, center.z + distance)
      break
    case 'back':
      position.set(center.x, center.y, center.z - distance)
      break
    case 'left':
      position.set(center.x - distance, center.y, center.z)
      break
    case 'right':
      position.set(center.x + distance, center.y, center.z)
      break
    case 'top':
      position.set(center.x, center.y + distance, center.z)
      break
    case 'bottom':
      position.set(center.x, center.y - distance, center.z)
      break
    case 'iso':
      position.set(center.x + distance * 0.7, center.y + distance * 0.7, center.z + distance * 0.7)
      break
    default:
      return
  }
  
  // 平滑移动相机
  animateCamera(position, center)
  ElMessage.success(`已切换到${getViewAngleName(angle)}`)
}

// 获取视角名称
const getViewAngleName = (angle) => {
  const names = {
    'front': '前视图',
    'back': '后视图', 
    'left': '左视图',
    'right': '右视图',
    'top': '俯视图',
    'bottom': '仰视图',
    'iso': '等轴视图'
  }
  return names[angle] || '未知视图'
}

// 更新相机距离
const updateCameraDistance = (distance) => {
  if (!camera || !currentModel) return
  
  const box = new THREE.Box3().setFromObject(currentModel)
  const center = box.getCenter(new THREE.Vector3())
  
  // 保持当前视角方向，只调整距离
  const direction = camera.position.clone().sub(center).normalize()
  const newPosition = center.clone().add(direction.multiplyScalar(distance))
  
  animateCamera(newPosition, center)
}

// 重置相机视角
const resetCameraView = () => {
  if (!camera || !currentModel) {
    ElMessage.warning('相机或模型未初始化')
    return
  }
  
  // 重置到初始视角
  const box = new THREE.Box3().setFromObject(currentModel)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z)
  
  const distance = maxDim * 2
  cameraDistance.value = distance
  
  const position = new THREE.Vector3(
    center.x + distance * 0.7,
    center.y + distance * 0.7, 
    center.z + distance * 0.7
  )
  
  animateCamera(position, center)
  ElMessage.success('视角已重置')
}

// 相机动画
const animateCamera = (targetPosition, targetLookAt) => {
  if (!camera) return
  
  const startPosition = camera.position.clone()
  const startLookAt = new THREE.Vector3()
  camera.getWorldDirection(startLookAt)
  startLookAt.multiplyScalar(-1).add(camera.position)
  
  let progress = 0
  const duration = 1000 // 1秒动画
  const startTime = Date.now()
  
  const animate = () => {
    const elapsed = Date.now() - startTime
    progress = Math.min(elapsed / duration, 1)
    
    // 使用缓动函数
    const eased = 1 - Math.pow(1 - progress, 3)
    
    // 插值位置
    camera.position.lerpVectors(startPosition, targetPosition, eased)
    
    // 插值朝向
    const currentLookAt = new THREE.Vector3().lerpVectors(startLookAt, targetLookAt, eased)
    camera.lookAt(currentLookAt)
    
    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }
  
  animate()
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
  position: relative;
  height: 100%;
  background: #f5f5f5;
}

/* 浮动控制按钮 */
.floating-controls {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.control-btn,
.structure-btn {
  width: 50px;
  height: 50px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.control-btn:hover,
.structure-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
}

/* 弹窗样式 */
.control-dialog .el-dialog,
.structure-dialog .el-dialog {
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.dialog-content {
  max-height: 70vh;
  overflow-y: auto;
  padding: 0;
}

.dialog-content .control-card {
  margin: 0;
  border: none;
  box-shadow: none;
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
  width: 100%;
  height: 100%;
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

@media (max-width: 768px) {
  .floating-controls {
    top: 10px;
    left: 10px;
  }
  
  .control-btn,
  .structure-btn {
    width: 45px;
    height: 45px;
  }
  
  .control-dialog,
  .structure-dialog {
    width: 95% !important;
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

/* 移动端优化 */
@media (max-width: 480px) {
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

/* 信息面板样式 */
.info-panel {
  max-height: 70vh;
  overflow-y: auto;
}

.info-section {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #409eff;
}

.info-section:last-child {
  margin-bottom: 0;
}

.info-section h4 {
  margin: 0 0 12px 0;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #ebeef5;
}

.info-item:last-child {
  margin-bottom: 0;
  border-bottom: none;
}

.info-label {
  color: #606266;
  font-weight: 500;
  min-width: 80px;
}

.info-value {
  color: #303133;
  font-family: monospace;
  text-align: right;
  word-break: break-all;
}

.info-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}

.info-actions .el-button {
  flex: 1;
}

/* 视角控制样式 */
.view-controls {
  padding: 8px 0;
}

.quick-view-buttons {
  display: flex;
  justify-content: center;
}

.quick-view-buttons .el-button-group {
  width: 100%;
}

.quick-view-buttons .el-button {
  flex: 1;
  font-size: 12px;
  padding: 6px 4px;
}

.camera-distance-control {
  padding: 8px 0;
}

.camera-distance-control label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #606266;
  font-size: 14px;
}

.camera-distance-control .el-slider {
  margin: 0 8px;
}

/* 信息面板定位 */
.info-dialog {
  position: fixed !important;
  top: 20px !important;
  right: 20px !important;
  left: auto !important;
  margin: 0 !important;
  transform: none !important;
}

.info-dialog .el-dialog {
  margin: 0 !important;
  position: relative;
}

.info-dialog .el-dialog__header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 8px 8px 0 0;
}

.info-dialog .el-dialog__title {
  color: white;
  font-weight: 600;
}

.info-dialog .el-dialog__headerbtn .el-dialog__close {
  color: white;
}

.info-dialog .el-dialog__headerbtn .el-dialog__close:hover {
  color: #f0f0f0;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .quick-view-buttons .el-button {
    font-size: 11px;
    padding: 4px 2px;
  }
  
  .info-dialog {
    width: 95% !important;
    top: 10px !important;
    right: 10px !important;
    left: 10px !important;
  }
}

@media (max-width: 768px) {
  .info-dialog {
    width: 350px !important;
  }
}

@media (min-width: 1200px) {
  .info-dialog {
    width: 450px !important;
  }
}
</style>