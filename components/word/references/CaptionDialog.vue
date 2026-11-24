<script setup>
const props = defineProps({
  open: { type: Boolean, default: false },
  captions: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'insert'])
const kind = ref('Figure')
const text = ref('')
const number = computed(
  () => props.captions.filter((item) => item.kind === kind.value).length + 1
)

watch(
  () => props.open,
  (value) => {
    if (value) {
      text.value = ''
      kind.value = 'Figure'
    }
  }
)
</script>

<template>
  <div v-if="open" class="overlay" @mousedown.self="emit('close')">
    <section class="dialog">
      <header>
        Caption
        <RibbonButton icon="close" @click="emit('close')" />
      </header>
      <div class="body">
        <label>
          Label
          <select v-model="kind">
            <option>Figure</option>
            <option>Table</option>
            <option>Equation</option>
          </select>
        </label>
        <p class="preview">{{ kind }} {{ number }}:</p>
        <label>
          Caption
          <input v-model="text" placeholder="Enter caption text" @keydown.enter="emit('insert', { kind, text })" />
        </label>
        <footer>
          <button type="button" class="primary" @click="emit('insert', { kind, text })">OK</button>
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
.preview,
input,
select,
button {
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
}

input,
select {
  width: 100%;
  height: 28px;
  margin-top: 4px;
  padding: 0 8px;
  border: 1px solid #8a8886;
}

.preview {
  margin: 0;
  color: #185abd;
  font-weight: 600;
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
