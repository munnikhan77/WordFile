<script setup>
import { pictureStyle } from '~/utils/pictureStyle'
import { NodeViewWrapper } from '@tiptap/vue-3'
import { copyImageOnly, pasteEditorClipboard } from '~/composables/useEditorClipboard'

const props = defineProps({
  node: { type: Object, required: true },
  selected: { type: Boolean, default: false },
  updateAttributes: { type: Function, required: true },
  editor: { type: Object, default: null },
  deleteNode: { type: Function, default: null },
  getPos: { type: Function, default: null }
})

const rootEl = ref(null)
const frameEl = ref(null)
const layoutOpen = ref(false)
const menu = ref(null)
const angleTip = ref(null)
const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

const rotateCursor =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath fill='white' stroke='black' stroke-width='1.4' d='M19.2 7.2a8 8 0 1 0 1.4 8'/%3E%3Cpath fill='black' d='M19.2 3.4v5.2h5.2z'/%3E%3C/svg%3E\") 12 12, grab"

const wraps = [
  { id: 'inline', label: 'In Line with Text', group: 'line' },
  { id: 'square', label: 'Square', group: 'wrap' },
  { id: 'tight', label: 'Tight', group: 'wrap' },
  { id: 'through', label: 'Through', group: 'wrap' },
  { id: 'topBottom', label: 'Top and Bottom', group: 'wrap' },
  { id: 'behind', label: 'Behind Text', group: 'wrap' },
  { id: 'inFront', label: 'In Front of Text', group: 'wrap' }
]

const attrs = computed(() => props.node.attrs || {})
const wrap = computed(() => attrs.value.wrap || 'inline')
const cropping = computed(() => Boolean(attrs.value.cropping) && props.selected)
const floating = computed(() => wrap.value !== 'inline')

const wrapStyle = computed(() => {
  const x = Number(attrs.value.offsetX) || 0
  const y = Number(attrs.value.offsetY) || 0
  const z = Number(attrs.value.zIndex) || 1
  const style = { zIndex: String(z) }
  if (wrap.value === 'behind' || wrap.value === 'inFront' || attrs.value.fixPosition) {
    style.left = `${x}px`
    style.top = `${y}px`
  } else if (floating.value) {
    style.left = `${x}px`
    style.top = `${y}px`
  }
  return style
})

const frameStyle = computed(() => {
  const rotate = Number(attrs.value.rotate) || 0
  return { transform: `rotate(${rotate}deg)` }
})

const imgStyle = computed(() => pictureStyle(attrs.value, { cropping: cropping.value }))

watch(() => props.selected, (value) => {
  if (!value) {
    layoutOpen.value = false
    menu.value = null
    if (attrs.value.cropping) props.updateAttributes({ cropping: false })
  }
})

function fitNatural() {
  const img = frameEl.value?.querySelector('img')
  if (!img?.naturalWidth) return
  const patch = {}
  if (!attrs.value.originalWidth) {
    patch.originalWidth = img.naturalWidth
    patch.originalHeight = img.naturalHeight
  }
  if (!attrs.value.width) {
    const maxW = 480
    const scale = Math.min(1, maxW / img.naturalWidth)
    patch.width = Math.round(img.naturalWidth * scale)
    patch.height = Math.round(img.naturalHeight * scale)
  }
  if (Object.keys(patch).length) props.updateAttributes(patch)
}

function localDelta(dx, dy) {
  const rad = -((Number(attrs.value.rotate) || 0) * Math.PI) / 180
  return {
    x: dx * Math.cos(rad) - dy * Math.sin(rad),
    y: dx * Math.sin(rad) + dy * Math.cos(rad)
  }
}

function startResize(handle, event) {
  if (cropping.value) return
  const startX = event.clientX
  const startY = event.clientY
  const startW = Number(attrs.value.width) || 200
  const startH = Number(attrs.value.height) || 150
  const ratio = startW / Math.max(startH, 1)

  function move(ev) {
    const delta = localDelta(ev.clientX - startX, ev.clientY - startY)
    let width = startW
    let height = startH
    if (handle.includes('e')) width = startW + delta.x
    if (handle.includes('w')) width = startW - delta.x
    if (handle.includes('s')) height = startH + delta.y
    if (handle.includes('n')) height = startH - delta.y
    if (handle === 'n' || handle === 's') width = height * ratio
    else height = width / ratio
    width = Math.max(48, Math.min(900, width))
    height = Math.max(36, width / ratio)
    props.updateAttributes({ width: Math.round(width), height: Math.round(height) })
  }

  function up() {
    window.removeEventListener('mousemove', move)
    window.removeEventListener('mouseup', up)
  }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
}

function startRotate(event) {
  const box = frameEl.value?.getBoundingClientRect()
  if (!box) return
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2
  const origin = Math.atan2(event.clientY - cy, event.clientX - cx)
  const start = Number(attrs.value.rotate) || 0

  function move(ev) {
    const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx)
    let next = start + ((angle - origin) * 180) / Math.PI
    if (ev.shiftKey) next = Math.round(next / 15) * 15
    next = Math.round(next)
    next = ((next % 360) + 360) % 360
    if (next > 180) next -= 360
    angleTip.value = next
    props.updateAttributes({ rotate: next })
  }

  function up() {
    angleTip.value = null
    window.removeEventListener('mousemove', move)
    window.removeEventListener('mouseup', up)
  }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
}

function startMove(event) {
  if (!props.selected || !floating.value || cropping.value) return
  if (event.button !== 0) return
  const startX = event.clientX
  const startY = event.clientY
  const startOffX = Number(attrs.value.offsetX) || 0
  const startOffY = Number(attrs.value.offsetY) || 0

  function move(ev) {
    props.updateAttributes({
      offsetX: Math.round(startOffX + ev.clientX - startX),
      offsetY: Math.round(startOffY + ev.clientY - startY)
    })
  }
  function up() {
    window.removeEventListener('mousemove', move)
    window.removeEventListener('mouseup', up)
  }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
}

function startCrop(handle, event) {
  const startX = event.clientX
  const startY = event.clientY
  const start = {
    t: Number(attrs.value.cropT) || 0,
    r: Number(attrs.value.cropR) || 0,
    b: Number(attrs.value.cropB) || 0,
    l: Number(attrs.value.cropL) || 0
  }
  const w = Number(attrs.value.width) || 200
  const h = Number(attrs.value.height) || 150

  function clamp(value, other) {
    return Math.max(0, Math.min(80 - other, value))
  }

  function move(ev) {
    const dx = ((ev.clientX - startX) / w) * 100
    const dy = ((ev.clientY - startY) / h) * 100
    const next = { ...start }
    if (handle.includes('n')) next.t = clamp(start.t + dy, start.b)
    if (handle.includes('s')) next.b = clamp(start.b - dy, start.t)
    if (handle.includes('w')) next.l = clamp(start.l + dx, start.r)
    if (handle.includes('e')) next.r = clamp(start.r - dx, start.l)
    props.updateAttributes({ cropT: next.t, cropR: next.r, cropB: next.b, cropL: next.l })
  }
  function up() {
    window.removeEventListener('mousemove', move)
    window.removeEventListener('mouseup', up)
  }
  window.addEventListener('mousemove', move)
  window.addEventListener('mouseup', up)
}

function setWrap(id) {
  layoutOpen.value = false
  const patch = { wrap: id }
  if (id === 'behind') patch.zIndex = 0
  else if (id === 'inFront') patch.zIndex = 6
  else patch.zIndex = 1
  if (id === 'inline') {
    patch.offsetX = 0
    patch.offsetY = 0
    patch.fixPosition = false
  } else if ((id === 'behind' || id === 'inFront') && wrap.value === 'inline') {
    const el = frameEl.value
    const parent = el?.closest?.('.word-prose')
    if (el && parent) {
      const er = el.getBoundingClientRect()
      const pr = parent.getBoundingClientRect()
      patch.offsetX = Math.round(er.left - pr.left)
      patch.offsetY = Math.round(er.top - pr.top)
    }
  } else if (wrap.value === 'inline') {
    patch.offsetX = 0
    patch.offsetY = 0
  }
  props.updateAttributes(patch)
}

function setFix(fix) {
  props.updateAttributes({ fixPosition: fix })
}

function onContext(event) {
  event.preventDefault()
  event.stopPropagation()
  menu.value = { x: event.clientX, y: event.clientY }
  layoutOpen.value = false
}

function pictureSnapshot() {
  const pos = typeof props.getPos === 'function' ? props.getPos() : null
  const from = typeof pos === 'number' ? pos : undefined
  return {
    image: { ...attrs.value, cropping: false },
    from,
    to: from != null ? from + 1 : undefined
  }
}

async function copyPicture() {
  menu.value = null
  await copyImageOnly(props.editor, pictureSnapshot().image)
}

async function cutPicture() {
  const snap = pictureSnapshot()
  menu.value = null
  await copyImageOnly(props.editor, snap.image)
  if (props.deleteNode) props.deleteNode()
  else props.editor?.chain().focus().deleteSelection().run()
}

async function pastePicture() {
  menu.value = null
  await pasteEditorClipboard(props.editor)
}

function rotateBy(deg) {
  const current = Number(attrs.value.rotate) || 0
  let next = current + deg
  next = ((next % 360) + 360) % 360
  if (next > 180) next -= 360
  props.updateAttributes({ rotate: next })
  menu.value = null
}

function flip(which) {
  if (which === 'h') props.updateAttributes({ flipH: !attrs.value.flipH })
  else props.updateAttributes({ flipV: !attrs.value.flipV })
  menu.value = null
}

function resetPicture() {
  props.updateAttributes({
    rotate: 0,
    flipH: false,
    flipV: false,
    wrap: 'inline',
    offsetX: 0,
    offsetY: 0,
    cropT: 0,
    cropR: 0,
    cropB: 0,
    cropL: 0,
    brightness: 0,
    contrast: 0,
    saturate: 100,
    borderWidth: 0,
    borderColor: null,
    shadow: false,
    cropping: false,
    zIndex: 1,
    width: attrs.value.originalWidth ? Math.min(480, attrs.value.originalWidth) : attrs.value.width,
    height: attrs.value.originalHeight
      ? Math.round((Math.min(480, attrs.value.originalWidth) / attrs.value.originalWidth) * attrs.value.originalHeight)
      : attrs.value.height
  })
  menu.value = null
}

function enableCrop() {
  props.updateAttributes({ cropping: true })
  menu.value = null
}

function onDocDown(event) {
  if (event.target?.closest?.('.picture-menu')) return
  const root = rootEl.value?.$el || rootEl.value
  if (root?.contains?.(event.target)) return
  layoutOpen.value = false
  menu.value = null
}

onMounted(() => document.addEventListener('mousedown', onDocDown))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocDown))
</script>

<template>
  <NodeViewWrapper
    ref="rootEl"
    as="div"
    class="word-image"
    :class="[`wrap-${wrap}`, { selected, cropping, floating }]"
    :style="wrapStyle"
    v-bind="wrap === 'inline' ? { 'data-drag-handle': '' } : {}"
    @mousedown="startMove"
    @contextmenu="onContext"
  >
    <div ref="frameEl" class="frame" :style="frameStyle">
      <img
        :src="node.attrs.src"
        :alt="node.attrs.alt || ''"
        :style="imgStyle"
        draggable="false"
        @load="fitNatural"
      />
      <span
        v-if="cropping"
        class="crop-veil"
        :style="{
          clipPath: `inset(${Number(node.attrs.cropT) || 0}% ${Number(node.attrs.cropR) || 0}% ${Number(node.attrs.cropB) || 0}% ${Number(node.attrs.cropL) || 0}%)`
        }"
      />
      <template v-if="selected && !cropping">
        <button
          type="button"
          class="rotate"
          title="Free rotate — drag left or right. Hold Shift for 15°."
          :style="{ cursor: rotateCursor }"
          @mousedown.stop.prevent="startRotate"
        />
        <span
          v-for="handle in handles"
          :key="handle"
          class="handle"
          :class="handle"
          @mousedown.stop.prevent="startResize(handle, $event)"
        />
      </template>
      <template v-if="cropping">
        <span
          v-for="handle in handles"
          :key="'c' + handle"
          class="crop-handle"
          :class="handle"
          @mousedown.stop.prevent="startCrop(handle, $event)"
        />
      </template>
    </div>

    <div v-if="selected" class="layout-anchor">
      <button type="button" class="layout" title="Layout Options" @mousedown.stop @click.stop="layoutOpen = !layoutOpen">
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <rect x="1.2" y="1.2" width="17.6" height="17.6" fill="#fff" stroke="#8a8886" />
          <path d="M3 5.2h5.2M3 8h5.2M3 11.2h14M3 14.2h14" stroke="#605e5c" stroke-width="1.15" />
          <rect x="9.2" y="4.1" width="7.2" height="5.6" fill="#c8c6c4" stroke="#605e5c" />
        </svg>
      </button>
      <div v-if="layoutOpen" class="layout-flyout" @mousedown.stop>
        <p class="fly-title">Layout Options</p>
        <p class="fly-label">In Line with Text</p>
        <div class="wrap-row">
          <button
            type="button"
            class="wrap-btn"
            :class="{ active: wrap === 'inline' }"
            title="In Line with Text"
            @click="setWrap('inline')"
          >
            <svg viewBox="0 0 32 28"><rect x="10" y="6" width="12" height="9" fill="#c8c6c4" stroke="#605e5c" /><path d="M4 8h5M4 11h5M23 8h5M23 11h5M4 18h24M4 21h24" stroke="#605e5c" stroke-width="1.2" /></svg>
          </button>
        </div>
        <p class="fly-label">With Text Wrapping</p>
        <div class="wrap-grid">
          <button v-for="item in wraps.filter((w) => w.group === 'wrap')" :key="item.id" type="button" class="wrap-btn" :class="{ active: wrap === item.id }" :title="item.label" @click="setWrap(item.id)">
            <svg v-if="item.id === 'square'" viewBox="0 0 32 28"><path d="M4 6h24M4 9h6M22 9h6M4 12h6M22 12h6M4 15h6M22 15h6M4 18h24M4 21h24" stroke="#605e5c" stroke-width="1.2" /><rect x="11" y="8" width="10" height="8" fill="#c8c6c4" stroke="#605e5c" /></svg>
            <svg v-else-if="item.id === 'tight'" viewBox="0 0 32 28"><path d="M4 6h24M4 9h8M20 9h8M4 12h7M21 12h7M4 15h8M20 15h8M4 18h24" stroke="#605e5c" stroke-width="1.2" /><rect x="12.5" y="8" width="7" height="8" fill="#c8c6c4" stroke="#605e5c" /></svg>
            <svg v-else-if="item.id === 'through'" viewBox="0 0 32 28"><path d="M4 6h24M4 9h24M4 12h8M20 12h8M4 15h24M4 18h24" stroke="#605e5c" stroke-width="1.2" /><rect x="12" y="10" width="8" height="6" fill="#c8c6c4" stroke="#605e5c" /></svg>
            <svg v-else-if="item.id === 'topBottom'" viewBox="0 0 32 28"><path d="M4 6h24M4 9h24M4 18h24M4 21h24" stroke="#605e5c" stroke-width="1.2" /><rect x="10" y="11" width="12" height="6" fill="#c8c6c4" stroke="#605e5c" /></svg>
            <svg v-else-if="item.id === 'behind'" viewBox="0 0 32 28"><rect x="8" y="6" width="16" height="12" fill="#d2d0ce" stroke="#8a8886" /><path d="M4 10h24M4 14h24M4 18h24" stroke="#605e5c" stroke-width="1.3" /></svg>
            <svg v-else viewBox="0 0 32 28"><path d="M4 6h24M4 9h24M4 18h24M4 21h24" stroke="#a19f9d" stroke-width="1.2" /><rect x="9" y="8" width="14" height="10" fill="#c8c6c4" stroke="#605e5c" /></svg>
          </button>
        </div>
        <label class="radio"><input type="radio" :checked="!node.attrs.fixPosition" @change="setFix(false)" /> Move with text</label>
        <label class="radio"><input type="radio" :checked="Boolean(node.attrs.fixPosition)" @change="setFix(true)" /> Fix position on page</label>
        <button type="button" class="see-more" @click="layoutOpen = false">See more...</button>
      </div>
    </div>

    <div v-if="angleTip != null" class="angle">Rotation: {{ angleTip }}°</div>

    <Teleport to="body">
    <div v-if="menu" class="picture-menu" :style="{ left: menu.x + 'px', top: menu.y + 'px' }" @mousedown.stop>
      <button type="button" @mousedown.prevent.stop="cutPicture">Cut</button>
      <button type="button" @mousedown.prevent.stop="copyPicture">Copy</button>
      <button type="button" @mousedown.prevent.stop="pastePicture">Paste</button>
      <hr />
      <button type="button" @click="setWrap('square')">Wrap Text</button>
      <button type="button" @click="rotateBy(90)">Rotate Right 90°</button>
      <button type="button" @click="rotateBy(-90)">Rotate Left 90°</button>
      <button type="button" @click="flip('h')">Flip Horizontal</button>
      <button type="button" @click="flip('v')">Flip Vertical</button>
      <hr />
      <button type="button" @click="enableCrop">Crop</button>
      <button type="button" @click="resetPicture">Reset Picture</button>
    </div>
    </Teleport>
  </NodeViewWrapper>
</template>

<style scoped>
.word-image {
  position: relative;
  display: block;
  width: max-content;
  max-width: 100%;
  margin: 8px 0;
  line-height: 0;
  overflow: visible;
}

.word-image.wrap-square,
.word-image.wrap-tight,
.word-image.wrap-through {
  float: left;
  margin: 8px 14px 8px 0;
}

.word-image.wrap-tight {
  margin: 4px 8px 4px 0;
}

.word-image.wrap-topBottom {
  display: block;
  margin: 10px auto;
}

.word-image.wrap-behind,
.word-image.wrap-inFront {
  position: absolute;
  margin: 0;
}

.word-image.wrap-behind {
  z-index: 0;
}

.word-image.wrap-inFront {
  z-index: 6;
}

.word-image.floating:not(.wrap-behind):not(.wrap-inFront) {
  position: relative;
  cursor: move;
}

.word-image.wrap-behind,
.word-image.wrap-inFront {
  cursor: move;
}

.frame {
  position: relative;
  display: block;
  width: max-content;
  transform-origin: center center;
}

.word-image.selected .frame {
  outline: 1px solid #2b579a;
}

.word-image.cropping .frame {
  outline: 1px dashed #000;
}

img {
  display: block;
  max-width: none;
  user-select: none;
  pointer-events: none;
}

.word-image.floating img {
  pointer-events: auto;
}

.handle,
.rotate,
.crop-handle,
.layout {
  pointer-events: auto;
}

.handle {
  position: absolute;
  z-index: 3;
  width: 8px;
  height: 8px;
  background: #fff;
  border: 1px solid #2b579a;
  box-sizing: border-box;
}

.nw { top: -5px; left: -5px; cursor: nwse-resize; }
.ne { top: -5px; right: -5px; cursor: nesw-resize; }
.sw { bottom: -5px; left: -5px; cursor: nesw-resize; }
.se { bottom: -5px; right: -5px; cursor: nwse-resize; }
.n { top: -5px; left: 50%; margin-left: -4px; cursor: ns-resize; }
.s { bottom: -5px; left: 50%; margin-left: -4px; cursor: ns-resize; }
.w { left: -5px; top: 50%; margin-top: -4px; cursor: ew-resize; }
.e { right: -5px; top: 50%; margin-top: -4px; cursor: ew-resize; }

.rotate {
  position: absolute;
  top: -28px;
  left: 50%;
  z-index: 4;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  padding: 0;
  border: 1.5px solid #2b579a;
  border-radius: 50%;
  background: #fff;
}

.rotate::after {
  content: '';
  position: absolute;
  top: 12px;
  left: 4.5px;
  width: 1px;
  height: 14px;
  background: #2b579a;
}

.layout-anchor {
  position: absolute;
  top: 0;
  left: 100%;
  z-index: 6;
  margin-left: 8px;
}

.layout {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid #c8c6c4;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  cursor: pointer;
}

.layout:hover {
  background: #deecf9;
  border-color: #2b579a;
}

.layout-flyout {
  position: absolute;
  top: 0;
  left: 34px;
  width: 220px;
  padding: 8px 10px 6px;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
  line-height: 1.3;
}

.fly-title {
  margin: 0 0 8px;
  font: 600 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.fly-label {
  margin: 8px 0 4px;
  color: #616161;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.wrap-row,
.wrap-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.wrap-btn {
  width: 44px;
  height: 40px;
  padding: 2px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.wrap-btn svg {
  width: 100%;
  height: 100%;
}

.wrap-btn:hover,
.wrap-btn.active {
  border-color: #2b579a;
  background: #deecf9;
}

.radio {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 6px 0 0;
  color: #242424;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.see-more {
  display: block;
  margin-top: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: #2b579a;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.angle {
  position: absolute;
  top: -52px;
  left: 50%;
  z-index: 8;
  padding: 3px 8px;
  border: 1px solid #c8c6c4;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  color: #242424;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  transform: translateX(-50%);
  white-space: nowrap;
  line-height: 1.3;
}

.crop-veil {
  position: absolute;
  inset: 0;
  box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.45);
  pointer-events: none;
}

.crop-handle {
  position: absolute;
  z-index: 4;
  background: #000;
}

.crop-handle.n,
.crop-handle.s {
  left: 50%;
  width: 22px;
  height: 6px;
  margin-left: -11px;
  cursor: ns-resize;
}

.crop-handle.e,
.crop-handle.w {
  top: 50%;
  width: 6px;
  height: 22px;
  margin-top: -11px;
  cursor: ew-resize;
}

.crop-handle.n { top: -3px; }
.crop-handle.s { bottom: -3px; }
.crop-handle.w { left: -3px; }
.crop-handle.e { right: -3px; }

.crop-handle.nw,
.crop-handle.ne,
.crop-handle.sw,
.crop-handle.se {
  width: 14px;
  height: 14px;
  background: transparent;
}

.crop-handle.nw { top: -3px; left: -3px; box-shadow: inset 5px 0 0 #000, inset 0 5px 0 #000; cursor: nwse-resize; }
.crop-handle.ne { top: -3px; right: -3px; box-shadow: inset -5px 0 0 #000, inset 0 5px 0 #000; cursor: nesw-resize; }
.crop-handle.sw { bottom: -3px; left: -3px; box-shadow: inset 5px 0 0 #000, inset 0 -5px 0 #000; cursor: nesw-resize; }
.crop-handle.se { bottom: -3px; right: -3px; box-shadow: inset -5px 0 0 #000, inset 0 -5px 0 #000; cursor: nwse-resize; }
</style>

<style>
.picture-menu {
  position: fixed;
  z-index: 4000;
  min-width: 196px;
  padding: 4px 0;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
}

.picture-menu button {
  display: block;
  width: 100%;
  padding: 6px 16px;
  border: 0;
  background: transparent;
  color: #242424;
  text-align: left;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.picture-menu button:hover {
  background: #c7e0f4;
}

.picture-menu hr {
  margin: 4px 0;
  border: 0;
  border-top: 1px solid #e1dfdd;
}
</style>
