<script setup>
import { Icon } from '@iconify/vue'
import { CHART_TYPES, chartSvg, defaultChartData, svgDataUrl } from '~/utils/insertGraphics'

/** Word Insert Chart dialog + the "Chart in Microsoft Word" data sheet, merged into one step. */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const TYPE_ICONS = {
  column: 'chart',
  line: 'fluent:data-line-20-regular',
  pie: 'fluent:data-pie-20-regular',
  bar: 'fluent:data-bar-horizontal-20-regular',
  area: 'fluent:data-area-20-regular',
  scatter: 'fluent:data-scatter-20-regular',
  doughnut: 'fluent:data-pie-20-regular'
}

const type = ref('column')
const data = reactive(defaultChartData())

const preview = computed(() => svgDataUrl(chartSvg(type.value, data, 360, 216)))

function addRow() {
  data.categories.push(`Category ${data.categories.length + 1}`)
  data.series.forEach((s) => s.values.push(0))
}

function removeRow() {
  if (data.categories.length <= 1) return
  data.categories.pop()
  data.series.forEach((s) => s.values.pop())
}

function addSeries() {
  data.series.push({ name: `Series ${data.series.length + 1}`, values: data.categories.map(() => 0) })
}

function removeSeries() {
  if (data.series.length > 1) data.series.pop()
}

function setValue(series, index, raw) {
  const n = Number(raw)
  series.values[index] = Number.isFinite(n) ? n : 0
}

function ok() {
  const ed = props.editor
  if (ed) {
    const src = svgDataUrl(chartSvg(type.value, data, 480, 288))
    ed.chain().focus().setImage({ src, width: 480, height: 288, alt: `${data.title} (${type.value} chart)` }).run()
  }
  emit('close')
}
</script>

<template>
  <WordDialog title="Insert Chart" :width="780" @ok="ok" @cancel="emit('close')">
    <div class="layout">
      <nav class="types">
        <button v-for="t in CHART_TYPES" :key="t.id" type="button" :class="{ on: type === t.id }" @click="type = t.id">
          <Icon v-if="TYPE_ICONS[t.id].includes(':')" :icon="TYPE_ICONS[t.id]" width="20" height="20" />
          <FluentIcon v-else :name="TYPE_ICONS[t.id]" :size="20" />
          {{ t.label }}
        </button>
      </nav>
      <div class="main">
        <p class="heading">{{ CHART_TYPES.find((t) => t.id === type).label }}</p>
        <img class="preview" :src="preview" alt="Chart preview" />
        <div class="sheet-head">
          <span>Chart in Microsoft Word — edit the data</span>
          <span class="tools">
            <button type="button" class="wd-btn" @click="addRow">+ Row</button>
            <button type="button" class="wd-btn" @click="removeRow">− Row</button>
            <button type="button" class="wd-btn" @click="addSeries">+ Series</button>
            <button type="button" class="wd-btn" @click="removeSeries">− Series</button>
          </span>
        </div>
        <div class="sheet">
          <table>
            <thead>
              <tr>
                <th class="corner"><input v-model="data.title" type="text" title="Chart title" /></th>
                <th v-for="s in data.series" :key="s"><input v-model="s.name" type="text" /></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(cat, ci) in data.categories" :key="ci">
                <th><input v-model="data.categories[ci]" type="text" /></th>
                <td v-for="s in data.series" :key="s">
                  <input :value="s.values[ci]" type="text" inputmode="decimal" @input="setValue(s, ci, $event.target.value)" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </WordDialog>
</template>

<style scoped>
.layout {
  display: flex;
  gap: 12px;
}

.types {
  display: flex;
  flex-direction: column;
  width: 150px;
  border-right: 1px solid #e1e1e1;
  padding-right: 6px;
}

.types button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid transparent;
  background: transparent;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  text-align: left;
  cursor: pointer;
}

.types button:hover {
  background: #e5f1fb;
}

.types button.on {
  background: #cce8ff;
  border-color: #99d1ff;
}

.main {
  flex: 1;
  min-width: 0;
}

.heading {
  margin: 0 0 6px;
  font-size: 14px;
}

.preview {
  display: block;
  width: 360px;
  height: 216px;
  margin: 0 auto 8px;
  border: 1px solid #e1e1e1;
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  color: #217346;
  font-weight: 600;
}

.tools {
  display: flex;
  gap: 4px;
}

.tools .wd-btn {
  min-width: 0;
}

.sheet {
  max-height: 170px;
  overflow: auto;
  border: 1px solid #c6c6c6;
}

table {
  border-collapse: collapse;
  width: 100%;
}

th,
td {
  padding: 0;
  border: 1px solid #d4d4d4;
  background: #fff;
}

thead th {
  background: #f3f3f3;
}

tbody th {
  background: #fafafa;
}

td input,
th input {
  width: 100%;
  min-width: 70px;
  height: 22px !important;
  border: 0 !important;
  background: transparent !important;
  font: 12px Calibri, Carlito, sans-serif !important;
}

td input {
  text-align: right;
}

.corner input {
  font-style: italic;
}
</style>
