<script setup>
import { inchesToPx, snapInches } from '~/utils/pageMetrics'
import { WORD_PX_PER_IN } from '~/constants/wordBehavior'

const TAB_TITLE = {
  left: 'Left Tab',
  center: 'Center Tab',
  right: 'Right Tab',
  decimal: 'Decimal Tab',
  bar: 'Bar Tab'
}

const props = defineProps({
  lengthIn: { type: Number, required: true },
  startMargin: { type: Number, required: true },
  endMargin: { type: Number, required: true },
  zoom: { type: Number, required: true },
  vertical: { type: Boolean, default: false },
  editor: { type: Object, default: null },
  tick: { type: Number, default: 0 },
  tabType: { type: String, default: 'left' }
})

const emit = defineEmits(['update:margin', 'indent', 'tabs'])

const root = ref(null)
const drag = ref(null)
const live = ref(null)
const hint = ref('')
const hintPos = ref(0)

const size = computed(() => inchesToPx(props.lengthIn, props.zoom))
const start = computed(() => inchesToPx((live.value?.start ?? props.startMargin), props.zoom))
const finish = computed(() => size.value - inchesToPx((live.value?.end ?? props.endMargin), props.zoom))

const para = computed(() => {
  props.tick
  if (!props.editor) return { indent: 0, firstLine: 0, rightIndent: 0, tabStops: [] }
  const type = props.editor.isActive('heading') ? 'heading' : 'paragraph'
  const attrs = props.editor.getAttributes(type) || {}
  return {
    indent: Number(attrs.indent) || 0,
    firstLine: Number(attrs.firstLine) || 0,
    rightIndent: Number(attrs.rightIndent) || 0,
    tabStops: Array.isArray(attrs.tabStops) ? attrs.tabStops : []
  }
})

const leftIn = computed(() => live.value?.indent ?? para.value.indent)
const firstIn = computed(() => live.value?.firstLine ?? para.value.firstLine)
const rightIn = computed(() => live.value?.rightIndent ?? para.value.rightIndent)
const startIn = computed(() => live.value?.start ?? props.startMargin)
const endIn = computed(() => live.value?.end ?? props.endMargin)

const firstX = computed(() => inchesToPx(startIn.value + leftIn.value + firstIn.value, props.zoom))
const hangingX = computed(() => inchesToPx(startIn.value + leftIn.value, props.zoom))
const rightX = computed(() => inchesToPx(props.lengthIn - endIn.value - rightIn.value, props.zoom))

const ticks = computed(() => {
  const list = []
  const eights = Math.round(props.lengthIn * 8)
  const origin = props.startMargin
  for (let i = 0; i <= eights; i += 1) {
    const pageIn = i / 8
    const labelIn = Math.round((pageIn - origin) * 8) / 8
    const whole = Number.isInteger(labelIn)
    list.push({
      pos: inchesToPx(pageIn, props.zoom),
      label: whole && labelIn > 0 ? String(labelIn) : '',
      major: whole,
      half: i % 4 === 0 && i % 8 !== 0,
      quarter: i % 2 === 0 && i % 4 !== 0
    })
  }
  return list
})

function layoutInches(event) {
  const box = root.value?.getBoundingClientRect()
  if (!box) return 0
  if (props.vertical) {
    const visual = event.clientY - box.top
    const layout = box.height ? (visual * size.value) / box.height : visual
    return snapInches(layout / WORD_PX_PER_IN)
  }
  const visual = event.clientX - box.left
  const layout = box.width ? (visual * size.value) / box.width : visual
  return snapInches(layout / WORD_PX_PER_IN)
}

let indentFrame = 0

function emitIndent(preview) {
  const payload = {
    indent: live.value?.indent ?? para.value.indent,
    firstLine: live.value?.firstLine ?? para.value.firstLine,
    rightIndent: live.value?.rightIndent ?? para.value.rightIndent
  }
  if (!preview) {
    cancelAnimationFrame(indentFrame)
    emit('indent', payload, false)
    return
  }
  cancelAnimationFrame(indentFrame)
  indentFrame = requestAnimationFrame(() => emit('indent', payload, true))
}

function clampMargin(side, value) {
  const min = 0.25
  const maxSpan = props.lengthIn - 1
  if (side === 'start') return Math.min(Math.max(min, value), maxSpan - (live.value?.end ?? props.endMargin))
  return Math.min(Math.max(min, value), maxSpan - (live.value?.start ?? props.startMargin))
}

function setHint(inches, pos) {
  hint.value = `${Number(inches.toFixed(2))}"`
  hintPos.value = pos
}

function onPointerDown(event, kind, index) {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  const pageIn = layoutInches(event)
  drag.value = { kind, index, origin: pageIn }
  live.value = {
    start: props.startMargin,
    end: props.endMargin,
    indent: para.value.indent,
    firstLine: para.value.firstLine,
    rightIndent: para.value.rightIndent
  }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
}

function onPointerMove(event) {
  if (!drag.value || !live.value) return
  const pageIn = layoutInches(event)
  const kind = drag.value.kind
  if (kind === 'startMargin') {
    live.value.start = clampMargin('start', pageIn)
    setHint(live.value.start, inchesToPx(live.value.start, props.zoom))
  } else if (kind === 'endMargin') {
    live.value.end = clampMargin('end', props.lengthIn - pageIn)
    setHint(live.value.end, inchesToPx(props.lengthIn - live.value.end, props.zoom))
  } else if (kind === 'first') {
    live.value.firstLine = snapInches(pageIn - live.value.start - live.value.indent)
    setHint(live.value.indent + live.value.firstLine, inchesToPx(live.value.start + live.value.indent + live.value.firstLine, props.zoom))
    emitIndent(true)
  } else if (kind === 'hanging') {
    const firstAbs = live.value.start + live.value.indent + live.value.firstLine
    live.value.indent = snapInches(Math.max(0, pageIn - live.value.start))
    live.value.firstLine = snapInches(firstAbs - live.value.start - live.value.indent)
    setHint(live.value.indent, inchesToPx(live.value.start + live.value.indent, props.zoom))
    emitIndent(true)
  } else if (kind === 'left') {
    live.value.indent = snapInches(Math.max(0, pageIn - live.value.start))
    setHint(live.value.indent, inchesToPx(live.value.start + live.value.indent, props.zoom))
    emitIndent(true)
  } else if (kind === 'right') {
    live.value.rightIndent = snapInches(Math.max(0, props.lengthIn - live.value.end - pageIn))
    setHint(live.value.rightIndent, inchesToPx(props.lengthIn - live.value.end - live.value.rightIndent, props.zoom))
    emitIndent(true)
  } else if (kind === 'tab') {
    const pos = snapInches(pageIn - live.value.start)
    const stops = para.value.tabStops.map((stop, i) => i === drag.value.index ? { ...stop, pos } : stop)
    live.value.tabs = stops
    setHint(pos, inchesToPx(live.value.start + pos, props.zoom))
  }
}

function onPointerUp(event) {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  if (!drag.value) return
  const kind = drag.value.kind
  const pageIn = layoutInches(event)
  if (kind === 'startMargin' || kind === 'endMargin') {
    const startVal = live.value?.start ?? props.startMargin
    const endVal = live.value?.end ?? props.endMargin
    emit('update:margin', props.vertical
      ? { t: startVal, b: endVal }
      : { l: startVal, r: endVal })
  } else if (kind === 'first' || kind === 'hanging' || kind === 'left' || kind === 'right') {
    emitIndent(false)
  } else if (kind === 'tab') {
    const pos = snapInches(pageIn - (live.value?.start ?? props.startMargin))
    const box = root.value?.getBoundingClientRect()
    const off = props.vertical ? false : box && (event.clientY < box.top - 8 || event.clientY > box.bottom + 16)
    const stops = para.value.tabStops
      .map((stop, i) => (i === drag.value.index ? { ...stop, pos } : stop))
      .filter((stop, i) => !(off && i === drag.value.index) && stop.pos > 0 && stop.pos < props.lengthIn - props.startMargin - props.endMargin)
    emit('tabs', stops)
  }
  drag.value = null
  live.value = null
  hint.value = ''
}

function onTrackClick(event) {
  if (props.vertical || drag.value) return
  if (event.target !== event.currentTarget && event.target.closest('.mark, .handle, .tab')) return
  const pos = snapInches(layoutInches(event) - props.startMargin)
  if (pos <= 0.05 || pos >= props.lengthIn - props.startMargin - props.endMargin) return
  const exists = para.value.tabStops.some((stop) => Math.abs(stop.pos - pos) < 0.08)
  if (exists) return
  emit('tabs', [...para.value.tabStops, { pos, type: props.tabType }].sort((a, b) => a.pos - b.pos))
}

const shownTabs = computed(() => (live.value?.tabs || para.value.tabStops))

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
})
</script>

<template>
  <div
    ref="root"
    class="ruler"
    :class="{ vertical }"
    :style="vertical ? { height: size + 'px' } : { width: size + 'px' }"
    :title="vertical ? '' : 'Click to add a tab stop. Drag indent markers to change paragraph indents.'"
    @click.self="onTrackClick"
  >
    <span class="zone start" :style="vertical ? { height: start + 'px' } : { width: start + 'px' }" />
    <span
      class="zone end"
      :style="vertical
        ? { top: finish + 'px', height: (size - finish) + 'px' }
        : { left: finish + 'px', width: (size - finish) + 'px' }"
    />

    <span
      v-for="(tick, index) in ticks"
      :key="index"
      class="tick"
      :class="{ major: tick.major, half: tick.half, quarter: tick.quarter }"
      :style="vertical ? { top: tick.pos + 'px' } : { left: tick.pos + 'px' }"
    >
      <em v-if="tick.label">{{ tick.label }}</em>
    </span>

    <button
      type="button"
      class="handle start"
      :title="vertical ? 'Top Margin' : 'Left Margin'"
      :style="vertical ? { top: start + 'px' } : { left: start + 'px' }"
      @mousedown="onPointerDown($event, 'startMargin')"
    />
    <button
      type="button"
      class="handle end"
      :title="vertical ? 'Bottom Margin' : 'Right Margin'"
      :style="vertical ? { top: finish + 'px' } : { left: finish + 'px' }"
      @mousedown="onPointerDown($event, 'endMargin')"
    />

    <template v-if="!vertical">
      <button
        type="button"
        class="mark first"
        title="First Line Indent"
        :style="{ left: firstX + 'px' }"
        @pointerdown="onPointerDown($event, 'first')"
      />
      <button
        type="button"
        class="mark hanging"
        title="Hanging Indent"
        :style="{ left: hangingX + 'px' }"
        @pointerdown="onPointerDown($event, 'hanging')"
      />
      <button
        type="button"
        class="mark left"
        title="Left Indent"
        :style="{ left: hangingX + 'px' }"
        @pointerdown="onPointerDown($event, 'left')"
      />
      <button
        type="button"
        class="mark right"
        title="Right Indent"
        :style="{ left: rightX + 'px' }"
        @pointerdown="onPointerDown($event, 'right')"
      />
      <button
        v-for="(stop, index) in shownTabs"
        :key="`tab-${index}-${stop.pos}`"
        type="button"
        class="tab"
        :class="stop.type"
        :title="TAB_TITLE[stop.type] || 'Tab Stop'"
        :style="{ left: inchesToPx(startIn + stop.pos, zoom) + 'px' }"
        @mousedown="onPointerDown($event, 'tab', index)"
      />
    </template>

    <span
      v-if="hint && drag"
      class="readout"
      :style="vertical ? { top: hintPos + 'px' } : { left: hintPos + 'px' }"
    >
      {{ hint }}
    </span>

    <span
      v-if="hint && drag && !vertical"
      class="drop"
      :style="{ left: hintPos + 'px' }"
    />
  </div>
</template>

<style scoped>
.ruler {
  position: relative;
  background: #fff;
  overflow: visible;
  color: #605e5c;
  font: 10px 'Segoe UI', 'Source Sans 3', sans-serif;
  user-select: none;
}

.ruler:not(.vertical) {
  height: 22px;
  border-bottom: 1px solid #c8c6c4;
  cursor: default;
}

.ruler.vertical {
  width: 22px;
  border-right: 1px solid #c8c6c4;
}

.zone {
  position: absolute;
  background: #d2d0ce;
  pointer-events: none;
}

.ruler:not(.vertical) .zone {
  top: 0;
  bottom: 0;
  left: 0;
}

.ruler.vertical .zone {
  left: 0;
  right: 0;
  top: 0;
}

.tick {
  position: absolute;
  background: #8a8886;
  pointer-events: none;
}

/* Word: small centered marks every 1/8", longer at 1/2", numbers at each inch */
.ruler:not(.vertical) .tick {
  top: 50%;
  width: 1px;
  height: 2px;
  transform: translateY(-50%);
}

.ruler:not(.vertical) .tick.quarter {
  height: 3px;
}

.ruler:not(.vertical) .tick.half {
  height: 6px;
}

.ruler:not(.vertical) .tick.major {
  top: 0;
  bottom: 0;
  height: auto;
  transform: none;
  background: transparent;
}

.ruler.vertical .tick {
  left: 50%;
  height: 1px;
  width: 2px;
  transform: translateX(-50%);
}

.ruler.vertical .tick.quarter {
  width: 3px;
}

.ruler.vertical .tick.half {
  width: 6px;
}

.ruler.vertical .tick.major {
  left: 0;
  right: 0;
  width: auto;
  transform: none;
  background: transparent;
}

.major em {
  position: absolute;
  font-style: normal;
  color: #3b3a39;
  pointer-events: none;
}

.ruler:not(.vertical) .major em,
.ruler.vertical .major em {
  left: 50%;
  top: 50%;
  line-height: 1;
  transform: translate(-50%, -50%);
}

.handle {
  position: absolute;
  padding: 0;
  border: 0;
  background: transparent;
  z-index: 3;
  outline: none;
}

.handle:hover {
  background: rgba(24, 90, 189, 0.2);
}

.ruler:not(.vertical) .handle {
  top: 0;
  width: 8px;
  height: 8px;
  transform: translateX(-50%);
  cursor: ew-resize;
}

.ruler.vertical .handle {
  left: 0;
  width: 8px;
  height: 8px;
  transform: translateY(-50%);
  cursor: ns-resize;
}

.mark,
.tab {
  position: absolute;
  padding: 0;
  border: 0;
  background: transparent;
  z-index: 5;
  cursor: ew-resize;
  outline: none;
}

.mark:active,
.tab:active {
  cursor: grabbing;
}

.mark.first {
  top: 0;
  width: 18px;
  height: 12px;
  z-index: 7;
  transform: translateX(-50%);
}

.mark.first::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 1px;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 8px solid #44546a;
  transform: translateX(-50%);
}

.mark.hanging {
  top: 7px;
  width: 18px;
  height: 11px;
  z-index: 6;
  transform: translateX(-50%);
}

.mark.hanging::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 3px;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 7px solid #44546a;
  transform: translateX(-50%);
}

.mark.left {
  top: 15px;
  width: 16px;
  height: 7px;
  z-index: 8;
  background: #44546a;
  transform: translateX(-50%);
}

.mark.right {
  top: 8px;
  width: 18px;
  height: 14px;
  z-index: 7;
  transform: translateX(-50%);
}

.mark.right::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 2px;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 8px solid #44546a;
  transform: translateX(-50%);
}

.tab {
  top: 11px;
  width: 10px;
  height: 10px;
  transform: translateX(-50%);
}

.tab.left {
  background:
    linear-gradient(#44546a, #44546a) 1px 2px / 2px 8px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 8px / 7px 2px no-repeat;
}

.tab.center {
  background:
    linear-gradient(#44546a, #44546a) 4px 2px / 2px 8px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 8px / 8px 2px no-repeat;
}

.tab.right {
  background:
    linear-gradient(#44546a, #44546a) 7px 2px / 2px 8px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 8px / 8px 2px no-repeat;
}

.tab.decimal {
  background:
    linear-gradient(#44546a, #44546a) 4px 1px / 2px 7px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 7px / 8px 2px no-repeat,
    radial-gradient(circle at 8px 10px, #44546a 1.2px, transparent 1.3px);
}

.tab.bar {
  background: linear-gradient(#44546a, #44546a) 4px 0 / 2px 12px no-repeat;
}

.readout {
  position: absolute;
  z-index: 8;
  padding: 1px 5px;
  background: #fff;
  border: 1px solid #8a8886;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16);
  color: #242424;
  white-space: nowrap;
  pointer-events: none;
}

.ruler:not(.vertical) .readout {
  top: 24px;
  transform: translateX(-50%);
}

.ruler.vertical .readout {
  left: 24px;
  transform: translateY(-50%);
}

.drop {
  position: absolute;
  top: 22px;
  width: 0;
  height: 240px;
  border-left: 1px dotted #185abd;
  pointer-events: none;
  z-index: 4;
}
</style>
