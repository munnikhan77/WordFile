<script setup>
import { STOCK_3D_MODELS, model3dSvg, svgDataUrl } from '~/utils/insertGraphics'

/**
 * Insert › 3D Models. "Stock 3D Models" inserts shaded solids; "This Device" loads a .glb/.gltf
 * into an interactive viewer (drag to rotate like Word's 3D control) and inserts the current view.
 */
const props = defineProps({
  editor: { type: Object, default: null },
  source: { type: String, default: 'stock' }
})
const emit = defineEmits(['close'])

const COLORS = ['#4472C4', '#ED7D31', '#70AD47', '#FFC000', '#C00000', '#7030A0', '#7F7F7F']
const model = ref('cube')
const color = ref(COLORS[0])
const fileUrl = ref('')
const fileName = ref('')
const viewer = ref(null)
const loading = ref(false)
const error = ref('')
const fileInput = ref(null)

function thumb(id) {
  return svgDataUrl(model3dSvg(id, color.value, 96))
}

let viewerPromise = null
function loadViewer() {
  if (customElements.get('model-viewer')) return Promise.resolve()
  if (viewerPromise) return viewerPromise
  viewerPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.type = 'module'
    script.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js'
    script.onload = () => customElements.whenDefined('model-viewer').then(resolve)
    script.onerror = reject
    document.head.appendChild(script)
  })
  return viewerPromise
}

async function onFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  error.value = ''
  if (!/\.(glb|gltf)$/i.test(file.name)) {
    error.value = 'This file format is not supported. Use a .glb or .gltf 3D model.'
    return
  }
  loading.value = true
  try {
    await loadViewer()
    if (fileUrl.value) URL.revokeObjectURL(fileUrl.value)
    fileUrl.value = URL.createObjectURL(file)
    fileName.value = file.name
  } catch {
    error.value = 'The 3D viewer could not be loaded. Check your internet connection.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (props.source === 'device') nextTick(() => fileInput.value?.click())
})

onBeforeUnmount(() => {
  if (fileUrl.value) URL.revokeObjectURL(fileUrl.value)
})

async function insert() {
  const ed = props.editor
  if (!ed) return
  if (fileUrl.value && viewer.value?.toDataURL) {
    const src = viewer.value.toDataURL('image/png')
    ed.chain().focus().setImage({ src, width: 320, height: 240, alt: `3D Model: ${fileName.value}` }).run()
  } else {
    const src = svgDataUrl(model3dSvg(model.value, color.value, 240))
    ed.chain().focus().setImage({ src, width: 200, height: 200, alt: `3D Model: ${model.value}` }).run()
  }
  emit('close')
}
</script>

<template>
  <WordDialog title="Online 3D Models" :width="620" ok-text="Insert" @ok="insert" @cancel="emit('close')">
    <div class="bar">
      <button type="button" class="wd-btn" @click="fileInput?.click()">This Device...</button>
      <span v-if="fileName" class="file">{{ fileName }}</span>
      <input ref="fileInput" type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" hidden @change="onFile" />
    </div>
    <p v-if="error" class="err">{{ error }}</p>
    <p v-if="loading" class="hint">Loading 3D viewer…</p>

    <div v-if="fileUrl" class="viewer-wrap">
      <model-viewer
        ref="viewer"
        :src="fileUrl"
        camera-controls
        auto-rotate-delay="0"
        shadow-intensity="1"
        style="width: 100%; height: 320px; background: #fff"
      />
      <p class="hint">Drag to rotate the model. The current view is inserted.</p>
      <button type="button" class="wd-btn" @click="fileUrl = ''; fileName = ''">Back to stock models</button>
    </div>

    <template v-else>
      <p class="section">Stock 3D Models</p>
      <div class="grid">
        <button
          v-for="m in STOCK_3D_MODELS"
          :key="m.id"
          type="button"
          class="tile"
          :class="{ on: model === m.id }"
          :title="m.label"
          @click="model = m.id"
          @dblclick="model = m.id; insert()"
        >
          <img :src="thumb(m.id)" :alt="m.label" />
          <span>{{ m.label }}</span>
        </button>
      </div>
      <div class="colors">
        Color:
        <button
          v-for="c in COLORS"
          :key="c"
          type="button"
          class="swatch"
          :class="{ on: color === c }"
          :style="{ background: c }"
          :title="c"
          @click="color = c"
        />
      </div>
    </template>
  </WordDialog>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file {
  color: #616161;
}

.section {
  margin: 12px 0 6px;
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border: 1px solid #e1e1e1;
  background: #fff;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.tile img {
  width: 96px;
  height: 96px;
}

.tile:hover {
  background: #f3f2f1;
}

.tile.on {
  border-color: #185abd;
  background: #eff6fc;
}

.colors {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.swatch {
  width: 20px;
  height: 20px;
  border: 1px solid #c8c6c4;
  cursor: pointer;
}

.swatch.on {
  outline: 2px solid #242424;
  outline-offset: 1px;
}

.viewer-wrap {
  margin-top: 10px;
}

.hint {
  color: #616161;
}

.err {
  color: #a4262c;
}
</style>
