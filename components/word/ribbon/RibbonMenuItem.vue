<script setup>
defineProps({
  text: { type: String, default: '' }
})

const emit = defineEmits(['click'])
</script>

<template>
  <button type="button" class="item" @click="emit('click')">
    <slot>{{ text }}</slot>
  </button>
</template>

<style scoped>
.item {
  display: block;
  width: 100%;
  padding: 6px 14px;
  border: 0;
  background: transparent;
  color: #242424;
  text-align: left;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.item:hover {
  background: #c7e0f4;
}
</style>
