<script setup>
import { cropImage } from '~/utils/screenCapture'

/** Word Screen Clipping: the captured screen is shown faded; drag a rectangle to clip it. */
const props = defineProps({
  capture: { type: Object, required: true }
})
const emit = defineEmits(['done', 'cancel'])

const imgEl = ref(null)
const start = ref(null)
const rect = ref(null)

function point(event) {
  const box = imgEl.value.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(box.width, event.clientX - box.left)),
    y: Math.max(0, Math.min(box.height, event.clientY - box.top))
  }
}

function down(event) {
  start.value = point(event)
  rect.value = { ...start.value, w: 0, h: 0 }
}

function move(event) {
  if (!start.value) return
  const p = point(event)
  rect.value = {
    x: Math.min(p.x, start.value.x),
    y: Math.min(p.y, start.value.y),
    w: Math.abs(p.x - start.value.x),
    h: Math.abs(p.y - start.value.y)
  }
}

async function up() {
  if (!start.value) return
  start.value = null
  const r = rect.value
  if (!r || r.w < 4 || r.h < 4) {
    rect.value = null
    return
  }
  const box = imgEl.value.getBoundingClientRect()
  const sx = props.capture.width / box.width
  const sy = props.capture.height / box.height
  const natural = { x: r.x * sx, y: r.y * sy, w: r.w * sx, h: r.h * sy }
  const src = await cropImage(props.capture.src, natural)
  emit('done', { src, width: Math.round(natural.w), height: Math.round(natural.h) })
}

function onKey(event) {
  if (event.key === 'Escape') emit('cancel')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="clip" @mousemove="move" @mouseup="up">
      <div class="stage" @mousedown.prevent="down">
        <img ref="imgEl" :src="capture.src" alt="" draggable="false" />
        <div class="fade" />
        <div
          v-if="rect"
          class="sel"
          :style="{
            left: `${rect.x}px`,
            top: `${rect.y}px`,
            width: `${rect.w}px`,
            height: `${rect.h}px`,
            backgroundImage: `url(${capture.src})`,
            backgroundSize: `${imgEl?.getBoundingClientRect().width}px ${imgEl?.getBoundingClientRect().height}px`,
            backgroundPosition: `-${rect.x}px -${rect.y}px`
          }"
        />
      </div>
      <p class="tip">Drag to select the area to clip. Press Esc to cancel.</p>
    </div>
  </Teleport>
</template>

<style scoped>
.clip {
  position: fixed;
  inset: 0;
  z-index: 4000;
  display: grid;
  place-items: center;
  background: #111;
  cursor: crosshair;
  user-select: none;
}

.stage {
  position: relative;
  line-height: 0;
}

.stage img {
  max-width: 100vw;
  max-height: 100vh;
}

.fade {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.55);
}

.sel {
  position: absolute;
  outline: 1px solid #e81123;
  background-repeat: no-repeat;
}

.tip {
  position: fixed;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  padding: 6px 12px;
  background: #242424;
  color: #fff;
  font: 12px 'Segoe UI', sans-serif;
  line-height: 1.4;
}
</style>
