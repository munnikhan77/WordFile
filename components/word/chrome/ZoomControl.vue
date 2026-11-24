<script setup>
defineProps({
  zoom: { type: Number, required: true }
})

const emit = defineEmits(['update:zoom'])

function change(event) {
  emit('update:zoom', Number(event.target.value))
}
</script>

<template>
  <div class="zoom">
    <RibbonButton icon="minus" title="Zoom out" @click="emit('update:zoom', Math.max(50, zoom - 10))" />
    <input
      class="slider"
      type="range"
      min="50"
      max="200"
      step="10"
      :value="zoom"
      @input="change"
    />
    <RibbonButton icon="plus" title="Zoom in" @click="emit('update:zoom', Math.min(200, zoom + 10))" />
    <span class="value">{{ zoom }}%</span>
  </div>
</template>

<style scoped>
.zoom {
  display: flex;
  align-items: center;
  gap: 4px;
}

.slider {
  width: 90px;
  accent-color: #185abd;
}

.value {
  width: 40px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}
</style>
