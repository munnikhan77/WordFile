<script setup>
const rows = 8
const cols = 10
const hover = ref({ rows: 0, cols: 0 })
const emit = defineEmits(['insert'])

function cells(count) {
  return Array.from({ length: count }, (_, index) => index + 1)
}

function isActive(row, col) {
  return row <= hover.value.rows && col <= hover.value.cols
}
</script>

<template>
  <RibbonMenu icon="table" label="Table" large caret>
    <div class="picker">
      <p class="label">
        {{ hover.rows && hover.cols ? `${hover.rows} × ${hover.cols} Table` : 'Insert Table' }}
      </p>
      <div class="grid" @mouseleave="hover = { rows: 0, cols: 0 }">
        <div v-for="row in cells(rows)" :key="row" class="grid-row">
          <button
            v-for="col in cells(cols)"
            :key="col"
            type="button"
            class="cell"
            :class="{ on: isActive(row, col) }"
            @mouseenter="hover = { rows: row, cols: col }"
            @click="emit('insert', { rows: row, cols: col })"
          />
        </div>
      </div>
    </div>
    <slot />
  </RibbonMenu>
</template>

<style scoped>
.picker {
  padding: 8px 10px 10px;
}

.label {
  margin: 0 0 8px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.grid-row {
  display: flex;
}

.cell {
  width: 16px;
  height: 16px;
  margin: 1px;
  padding: 0;
  border: 1px solid #a19f9d;
  background: #fff;
  cursor: pointer;
}

.cell.on {
  background: #c7e0f4;
  border-color: #185abd;
}
</style>
