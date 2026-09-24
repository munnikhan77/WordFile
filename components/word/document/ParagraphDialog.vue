<script setup>
/**
 * Word ▸ Paragraph dialog — Indents and Spacing.
 * Alignment, Indentation (Left, Right, Special: First line / Hanging, By),
 * Spacing (Before, After, Line spacing + At) with a live preview.
 */
const props = defineProps({
  editor: { type: Object, default: null }
})

const emit = defineEmits(['close'])

const LINE_PRESETS = [
  { id: 'single', label: 'Single', value: '1' },
  { id: '1.5', label: '1.5 lines', value: '1.5' },
  { id: 'double', label: 'Double', value: '2' },
  { id: 'multiple', label: 'Multiple', value: null }
]

function currentBlock() {
  const ed = props.editor
  if (!ed) return null
  const { $from } = ed.state.selection
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth)
    if (node.type.name === 'paragraph' || node.type.name === 'heading') return node
  }
  return null
}

const block = currentBlock()
const attrs = block?.attrs || {}
const firstLine = Number(attrs.firstLine) || 0
const lineRaw = String(attrs.lineHeight || '1.08')
const preset = LINE_PRESETS.find((p) => p.value === lineRaw)

const form = reactive({
  align: attrs.textAlign || 'left',
  // Word's dialog "Left" is where the first line of a hanging paragraph starts
  left: Math.max(0, (Number(attrs.indent) || 0) + Math.min(0, firstLine)),
  right: Number(attrs.rightIndent) || 0,
  special: firstLine > 0 ? 'first' : firstLine < 0 ? 'hanging' : 'none',
  by: Math.abs(firstLine) || 0.5,
  before: Number(attrs.spaceBefore) || 0,
  after: attrs.spaceAfter === null || attrs.spaceAfter === undefined ? 8 : Number(attrs.spaceAfter),
  lineRule: preset ? preset.id : 'multiple',
  lineAt: Number(lineRaw) || 1.08
})

function inches(value) {
  const n = parseFloat(String(value).replace(/["in\s]/g, ''))
  return Number.isFinite(n) ? n : 0
}

function points(value) {
  const n = parseFloat(String(value).replace(/pt|\s/g, ''))
  return Number.isFinite(n) ? n : 0
}

const fmtIn = (n) => `${Number((Number(n) || 0).toFixed(2))}"`
const fmtPt = (n) => `${Number((Number(n) || 0).toFixed(1))} pt`

function step(field, delta, min = 0, max = 22) {
  form[field] = Math.max(min, Math.min(max, Number((Number(form[field]) + delta).toFixed(2))))
}

function onLineRule(id) {
  form.lineRule = id
  const p = LINE_PRESETS.find((x) => x.id === id)
  if (p?.value) form.lineAt = Number(p.value)
}

const lineValue = computed(() => {
  const p = LINE_PRESETS.find((x) => x.id === form.lineRule)
  return p?.value || String(Math.max(0.06, Number(form.lineAt) || 1))
})

const firstLineValue = computed(() => {
  if (form.special === 'first') return Math.abs(form.by)
  if (form.special === 'hanging') return -Math.abs(form.by)
  return 0
})

/** Preview box mirrors the settings, like Word's sample paragraph. */
const previewStyle = computed(() => ({
  marginLeft: `${form.left * 18}px`,
  marginRight: `${form.right * 18}px`,
  textIndent: `${firstLineValue.value * 18}px`,
  textAlign: form.align,
  lineHeight: lineValue.value,
  marginTop: `${form.before / 4}px`,
  marginBottom: `${form.after / 4}px`
}))

function apply() {
  const ed = props.editor
  if (!ed) return emit('close')
  // Word: Left 0" + Hanging 0.5" → first line at 0", following lines at 0.5"
  const left = Math.max(0, form.left)
  const by = Math.abs(form.by)
  const indentLeft = form.special === 'hanging' ? left + by : left
  const first = firstLineValue.value
  ed.chain()
    .focus()
    .setTextAlign(form.align)
    .setIndentation({
      indent: indentLeft,
      rightIndent: Math.max(0, form.right),
      firstLine: first,
      spaceBefore: Math.max(0, form.before),
      spaceAfter: Math.max(0, form.after)
    })
    .setLineHeight(lineValue.value)
    .run()
  emit('close')
}
</script>

<template>
  <WordDialog title="Paragraph" :width="470" @ok="apply" @cancel="emit('close')">
    <div class="pd">
      <nav class="pd-tabs">
        <span class="pd-tab active">Indents and Spacing</span>
      </nav>

      <fieldset>
        <legend>General</legend>
        <label class="row">
          <span class="lbl">Alignment:</span>
          <select v-model="form.align">
            <option value="left">Left</option>
            <option value="center">Centered</option>
            <option value="right">Right</option>
            <option value="justify">Justified</option>
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Indentation</legend>
        <div class="grid">
          <label class="row">
            <span class="lbl">Left:</span>
            <span class="spin">
              <input :value="fmtIn(form.left)" aria-label="Left indent" @change="form.left = Math.max(0, inches($event.target.value))">
              <span class="arrows">
                <button type="button" title="Increase" @click="step('left', 0.1)">▴</button>
                <button type="button" title="Decrease" @click="step('left', -0.1)">▾</button>
              </span>
            </span>
          </label>
          <label class="row">
            <span class="lbl">Special:</span>
            <select v-model="form.special" aria-label="Special indent">
              <option value="none">(none)</option>
              <option value="first">First line</option>
              <option value="hanging">Hanging</option>
            </select>
          </label>
          <label class="row">
            <span class="lbl">Right:</span>
            <span class="spin">
              <input :value="fmtIn(form.right)" aria-label="Right indent" @change="form.right = Math.max(0, inches($event.target.value))">
              <span class="arrows">
                <button type="button" title="Increase" @click="step('right', 0.1)">▴</button>
                <button type="button" title="Decrease" @click="step('right', -0.1)">▾</button>
              </span>
            </span>
          </label>
          <label class="row">
            <span class="lbl">By:</span>
            <span class="spin" :class="{ disabled: form.special === 'none' }">
              <input
                :value="form.special === 'none' ? '' : fmtIn(form.by)"
                :disabled="form.special === 'none'"
                aria-label="Special indent by"
                @change="form.by = Math.max(0, inches($event.target.value))"
              >
              <span class="arrows">
                <button type="button" title="Increase" :disabled="form.special === 'none'" @click="step('by', 0.1)">▴</button>
                <button type="button" title="Decrease" :disabled="form.special === 'none'" @click="step('by', -0.1)">▾</button>
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Spacing</legend>
        <div class="grid">
          <label class="row">
            <span class="lbl">Before:</span>
            <span class="spin">
              <input :value="fmtPt(form.before)" aria-label="Spacing before" @change="form.before = Math.max(0, points($event.target.value))">
              <span class="arrows">
                <button type="button" title="Increase" @click="step('before', 6, 0, 1584)">▴</button>
                <button type="button" title="Decrease" @click="step('before', -6, 0, 1584)">▾</button>
              </span>
            </span>
          </label>
          <label class="row">
            <span class="lbl">Line spacing:</span>
            <select :value="form.lineRule" aria-label="Line spacing" @change="onLineRule($event.target.value)">
              <option v-for="p in LINE_PRESETS" :key="p.id" :value="p.id">{{ p.label }}</option>
            </select>
          </label>
          <label class="row">
            <span class="lbl">After:</span>
            <span class="spin">
              <input :value="fmtPt(form.after)" aria-label="Spacing after" @change="form.after = Math.max(0, points($event.target.value))">
              <span class="arrows">
                <button type="button" title="Increase" @click="step('after', 6, 0, 1584)">▴</button>
                <button type="button" title="Decrease" @click="step('after', -6, 0, 1584)">▾</button>
              </span>
            </span>
          </label>
          <label class="row">
            <span class="lbl">At:</span>
            <span class="spin" :class="{ disabled: form.lineRule !== 'multiple' }">
              <input
                :value="form.lineRule === 'multiple' ? form.lineAt : ''"
                :disabled="form.lineRule !== 'multiple'"
                aria-label="Line spacing at"
                @change="form.lineAt = Math.max(0.06, parseFloat($event.target.value) || 1)"
              >
              <span class="arrows">
                <button type="button" title="Increase" :disabled="form.lineRule !== 'multiple'" @click="step('lineAt', 0.1, 0.06, 132)">▴</button>
                <button type="button" title="Decrease" :disabled="form.lineRule !== 'multiple'" @click="step('lineAt', -0.1, 0.06, 132)">▾</button>
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Preview</legend>
        <div class="preview" aria-hidden="true">
          <p class="ghost">Previous Paragraph Previous Paragraph Previous Paragraph Previous Paragraph Previous Paragraph</p>
          <p class="sample" :style="previewStyle">
            Sample Text Sample Text Sample Text Sample Text Sample Text Sample Text Sample Text Sample Text
            Sample Text Sample Text Sample Text Sample Text Sample Text Sample Text
          </p>
          <p class="ghost">Following Paragraph Following Paragraph Following Paragraph Following Paragraph</p>
        </div>
      </fieldset>
    </div>
  </WordDialog>
</template>

<style scoped>
.pd {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}

.pd-tabs {
  display: flex;
  border-bottom: 1px solid #c8c6c4;
  margin-bottom: 2px;
}

.pd-tab {
  padding: 4px 10px;
  border: 1px solid #c8c6c4;
  border-bottom: 0;
  background: #fff;
  margin-bottom: -1px;
}

fieldset {
  margin: 0;
  padding: 6px 10px 8px;
  border: 0;
  border-top: 1px solid #e1dfdd;
}

legend {
  padding: 0 4px 0 0;
  font-weight: 600;
  color: #323130;
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px 16px;
}

.row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.lbl {
  flex: 0 0 82px;
  white-space: nowrap;
}

.grid .lbl {
  flex-basis: 70px;
}

select,
.spin {
  flex: 1 1 0;
  width: 0;
  min-width: 0;
  height: 24px;
  border: 1px solid #8a8886;
  background: #fff;
  font: inherit;
}

.spin {
  display: flex;
  align-items: stretch;
}

.spin.disabled {
  background: #f3f2f1;
}

.spin input {
  flex: 1;
  min-width: 0;
  border: 0;
  padding: 0 4px;
  font: inherit;
  background: transparent;
}

.arrows {
  display: flex;
  flex-direction: column;
  border-left: 1px solid #c8c6c4;
}

.arrows button {
  flex: 1;
  width: 16px;
  padding: 0;
  border: 0;
  background: #fff;
  font-size: 8px;
  line-height: 1;
  cursor: pointer;
}

.arrows button:hover:not(:disabled) {
  background: #deecf9;
}

.preview {
  height: 118px;
  padding: 8px 10px;
  overflow: hidden;
  border: 1px solid #c8c6c4;
  background: #fff;
  font: 7px/1.2 Calibri, Carlito, sans-serif;
}

.preview p {
  margin: 0 0 3px;
}

.ghost {
  color: #b3b0ad;
}

.sample {
  color: #201f1e;
}
</style>
