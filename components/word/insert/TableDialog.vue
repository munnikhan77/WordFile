<script setup>
/** Word Insert Table dialog (Insert › Table › Insert Table...). */
const emit = defineEmits(['close', 'insert'])

const cols = ref(5)
const rows = ref(2)
const autofit = ref('fixed')
const header = ref(true)

function clamp(v, max) {
  return Math.max(1, Math.min(max, Math.round(Number(v) || 1)))
}

function ok() {
  emit('insert', { rows: clamp(rows.value, 32767), cols: clamp(cols.value, 63), withHeaderRow: header.value })
  emit('close')
}
</script>

<template>
  <WordDialog title="Insert Table" :width="320" @ok="ok" @cancel="emit('close')">
    <fieldset>
      <legend>Table size</legend>
      <div class="grid">
        <label>Number of columns:</label>
        <input v-model.number="cols" type="number" min="1" max="63" autofocus />
        <label>Number of rows:</label>
        <input v-model.number="rows" type="number" min="1" max="200" />
      </div>
    </fieldset>
    <fieldset>
      <legend>AutoFit behavior</legend>
      <label class="radio"><input v-model="autofit" type="radio" value="fixed" /> Fixed column width: Auto</label>
      <label class="radio"><input v-model="autofit" type="radio" value="contents" /> AutoFit to contents</label>
      <label class="radio"><input v-model="autofit" type="radio" value="window" /> AutoFit to window</label>
    </fieldset>
    <label class="radio"><input v-model="header" type="checkbox" /> Header row</label>
  </WordDialog>
</template>

<style scoped>
fieldset {
  margin-bottom: 10px !important;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 70px;
  gap: 6px;
  align-items: center;
}

.radio {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 0;
}
</style>
