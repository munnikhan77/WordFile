<script setup>
import { listBookmarks } from '~/utils/tiptap'

/** Word Bookmark dialog: Add / Delete / Go To, sort by Name or Location. */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const name = ref('')
const sortBy = ref('name')
const version = ref(0)

const bookmarks = computed(() => {
  version.value
  if (!props.editor) return []
  const list = listBookmarks(props.editor.state.doc)
  return sortBy.value === 'name' ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list.sort((a, b) => a.pos - b.pos)
})

// Word: names must start with a letter and contain only letters, digits and underscores
const valid = computed(() => /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(name.value))
const exists = computed(() => bookmarks.value.some((b) => b.name === name.value))

onMounted(() => {
  const ed = props.editor
  if (!ed) return
  const { from, to, empty } = ed.state.selection
  if (!empty) {
    const guess = ed.state.doc.textBetween(from, to, ' ').trim().replace(/[^A-Za-z0-9_]+/g, '_').replace(/^[^A-Za-z]+/, '')
    name.value = guess.slice(0, 40)
  }
})

function add() {
  if (!valid.value || !props.editor) return
  // Word moves an existing bookmark with the same name to the new selection
  if (exists.value) props.editor.commands.removeBookmark(name.value)
  props.editor.chain().focus().setBookmark(name.value).run()
  emit('close')
}

function remove() {
  if (!exists.value || !props.editor) return
  props.editor.commands.removeBookmark(name.value)
  name.value = ''
  version.value++
}

function goTo() {
  const b = bookmarks.value.find((item) => item.name === name.value)
  if (!b || !props.editor) return
  props.editor.chain().focus().setTextSelection(b.pos).scrollIntoView().run()
}
</script>

<template>
  <WordDialog title="Bookmark" :width="360" hide-footer @cancel="emit('close')" @ok="add">
    <label class="lbl">Bookmark name:</label>
    <div class="layout">
      <div class="left">
        <input v-model="name" type="text" class="full" autofocus />
        <div class="wd-list list">
          <button
            v-for="b in bookmarks"
            :key="b.name"
            type="button"
            :class="{ on: b.name === name }"
            @click="name = b.name"
            @dblclick="name = b.name; goTo()"
          >
            {{ b.name }}
          </button>
        </div>
        <div class="sort">
          Sort by:
          <label><input v-model="sortBy" type="radio" value="name" /> Name</label>
          <label><input v-model="sortBy" type="radio" value="location" /> Location</label>
        </div>
      </div>
      <div class="buttons">
        <button type="button" class="wd-btn primary" :disabled="!valid" @click="add">Add</button>
        <button type="button" class="wd-btn" :disabled="!exists" @click="remove">Delete</button>
        <button type="button" class="wd-btn" :disabled="!exists" @click="goTo">Go To</button>
        <span class="spacer" />
        <button type="button" class="wd-btn" @click="emit('close')">Cancel</button>
      </div>
    </div>
    <p v-if="name && !valid" class="err">Bookmark names must begin with a letter and contain only letters, numbers and underscores.</p>
  </WordDialog>
</template>

<style scoped>
.layout {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.full {
  width: 100%;
}

.list {
  height: 170px;
}

.sort {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 6px;
}

.buttons {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.spacer {
  flex: 1;
}

.err {
  margin: 8px 0 0;
  color: #a4262c;
}
</style>
