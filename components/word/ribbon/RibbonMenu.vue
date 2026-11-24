<script setup>
defineProps({
  icon: { type: String, default: '' },
  label: { type: String, default: '' },
  title: { type: String, default: '' },
  large: { type: Boolean, default: false },
  caret: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  active: { type: Boolean, default: false }
})

const open = ref(false)
const root = ref(null)
const panel = ref(null)
const pos = ref({})

function place() {
  const box = root.value?.getBoundingClientRect()
  if (!box) return
  pos.value = {
    position: 'fixed',
    top: `${box.bottom}px`,
    left: `${box.left}px`,
    zIndex: 2000
  }
  // Keep the flyout on screen like Word does near the window's right edge
  nextTick(() => {
    const width = panel.value?.offsetWidth || 0
    const maxLeft = window.innerWidth - width - 4
    if (width && box.left > maxLeft) pos.value = { ...pos.value, left: `${Math.max(4, maxLeft)}px` }
  })
}

function toggle() {
  open.value = !open.value
  if (open.value) nextTick(place)
}

function onDocClick(event) {
  if (root.value?.contains(event.target) || panel.value?.contains(event.target)) return
  open.value = false
}

onMounted(() => document.addEventListener('mousedown', onDocClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocClick))

defineExpose({ close: () => { open.value = false } })
</script>

<template>
  <div ref="root" class="menu">
    <RibbonButton
      :icon="icon"
      :label="label"
      :title="title"
      :large="large"
      :caret="caret"
      :disabled="disabled"
      :active="active || open"
      @click="toggle"
    >
      <FluentIcon v-if="!large && !icon && !label" name="chevron" :size="10" />
    </RibbonButton>
    <Teleport to="body">
      <div v-if="open" ref="panel" class="ribbon-menu-flyout" :style="pos" @click="open = false">
        <slot :close="() => { open = false }" />
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.menu {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
}
</style>

<style>
.ribbon-menu-flyout {
  min-width: 180px;
  max-height: min(520px, calc(100vh - 80px));
  overflow: visible;
  padding: 6px 0;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}

.ribbon-menu-flyout .menu-label {
  margin: 8px 14px 4px;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}
</style>
