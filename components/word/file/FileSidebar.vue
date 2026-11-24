<script setup>
defineProps({
  current: { type: String, required: true }
})

const emit = defineEmits(['select', 'save', 'close', 'close-doc', 'share', 'home'])

// Word's backstage nav: Home/New/Open, a divider, file commands, then Account/Options pinned to the bottom
const top = [
  { id: 'home', label: 'Home', icon: 'home', action: 'home' },
  { id: 'new', label: 'New', icon: 'newDoc' },
  { id: 'open', label: 'Open', icon: 'folder' }
]

const middle = [
  { id: 'info', label: 'Info', icon: 'info' },
  { id: 'save', label: 'Save', icon: 'save', action: 'save' },
  { id: 'saveas', label: 'Save As', icon: 'saveAs' },
  { id: 'print', label: 'Print', icon: 'print' },
  { id: 'share', label: 'Share', icon: 'share', action: 'share' },
  { id: 'export', label: 'Export', icon: 'exportDoc' },
  { id: 'close-doc', label: 'Close', icon: 'closeDoc', action: 'close-doc' }
]

const bottom = [
  { id: 'account', label: 'Account', icon: 'person' },
  { id: 'options', label: 'Options', icon: 'options' }
]

function onClick(item) {
  if (item.action === 'save') emit('save')
  else if (item.action === 'close-doc') emit('close-doc')
  else if (item.action === 'share') emit('share')
  else if (item.action === 'home') emit('home')
  else emit('select', item.id)
}
</script>

<template>
  <nav class="side">
    <button type="button" class="back" title="Back" @click="emit('close')">
      <FluentIcon name="back" :size="20" />
    </button>
    <button
      v-for="item in top"
      :key="item.id"
      type="button"
      class="item"
      :class="{ active: current === item.id }"
      @click="onClick(item)"
    >
      <FluentIcon :name="item.icon" :size="20" />
      {{ item.label }}
    </button>
    <hr />
    <button
      v-for="item in middle"
      :key="item.id"
      type="button"
      class="item"
      :class="{ active: current === item.id }"
      @click="onClick(item)"
    >
      <FluentIcon :name="item.icon" :size="20" />
      {{ item.label }}
    </button>
    <div class="spacer" />
    <button
      v-for="item in bottom"
      :key="item.id"
      type="button"
      class="item"
      :class="{ active: current === item.id }"
      @click="onClick(item)"
    >
      <FluentIcon :name="item.icon" :size="20" />
      {{ item.label }}
    </button>
  </nav>
</template>

<style scoped>
.side {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  width: 200px;
  padding: 8px 0 12px;
  background: #2b579a;
  color: #fff;
  overflow-y: auto;
}

.back,
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 40px;
  padding: 0 20px;
  border: 0;
  background: transparent;
  color: #fff;
  text-align: left;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.back {
  width: 40px;
  height: 40px;
  min-height: 0;
  margin: 0 0 8px 12px;
  padding: 0;
  justify-content: center;
  border-radius: 50%;
}

.back:hover,
.item:hover {
  background: rgba(255, 255, 255, 0.12);
}

.item.active {
  background: rgba(0, 0, 0, 0.22);
}

hr {
  width: calc(100% - 40px);
  margin: 8px 20px;
  border: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.35);
}

.spacer {
  flex: 1;
  min-height: 16px;
}
</style>
