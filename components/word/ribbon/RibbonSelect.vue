<script setup>
import { fontStack } from '~/utils/fonts'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, required: true },
  width: { type: Number, default: 120 },
  title: { type: String, default: '' },
  fontPreview: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])
const open = ref(false)
const root = ref(null)
const list = ref(null)
const pos = ref({})

const currentLabel = computed(() => {
  const match = props.options.find((item) => String(item.value) === String(props.modelValue))
  return match ? match.label : props.modelValue
})

function place() {
  const box = root.value?.getBoundingClientRect()
  if (!box) return
  pos.value = {
    position: 'fixed',
    top: `${box.bottom}px`,
    left: `${box.left}px`,
    minWidth: `${Math.max(box.width, 160)}px`,
    zIndex: 2000
  }
}

function toggle() {
  open.value = !open.value
  if (open.value) nextTick(place)
}

function select(value) {
  emit('update:modelValue', value)
  open.value = false
}

function onDocClick(event) {
  if (root.value?.contains(event.target) || list.value?.contains(event.target)) return
  open.value = false
}

onMounted(() => {
  document.addEventListener('mousedown', onDocClick)
  window.addEventListener('scroll', () => { if (open.value) place() }, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocClick)
})
</script>

<template>
  <div ref="root" class="select" :title="title" :style="{ width: width + 'px' }">
    <button type="button" class="trigger" @click="toggle">
      <span
        class="value"
        :style="fontPreview ? { fontFamily: fontStack(String(modelValue)) } : undefined"
      >
        {{ currentLabel }}
      </span>
      <FluentIcon name="chevron" :size="10" />
    </button>
    <Teleport to="body">
      <div v-if="open" ref="list" class="ribbon-flyout" :style="pos">
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          class="option"
          :class="{ active: String(option.value) === String(modelValue) }"
          :style="fontPreview ? { fontFamily: fontStack(option.value) } : undefined"
          @click="select(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.select {
  position: relative;
  flex: 0 0 auto;
  height: 22px;
}

.trigger {
  width: 100%;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 0 6px;
  border: 1px solid #8a8886;
  background: #fff;
  color: #242424;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.trigger:hover {
  border-color: #185abd;
}

.value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<style>
.ribbon-flyout {
  max-height: 280px;
  overflow: auto;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}

.ribbon-flyout .option {
  display: block;
  width: 100%;
  padding: 4px 10px;
  border: 0;
  background: #fff;
  text-align: left;
  font: 14.67px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.ribbon-flyout .option:hover,
.ribbon-flyout .option.active {
  background: #c7e0f4;
}
</style>
