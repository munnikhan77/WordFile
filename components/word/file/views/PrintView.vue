<script setup>
defineProps({
  title: { type: String, required: true }
})

const emit = defineEmits(['print'])
</script>

<template>
  <section class="print">
    <h2>Print</h2>
    <p>{{ title }} will print using your browser print dialog, just like Word sending a page to the printer.</p>
    <button type="button" class="go" @click="emit('print')">
      <FluentIcon name="print" :size="18" />
      Print
    </button>
  </section>
</template>

<style scoped>
.print h2 {
  margin: 0 0 16px;
  font: 28px 'Segoe UI', 'Source Sans 3', sans-serif;
  font-weight: 300;
}

p {
  max-width: 480px;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}

.go {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
  padding: 8px 18px;
  border: 0;
  background: #185abd;
  color: #fff;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.go:hover {
  background: #124078;
}
</style>
