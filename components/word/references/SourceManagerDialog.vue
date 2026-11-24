<script setup>
import { emptySource, SOURCE_TYPES } from '~/utils/citations'

const props = defineProps({
  open: { type: Boolean, default: false },
  source: { type: Object, default: null },
  sources: { type: Array, default: () => [] },
  startNew: { type: Boolean, default: false }
})

const emit = defineEmits(['close', 'save', 'remove', 'cite'])
const draft = ref(null)
const mode = ref('list')
const selected = ref(null)

watch(
  () => [props.open, props.source, props.startNew],
  () => {
    if (!props.open) return
    selected.value = null
    if (props.source) {
      draft.value = { ...props.source }
      mode.value = 'edit'
    } else if (props.startNew) {
      draft.value = emptySource()
      mode.value = 'edit'
    } else {
      draft.value = emptySource()
      mode.value = 'list'
    }
  },
  { immediate: true }
)

function createNew() {
  draft.value = emptySource()
  mode.value = 'edit'
}

function editSelected() {
  if (!selected.value) return
  draft.value = { ...selected.value }
  mode.value = 'edit'
}
</script>

<template>
  <div v-if="open" class="overlay" @mousedown.self="emit('close')">
    <section class="dialog">
      <header>
        {{ mode === 'edit' ? 'Create Source' : 'Manage Sources' }}
        <RibbonButton icon="close" @click="emit('close')" />
      </header>

      <div v-if="mode === 'list'" class="body">
        <p class="hint">Current List — sources in this document</p>
        <ul>
          <li v-for="item in sources" :key="item.id" :class="{ on: selected?.id === item.id }">
            <button type="button" @click="selected = item" @dblclick="emit('cite', item)">
              <strong>{{ item.author || 'Untitled' }}</strong>
              <small>{{ item.title }} ({{ item.year || 'n.d.' }})</small>
            </button>
            <RibbonButton icon="close" title="Delete" @click="emit('remove', item.id)" />
          </li>
        </ul>
        <p v-if="!sources.length" class="empty">No sources yet. Click New to add a book, article, or website.</p>
        <footer>
          <button type="button" class="primary" @click="createNew">New</button>
          <button type="button" :disabled="!selected" @click="editSelected">Edit</button>
          <button type="button" :disabled="!selected" @click="emit('cite', selected)">Insert</button>
          <button type="button" @click="emit('close')">Close</button>
        </footer>
      </div>

      <div v-else class="body form">
        <label>
          Type of Source
          <select v-model="draft.type">
            <option v-for="type in SOURCE_TYPES" :key="type.id" :value="type.id">{{ type.label }}</option>
          </select>
        </label>
        <label>Author <input v-model="draft.author" /></label>
        <label>Title <input v-model="draft.title" /></label>
        <label>Year <input v-model="draft.year" /></label>
        <label>Publisher <input v-model="draft.publisher" /></label>
        <label>City <input v-model="draft.city" /></label>
        <label>Pages <input v-model="draft.pages" /></label>
        <label v-if="draft.type === 'website'">URL <input v-model="draft.url" /></label>
        <footer>
          <button type="button" class="primary" @click="emit('save', { ...draft }); mode = 'list'">OK</button>
          <button type="button" @click="mode = 'list'">Cancel</button>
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
  width: min(560px, 92vw);
  background: #fff;
  border: 1px solid #8a8886;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #185abd;
  color: #fff;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.body {
  padding: 14px 16px 16px;
}

.hint,
.empty {
  color: #616161;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

ul {
  list-style: none;
  margin: 8px 0 16px;
  padding: 0;
  max-height: 240px;
  overflow: auto;
  border: 1px solid #c8c6c4;
}

li {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #edebe9;
}

li button:first-child {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 8px 10px;
  border: 0;
  background: transparent;
  cursor: pointer;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

li.on,
li button:first-child:hover {
  background: #deecf9;
}

footer button:disabled {
  opacity: 0.45;
}

.form {
  display: grid;
  gap: 8px;
}

label {
  display: grid;
  gap: 4px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

input,
select {
  height: 28px;
  padding: 0 8px;
  border: 1px solid #8a8886;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

footer button {
  min-width: 80px;
  height: 28px;
  border: 1px solid #8a8886;
  background: #fff;
  cursor: pointer;
}

.primary {
  background: #185abd;
  border-color: #185abd;
  color: #fff;
}
</style>
