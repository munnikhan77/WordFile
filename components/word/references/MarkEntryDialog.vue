<script setup>
const props = defineProps({
  open: { type: Boolean, default: false },
  selected: { type: String, default: '' }
})

const emit = defineEmits(['close', 'mark'])
const main = ref('')
const sub = ref('')

watch(
  () => props.open,
  (value) => {
    if (!value) return
    main.value = props.selected || ''
    sub.value = ''
  }
)

function save() {
  const entry = [main.value.trim(), sub.value.trim()].filter(Boolean).join(', ')
  if (!entry) return
  emit('mark', entry)
}
</script>

<template>
  <div v-if="open" class="overlay" @mousedown.self="emit('close')">
    <section class="dialog">
      <header>
        Mark Index Entry
        <RibbonButton icon="close" @click="emit('close')" />
      </header>
      <div class="body">
        <label>Main entry <input v-model="main" autofocus @keydown.enter="save" /></label>
        <label>Subentry <input v-model="sub" /></label>
        <p class="hint">Word uses the selected text as the main entry. Add a subentry to group related terms.</p>
        <footer>
          <button type="button" class="primary" @click="save">Mark</button>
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
  z-index: 60;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.28);
}

.dialog {
  width: min(420px, 92vw);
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
  display: grid;
  gap: 10px;
  padding: 16px;
}

label,
.hint,
input,
button {
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
}

label {
  display: grid;
  gap: 4px;
  font-size: 12px;
}

input {
  height: 28px;
  padding: 0 8px;
  border: 1px solid #8a8886;
}

.hint {
  margin: 0;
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
</style>
