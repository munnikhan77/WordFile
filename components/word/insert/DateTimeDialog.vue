<script setup>
import { DATE_TIME_FORMATS, formatWordDate } from '~/utils/tiptap'

/** Word Date and Time dialog. */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const STORAGE_KEY = 'wordfile:date-format'
let saved = null
try {
  saved = localStorage.getItem(STORAGE_KEY)
} catch {}

const now = new Date()
const selected = ref(saved && DATE_TIME_FORMATS.includes(saved) ? saved : DATE_TIME_FORMATS[0])
const auto = ref(false)
const samples = DATE_TIME_FORMATS.map((format) => ({ format, text: formatWordDate(now, format) }))

function ok() {
  const ed = props.editor
  if (ed) {
    if (auto.value) ed.chain().focus().insertDateField(selected.value).run()
    else ed.chain().focus().insertContent(formatWordDate(new Date(), selected.value)).run()
  }
  emit('close')
}

function setDefault() {
  try {
    localStorage.setItem(STORAGE_KEY, selected.value)
  } catch {}
}
</script>

<template>
  <WordDialog title="Date and Time" :width="440" @ok="ok" @cancel="emit('close')">
    <div class="layout">
      <div class="left">
        <label>Available formats:</label>
        <div class="wd-list list">
          <button
            v-for="s in samples"
            :key="s.format"
            type="button"
            :class="{ on: s.format === selected }"
            @click="selected = s.format"
            @dblclick="selected = s.format; ok()"
          >
            {{ s.text }}
          </button>
        </div>
      </div>
      <div class="right">
        <label>Language:</label>
        <select disabled><option>English (United States)</option></select>
        <label class="check"><input v-model="auto" type="checkbox" /> Update automatically</label>
      </div>
    </div>
    <template #footer-left>
      <button type="button" class="wd-btn" @click="setDefault">Set As Default</button>
    </template>
  </WordDialog>
</template>

<style scoped>
.layout {
  display: flex;
  gap: 12px;
}

.left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.list {
  height: 260px;
}

.right {
  width: 150px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
}
</style>
