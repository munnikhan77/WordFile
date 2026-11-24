<script setup>
defineProps({
  icon: { type: String, default: '' },
  label: { type: String, default: '' },
  title: { type: String, default: '' },
  active: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  large: { type: Boolean, default: false },
  iconSize: { type: Number, default: 20 },
  caret: { type: Boolean, default: false }
})

const emit = defineEmits(['click'])
</script>

<template>
  <button
    type="button"
    class="ribbon-btn"
    :class="{ large, active, disabled }"
    :title="title || label"
    :disabled="disabled"
    @mousedown.prevent
    @click="emit('click', $event)"
  >
    <FluentIcon v-if="icon" :name="icon" :size="large ? 32 : iconSize" />
    <slot />
    <span v-if="label" class="label">{{ label }}<FluentIcon v-if="caret" class="caret" name="chevron" :size="10" /></span>
    <FluentIcon v-else-if="caret" class="caret" name="chevron" :size="10" />
  </button>
</template>

<style scoped>
.ribbon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 26px;
  height: 26px;
  padding: 0 5px;
  border: 1px solid transparent;
  background: transparent;
  color: #242424;
  border-radius: 2px;
  cursor: pointer;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  line-height: 1;
}

.ribbon-btn:hover:not(.disabled) {
  background: #e1dfdd;
}

.ribbon-btn.active {
  background: #c7e0f4;
  border-color: #92c1e9;
}

.ribbon-btn.disabled {
  opacity: 0.45;
  cursor: default;
}

.ribbon-btn.large {
  min-width: 52px;
  height: 80px;
  flex-direction: column;
  padding: 8px 8px 4px;
  gap: 6px;
}

.ribbon-btn.large .label {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 80px;
  text-align: center;
  white-space: normal;
  line-height: 1.15;
}

.label {
  white-space: nowrap;
}

.caret {
  margin-left: 3px;
  vertical-align: middle;
}

/* Word puts the split-button arrow under the label on large buttons */
.ribbon-btn.large .label .caret {
  margin: 1px 0 0;
}
</style>
