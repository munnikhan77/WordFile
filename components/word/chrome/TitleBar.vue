<script setup>
import { filenameWithExt } from '~/composables/useWordFiles'

const props = defineProps({
  title: { type: String, required: true },
  dirty: { type: Boolean, default: false },
  canUndo: { type: Boolean, default: false },
  canRedo: { type: Boolean, default: false },
  savedOnce: { type: Boolean, default: false },
  autoSave: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
  saveFormat: { type: String, default: 'docx' }
})

const emit = defineEmits(['update:title', 'update:autoSave', 'save', 'undo', 'redo', 'search', 'share'])
const editing = ref(false)
const draft = ref(props.title)
const query = ref('')

watch(() => props.title, (value) => {
  if (!editing.value) draft.value = value
})

const displayName = computed(() => `${filenameWithExt(props.title, props.saveFormat).replace(/\.(docx|docm|doc|dotx|dot|pdf|rtf|odt|html|htm|mhtml|mht|xml|txt)$/i, '')} - Word`)

function commit() {
  editing.value = false
  emit('update:title', draft.value)
}
</script>

<template>
  <header class="titlebar">
    <div class="left">
      <button type="button" class="qat-btn" title="Customize Quick Access Toolbar">
        <FluentIcon name="qat" :size="12" />
      </button>
      <RibbonButton icon="save" title="Save (Ctrl+S)" @click="emit('save')" />
      <RibbonButton icon="undo" title="Undo (Ctrl+Z)" :disabled="!canUndo" @click="emit('undo')" />
      <RibbonButton icon="redo" title="Redo (Ctrl+Y)" :disabled="!canRedo" @click="emit('redo')" />
      <img src="/word-icon.svg" width="18" height="18" alt="Word" />
      <button v-if="!editing" type="button" class="doc" @click="editing = true">{{ displayName }}</button>
      <input
        v-else
        v-model="draft"
        class="doc-input"
        @blur="commit"
        @keydown.enter="commit"
        @keydown.esc="editing = false"
      />
    </div>
    <label class="search">
      <FluentIcon name="find" :size="14" />
      <input
        v-model="query"
        placeholder="Search"
        @keydown.enter="emit('search', query); query = ''"
      />
    </label>
    <div class="right">
      <span class="user">WordFile</span>
      <span class="avatar">WF</span>
      <div class="win">
        <span title="Minimize">—</span>
        <span title="Maximize">□</span>
        <span title="Close">×</span>
      </div>
    </div>
  </header>
</template>

<style scoped>
.titlebar {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  width: 100%;
  height: 32px;
  padding: 0 0 0 6px;
  background: #2b579a;
  color: #fff;
}

.left,
.right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.left {
  flex: 1;
  min-width: 0;
}

.right {
  flex: 0 0 auto;
}

.titlebar :deep(.ribbon-btn) {
  color: #fff;
  height: 24px;
  min-width: 24px;
}

.titlebar :deep(.ribbon-btn:hover:not(.disabled)) {
  background: #3a6db5;
}

.titlebar :deep(.ribbon-btn.disabled) {
  color: rgba(255, 255, 255, 0.45);
}

.qat-btn {
  width: 22px;
  height: 22px;
  border: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
}

.doc,
.doc-input {
  margin-left: 6px;
  max-width: 280px;
  padding: 2px 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #fff;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  text-align: left;
}

.doc:hover,
.doc-input {
  border-color: rgba(255, 255, 255, 0.35);
  background: #3a6db5;
}

.search {
  display: flex;
  align-items: center;
  flex: 0 0 240px;
  gap: 6px;
  width: 240px;
  height: 22px;
  margin: 0 16px;
  padding: 0 10px;
  border-radius: 2px;
  background: #3a6db5;
  color: #d6e3f5;
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: #fff;
  outline: none;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.search input::placeholder {
  color: #d6e3f5;
}

.user {
  font: 13.5px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.avatar {
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  margin: 0 8px;
  border-radius: 50%;
  background: #107c10;
  font: 10px 'Segoe UI', sans-serif;
}

.win {
  display: flex;
  align-items: stretch;
  height: 32px;
}

.win span {
  width: 46px;
  display: grid;
  place-items: center;
  font-size: 12px;
  opacity: 0.9;
}
</style>
