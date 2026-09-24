<script setup>
import { SMARTART_CATEGORIES, smartArtSvg, svgDataUrl } from '~/utils/insertGraphics'

/** Word "Choose a SmartArt Graphic" dialog with the text pane for entering items. */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const category = ref('all')
const layout = ref('basicBlockList')
const text = ref('')

const categories = [{ id: 'all', label: 'All' }, ...SMARTART_CATEGORIES]
const layouts = computed(() =>
  category.value === 'all'
    ? SMARTART_CATEGORIES.flatMap((c) => c.layouts)
    : SMARTART_CATEGORIES.find((c) => c.id === category.value)?.layouts || []
)
const current = computed(() => SMARTART_CATEGORIES.flatMap((c) => c.layouts).find((l) => l.id === layout.value))

const DEFAULT_ITEMS = {
  hierarchy: ['Manager', 'Assistant', 'Employee', 'Employee'],
  basicVenn: ['Text', 'Text', 'Text'],
  basicPyramid: ['Text', 'Text', 'Text']
}

onMounted(() => {
  // Word fills the text pane from the selected paragraphs
  const ed = props.editor
  if (!ed) return
  const { from, to, empty } = ed.state.selection
  if (!empty) text.value = ed.state.doc.textBetween(from, to, '\n').trim()
})

const items = computed(() => {
  const list = text.value.split('\n').map((s) => s.trim()).filter(Boolean)
  return list.length ? list : DEFAULT_ITEMS[layout.value] || ['[Text]', '[Text]', '[Text]', '[Text]', '[Text]']
})

function thumb(id) {
  return svgDataUrl(smartArtSvg(id, ['', '', ''], 120, 80))
}

const preview = computed(() => svgDataUrl(smartArtSvg(layout.value, items.value, 240, 150)))

function ok() {
  const ed = props.editor
  if (ed) {
    const src = svgDataUrl(smartArtSvg(layout.value, items.value, 480, 280))
    const { empty } = ed.state.selection
    const chain = ed.chain().focus()
    if (!empty && text.value) chain.deleteSelection()
    chain.setImage({ src, width: 480, height: 280, alt: `SmartArt: ${current.value?.label}` }).run()
  }
  emit('close')
}
</script>

<template>
  <WordDialog title="Choose a SmartArt Graphic" :width="820" @ok="ok" @cancel="emit('close')">
    <div class="layout">
      <nav class="cats">
        <button v-for="c in categories" :key="c.id" type="button" :class="{ on: category === c.id }" @click="category = c.id">
          {{ c.label }}
        </button>
      </nav>
      <div class="gallery">
        <button
          v-for="l in layouts"
          :key="l.id"
          type="button"
          class="tile"
          :class="{ on: layout === l.id }"
          :title="l.label"
          @click="layout = l.id"
          @dblclick="layout = l.id; ok()"
        >
          <img :src="thumb(l.id)" :alt="l.label" />
        </button>
      </div>
      <aside class="info">
        <img class="preview" :src="preview" alt="" />
        <p class="name">{{ current?.label }}</p>
        <p class="desc">{{ current?.description }}</p>
        <label>Type your text here (one item per line):</label>
        <textarea v-model="text" rows="6" placeholder="[Text]&#10;[Text]&#10;[Text]" />
      </aside>
    </div>
  </WordDialog>
</template>

<style scoped>
.layout {
  display: flex;
  gap: 10px;
  height: 400px;
}

.cats {
  display: flex;
  flex-direction: column;
  width: 120px;
  border-right: 1px solid #e1e1e1;
}

.cats button {
  padding: 6px 10px;
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.cats button:hover {
  background: #e5f1fb;
}

.cats button.on {
  background: #cce8ff;
  border-color: #99d1ff;
}

.gallery {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(auto-fill, 110px);
  grid-auto-rows: 84px;
  gap: 8px;
  align-content: start;
  overflow: auto;
  padding: 4px;
  border: 1px solid #e1e1e1;
}

.tile {
  padding: 4px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.tile img {
  width: 100%;
  height: 100%;
}

.tile:hover {
  border-color: #99d1ff;
  background: #e5f1fb;
}

.tile.on {
  border-color: #0078d7;
  background: #cce8ff;
}

.info {
  width: 260px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-left: 10px;
  border-left: 1px solid #e1e1e1;
}

.preview {
  width: 240px;
  height: 150px;
  border: 1px solid #e1e1e1;
}

.name {
  margin: 4px 0 0;
  font-weight: 600;
  font-size: 13px;
}

.desc {
  margin: 0 0 6px;
  color: #616161;
}

textarea {
  width: 100%;
}
</style>
