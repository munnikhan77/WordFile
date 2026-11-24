<script setup>
import { HIGHLIGHT_COLORS, STANDARD_COLORS, THEME_COLORS, THEME_COLOR_NAMES, THEME_SHADE_NAMES } from '~/constants/word'

const props = defineProps({
  title: { type: String, default: 'Font Color' },
  icon: { type: String, default: 'colorA' },
  current: { type: String, default: '' },
  large: { type: Boolean, default: false },
  label: { type: String, default: '' },
  mode: { type: String, default: 'font' }
})

const emit = defineEmits(['pick'])

const recentStore = {
  font: [],
  highlight: [],
  theme: []
}

const open = ref(false)
const moreOpen = ref(false)
const custom = ref('#000000')
const recent = ref([])
const lastColor = ref(props.current || (props.mode === 'highlight' ? '#FFFF00' : '#FF0000'))
const root = ref(null)
const panel = ref(null)
const pos = ref({})

const isHighlight = computed(() => props.mode === 'highlight')
const automaticLabel = computed(() => (isHighlight.value || props.mode === 'theme' ? 'No Color' : 'Automatic'))

function themeTitle(rowIndex, colIndex) {
  const base = THEME_COLOR_NAMES[colIndex] || THEME_COLORS[rowIndex][colIndex]
  const shade = THEME_SHADE_NAMES[rowIndex]
  return shade ? `${base}, ${shade}` : base
}

function place() {
  const box = root.value?.getBoundingClientRect()
  if (!box) return
  const width = 268
  let left = box.left
  if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8)
  let top = box.bottom + 2
  if (top + 360 > window.innerHeight) top = Math.max(8, box.top - 360)
  pos.value = {
    position: 'fixed',
    top: `${top}px`,
    left: `${left}px`,
    zIndex: 4000
  }
}

function toggle() {
  open.value = !open.value
  moreOpen.value = false
  recent.value = [...(recentStore[props.mode] || [])]
  if (open.value) nextTick(place)
}

function close() {
  open.value = false
  moreOpen.value = false
}

function remember(color) {
  if (!color) return
  const key = props.mode
  recentStore[key] = [color, ...(recentStore[key] || []).filter((item) => item !== color)].slice(0, 10)
  recent.value = [...recentStore[key]]
  lastColor.value = color
}

function pick(color) {
  remember(color)
  emit('pick', color)
  close()
}

function clear() {
  emit('pick', '')
  close()
}

function applyLast() {
  pick(lastColor.value || (isHighlight.value ? '#FFFF00' : '#000000'))
}

watch(
  () => props.current,
  (value) => {
    if (value) lastColor.value = value
  }
)

function applyCustom() {
  const value = custom.value?.trim()
  if (!/^#([0-9a-fA-F]{6})$/.test(value)) return
  pick(value)
}

function onDoc(event) {
  if (root.value?.contains(event.target) || panel.value?.contains(event.target)) return
  close()
}

onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
</script>

<template>
  <div ref="root" class="wrap">
    <div class="trigger" :class="{ large, open }">
      <button type="button" class="face" :title="title" @click="applyLast">
        <span class="glyph">
          <FluentIcon :name="icon" :size="large ? 32 : 20" />
          <span class="bar" :style="{ background: lastColor || current || '#000000' }" />
        </span>
        <span v-if="label" class="caption">{{ label }}</span>
      </button>
      <button type="button" class="chev" :title="title" @click.stop="toggle">
        <FluentIcon name="chevron" :size="12" />
      </button>
    </div>

    <Teleport to="body">
      <div
        v-if="open"
        ref="panel"
        class="flyout"
        :style="pos"
        @mousedown.stop
        @click.stop
      >
        <button v-if="!moreOpen" type="button" class="auto" @click="clear">
          <span class="auto-swatch" :class="{ none: isHighlight || mode === 'theme' }" />
          {{ automaticLabel }}
        </button>

        <template v-if="!moreOpen && isHighlight">
          <p class="heading">Highlight Colors</p>
          <div class="hi-grid">
            <button
              v-for="item in HIGHLIGHT_COLORS"
              :key="item.color"
              type="button"
              class="swatch hi"
              :class="{ on: lastColor === item.color }"
              :style="{ background: item.color }"
              :title="item.name"
              @click="pick(item.color)"
            />
          </div>
        </template>

        <template v-if="!moreOpen && !isHighlight">
          <p class="heading">Theme Colors</p>
          <div v-for="(row, rowIndex) in THEME_COLORS" :key="rowIndex" class="row">
            <button
              v-for="(color, colIndex) in row"
              :key="color + colIndex"
              type="button"
              class="swatch"
              :class="{ on: lastColor === color }"
              :style="{ background: color }"
              :title="themeTitle(rowIndex, colIndex)"
              @click="pick(color)"
            />
          </div>
          <p class="heading">Standard Colors</p>
          <div class="row">
            <button
              v-for="item in STANDARD_COLORS"
              :key="item.color"
              type="button"
              class="swatch"
              :class="{ on: lastColor === item.color }"
              :style="{ background: item.color }"
              :title="item.name"
              @click="pick(item.color)"
            />
          </div>
        </template>

        <template v-if="!moreOpen && recent.length">
          <p class="heading">Recent Colors</p>
          <div class="row">
            <button
              v-for="color in recent"
              :key="color"
              type="button"
              class="swatch"
              :style="{ background: color }"
              :title="color"
              @click="pick(color)"
            />
          </div>
        </template>

        <button v-if="!moreOpen" type="button" class="more" @click="moreOpen = true">
          More Colors...
        </button>

        <div v-else class="custom">
          <p class="heading">Custom Color</p>
          <label class="chip">
            <input v-model="custom" type="color" />
            <span>Pick a color</span>
          </label>
          <label class="hex">
            Hex
            <input v-model="custom" type="text" maxlength="7" placeholder="#000000" />
          </label>
          <div class="actions">
            <button type="button" class="ok" @click="applyCustom">OK</button>
            <button type="button" @click="moreOpen = false">Cancel</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.wrap {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
}

.trigger {
  display: inline-flex;
  align-items: stretch;
  min-width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: 2px;
  color: #242424;
}

.trigger:hover,
.trigger.open {
  background: #c7e0f4;
  border-color: #92c1e9;
}

.trigger.large {
  min-width: 58px;
  height: 80px;
  flex-direction: column;
}

.face,
.chev {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 0 3px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.face {
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.chev {
  padding: 0 2px;
}

.glyph {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  line-height: 0;
}

.bar {
  display: block;
  width: 16px;
  height: 4px;
  margin-top: 1px;
  border: 1px solid rgba(0, 0, 0, 0.2);
}

.caption {
  max-width: 80px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  text-align: center;
  white-space: normal;
  line-height: 1.15;
}

.flyout {
  width: 268px;
  padding: 8px;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}

.heading {
  margin: 8px 0 4px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}

.row {
  display: flex;
  gap: 1px;
}

.hi-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
  padding: 2px 0 6px;
}

.swatch {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid #c8c6c4;
  background: #fff;
  cursor: pointer;
}

.swatch.hi {
  width: 100%;
  height: 26px;
}

.swatch:hover,
.swatch.on {
  outline: 1px solid #185abd;
  outline-offset: 1px;
  z-index: 1;
}

.auto,
.more,
.actions button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  background: transparent;
  color: #242424;
  text-align: left;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.auto:hover,
.more:hover,
.actions button:hover {
  background: #c7e0f4;
}

.auto-swatch {
  width: 24px;
  height: 16px;
  border: 1px solid #8a8886;
  background: #000;
}

.auto-swatch.none {
  background:
    linear-gradient(to top right, transparent calc(50% - 1px), #c00000 calc(50% - 1px), #c00000 calc(50% + 1px), transparent calc(50% + 1px)),
    #fff;
}

.more {
  margin-top: 6px;
  border-top: 1px solid #edebe9;
}

.custom {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chip {
  display: flex;
  align-items: center;
  gap: 8px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.chip input[type='color'] {
  width: 64px;
  height: 32px;
  padding: 0;
  border: 1px solid #c8c6c4;
  background: #fff;
  cursor: pointer;
}

.hex {
  display: flex;
  align-items: center;
  gap: 8px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.hex input {
  flex: 1;
  height: 24px;
  padding: 0 6px;
  border: 1px solid #8a8886;
  font: 12px Consolas, monospace;
}

.actions {
  display: flex;
  gap: 6px;
}

.actions button {
  width: auto;
  border: 1px solid #8a8886;
  background: #fff;
}

.ok {
  background: #c7e0f4 !important;
}
</style>
