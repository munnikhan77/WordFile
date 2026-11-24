<script setup>
defineProps({
  label: { type: String, required: true },
  launcher: { type: Boolean, default: true }
})

const emit = defineEmits(['launch'])
</script>

<template>
  <section class="group">
    <div class="body">
      <slot />
    </div>
      <p class="caption">
        {{ label }}
        <button
          v-if="launcher"
          type="button"
          class="launcher"
          :title="label + ' Settings'"
          @mousedown.prevent
          @click="emit('launch')"
        >⌟</button>
      </p>
  </section>
</template>

<style scoped>
.group {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  min-width: max-content;
  padding: 4px 8px 0;
}

.body {
  display: flex;
  align-items: flex-start;
  gap: 2px;
  flex: 1;
}

.caption {
  position: relative;
  margin: 4px 0 2px;
  text-align: center;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}

.launcher {
  position: absolute;
  right: -4px;
  bottom: -1px;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 1px solid transparent;
  background: transparent;
  font-size: 10px;
  line-height: 1;
  color: #605e5c;
  cursor: pointer;
}

.launcher:hover {
  background: #e1dfdd;
  border-color: #c8c6c4;
}
</style>
