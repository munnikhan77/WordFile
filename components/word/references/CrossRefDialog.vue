<script setup>
const props = defineProps({
  open: { type: Boolean, default: false },
  headings: { type: Array, default: () => [] },
  captions: { type: Array, default: () => [] },
  footnotes: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'insert'])
const type = ref('Heading')
const insertAs = ref('text')
const selected = ref(null)

const items = computed(() => {
  if (type.value === 'Figure') return props.captions.map((item) => ({
    pos: item.pos,
    label: `${item.kind} ${item.number}`,
    text: `${item.kind} ${item.number}: ${item.text}`,
    page: item.page || 1
  }))
  if (type.value === 'Footnote') return props.footnotes.map((item) => ({
    pos: item.pos,
    label: `footnote ${item.number}`,
    text: `footnote ${item.number}`,
    page: 1
  }))
  return props.headings.map((item) => ({
    pos: item.pos,
    label: item.text,
    text: item.text,
    page: item.page || 1
  }))
})

watch(
  () => [props.open, type.value],
  () => {
    selected.value = items.value[0] || null
  }
)

function display() {
  if (!selected.value) return ''
  if (insertAs.value === 'label') return selected.value.label
  if (insertAs.value === 'page') return String(selected.value.page)
  return selected.value.text
}

function insert() {
  if (!selected.value) return
  emit('insert', { pos: selected.value.pos, text: display() })
}
</script>

<template>
  <div v-if="open" class="overlay" @mousedown.self="emit('close')">
    <section class="dialog">
      <header>
        Cross-reference
        <RibbonButton icon="close" @click="emit('close')" />
      </header>
      <div class="body">
        <label>
          Reference type
          <select v-model="type">
            <option>Heading</option>
            <option>Figure</option>
            <option>Footnote</option>
          </select>
        </label>
        <label>
          Insert reference to
          <select v-model="insertAs">
            <option value="text">{{ type === 'Heading' ? 'Heading text' : type === 'Figure' ? 'Entire caption' : 'Footnote number' }}</option>
            <option v-if="type !== 'Footnote'" value="label">Only label and number</option>
            <option value="page">Page number</option>
          </select>
        </label>
        <p class="hint">For which {{ type.toLowerCase() }}:</p>
        <ul>
          <li v-for="item in items" :key="item.pos">
            <button type="button" :class="{ on: selected?.pos === item.pos }" @click="selected = item" @dblclick="insert">
              {{ item.text }}
            </button>
          </li>
          <li v-if="!items.length" class="empty">No {{ type.toLowerCase() }} items in this document.</li>
        </ul>
        <footer>
          <button type="button" class="primary" :disabled="!selected" @click="insert">Insert</button>
          <button type="button" @click="emit('close')">Close</button>
        </footer>
      </div>
    </section>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.28);
}

.dialog {
  width: min(460px, 92vw);
  background: #fff;
  border: 1px solid #8a8886;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #185abd;
  color: #fff;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.body {
  padding: 16px;
}

label,
.hint,
button,
select,
.empty {
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
}

label {
  display: grid;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 12px;
}

select {
  height: 28px;
}

.hint {
  margin: 0 0 6px;
  font-size: 12px;
}

ul {
  max-height: 200px;
  overflow: auto;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
  border: 1px solid #c8c6c4;
}

li button {
  width: 100%;
  padding: 8px 10px;
  border: 0;
  background: #fff;
  text-align: left;
  cursor: pointer;
}

li button:hover,
li button.on {
  background: #deecf9;
}

.empty {
  padding: 10px;
  color: #616161;
  font-size: 12px;
}

footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

footer button {
  min-width: 80px;
  height: 28px;
  border: 1px solid #8a8886;
  background: #fff;
}

.primary {
  background: #185abd;
  border-color: #185abd;
  color: #fff;
}

.primary:disabled {
  opacity: 0.5;
}
</style>
