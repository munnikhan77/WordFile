<script setup>
import { WORD_STYLES } from '~/constants/word'

defineProps({
  active: { type: String, default: 'normal' },
  customStyles: { type: Array, default: () => [] }
})

const emit = defineEmits(['apply'])

/** Word gallery: one row visible, ▲/▼ step rows, ▾ opens the full gallery. */
const rowsEl = ref(null)
const expanded = ref(false)
const canUp = ref(false)
const canDown = ref(false)

function syncArrows() {
  const el = rowsEl.value
  if (!el) return
  canUp.value = el.scrollTop > 1
  canDown.value = el.scrollTop + el.clientHeight < el.scrollHeight - 1
}

function step(dir) {
  const el = rowsEl.value
  if (!el) return
  el.scrollTop += dir * el.clientHeight
  requestAnimationFrame(syncArrows)
}

function pick(style) {
  expanded.value = false
  emit('apply', style)
}

let ro = null
onMounted(() => {
  syncArrows()
  ro = new ResizeObserver(syncArrows)
  if (rowsEl.value) ro.observe(rowsEl.value)
})
onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div class="gallery" :class="{ expanded }">
    <div ref="rowsEl" class="rows" @scroll="syncArrows">
    <button
      v-for="style in WORD_STYLES.filter((item) => item.id !== 'quote')"
      :key="style.id"
      type="button"
      class="card"
      :class="[style.id, { active: active === style.id }]"
      :title="style.label"
      @click="pick(style)"
    >
      <span class="sample">AaBbCcDd</span>
      <span class="name">{{ style.label }}</span>
    </button>
    <button
      v-for="style in customStyles"
      :key="style.id"
      type="button"
      class="card custom"
      :class="{ active: active === style.id }"
      :title="style.label"
      @click="pick(style)"
    >
      <span class="sample" :style="{ fontFamily: style.fontFamily, fontSize: '14px', color: style.color || '#000', fontStyle: style.italic ? 'italic' : 'normal', fontWeight: style.bold ? 700 : 400 }">AaBbCcDd</span>
      <span class="name">{{ style.label }}</span>
    </button>
    </div>
    <div class="arrows">
      <button type="button" title="Previous row" :disabled="!canUp" @click="step(-1)">&#9652;</button>
      <button type="button" title="Next row" :disabled="!canDown" @click="step(1)">&#9662;</button>
      <button type="button" class="more" title="More styles" @click="expanded = !expanded">&#9662;</button>
    </div>
  </div>
  <div v-if="expanded" class="scrim" @mousedown="expanded = false" />
</template>

<style scoped>
.gallery {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  height: 64px;
  border: 1px solid #c8c6c4;
  background: #fff;
}

.rows {
  display: flex;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
  height: 62px;
  overflow: hidden;
}

.gallery.expanded {
  z-index: 60;
}

.gallery.expanded .rows {
  position: absolute;
  top: -1px;
  left: -1px;
  right: 17px;
  height: auto;
  max-height: 260px;
  overflow-y: auto;
  border: 1px solid #c8c6c4;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.arrows {
  display: flex;
  flex-direction: column;
  flex: 0 0 16px;
  margin-left: auto;
  border-left: 1px solid #edeeef;
}

.arrows button {
  flex: 1;
  padding: 0;
  border: 0;
  background: #fff;
  color: #424242;
  font-size: 9px;
  line-height: 1;
  cursor: pointer;
}

.arrows button:hover:not(:disabled) {
  background: #deecf9;
}

.arrows button:disabled {
  color: #c8c6c4;
  cursor: default;
}

.arrows .more {
  border-top: 1px solid #edeeef;
  text-decoration: overline;
}

.scrim {
  position: fixed;
  inset: 0;
  z-index: 59;
}

.card {
  flex: 1 0 74px;
  max-width: 104px;
  height: 62px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 6px 2px 4px;
  border: 0;
  border-right: 1px solid #edeeef;
  background: #fff;
  cursor: pointer;
  overflow: hidden;
}

.card:hover,
.card.active {
  outline: 1px solid #2b579a;
  outline-offset: -1px;
  background: #deecf9;
}

.sample {
  font-family: Calibri, Carlito, sans-serif;
  font-size: 14px;
  line-height: 1;
  color: #000;
}

.heading1 .sample {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 18px;
  font-weight: 300;
  color: #2f5496;
}

.heading2 .sample {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 16px;
  font-weight: 300;
  color: #2f5496;
}

.heading3 .sample {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 14px;
  font-weight: 300;
  color: #1f3763;
}

.title .sample {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 22px;
  font-weight: 300;
}

.subtitle .sample {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 13px;
  font-weight: 300;
  color: #5a5a5a;
}

.name {
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
  white-space: nowrap;
}
</style>
