<script setup>
import { SAVE_TYPES } from '~/composables/useWordFiles'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Document1' },
  format: { type: String, default: 'docx' }
})

const emit = defineEmits(['close', 'save', 'browse'])
const name = ref(props.title)
const type = ref(props.format)

watch(
  () => [props.open, props.title, props.format],
  () => {
    if (!props.open) return
    name.value = props.title
    type.value = props.format
  }
)
</script>

<template>
  <div v-if="open" class="overlay" @mousedown.self="emit('close')">
    <section class="dialog" role="dialog" aria-label="Save As">
      <header>
        Save As
        <RibbonButton icon="close" title="Close" @click="emit('close')" />
      </header>
      <div class="body">
        <label>
          File name:
          <input v-model="name" autofocus @keydown.enter="emit('save', { name, format: type })" />
        </label>
        <label>
          Save as type:
          <select v-model="type">
            <option v-for="item in SAVE_TYPES" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
        <p class="hint">
          Formats follow Microsoft Word Save As: DOCX (default), DOC, templates (DOTX/DOT), PDF, RTF, ODT, HTML/MHTML, XML, and TXT.
          Macro-enabled (.docm) saves as OOXML without running macros in the browser.
        </p>
        <footer>
          <button type="button" class="ghost" @click="emit('browse', { name, format: type })">Browse</button>
          <span class="spacer" />
          <button type="button" class="primary" @click="emit('save', { name, format: type })">Save</button>
          <button type="button" @click="emit('close')">Cancel</button>
        </footer>
      </div>
    </section>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.28);
}

.dialog {
  width: min(520px, 92vw);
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
  display: grid;
  gap: 12px;
  padding: 16px;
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

.hint {
  margin: 0;
  color: #616161;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.spacer {
  flex: 1;
}

footer button {
  min-width: 80px;
  height: 28px;
  border: 1px solid #8a8886;
  background: #fff;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.ghost {
  min-width: auto;
  padding: 0 10px;
}

.primary {
  background: #185abd;
  border-color: #185abd;
  color: #fff;
}
</style>
