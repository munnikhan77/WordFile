<script setup>
defineProps({
  headings: { type: Array, default: () => [] }
})

const emit = defineEmits(['jump', 'close'])
</script>

<template>
  <aside class="pane">
    <header class="head">
      <strong>Navigation</strong>
      <RibbonButton icon="close" title="Close" @click="emit('close')" />
    </header>
    <p v-if="!headings.length" class="empty">Headings in this document will appear here.</p>
    <button
      v-for="item in headings"
      :key="item.pos"
      type="button"
      class="heading"
      :style="{ paddingLeft: 10 + item.level * 12 + 'px' }"
      @click="emit('jump', item.pos)"
    >
      {{ item.text }}
    </button>
  </aside>
</template>

<style scoped>
.pane {
  width: 240px;
  background: #fff;
  border-right: 1px solid #c8c6c4;
  overflow: auto;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 8px 8px 12px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  border-bottom: 1px solid #edebe9;
}

.empty {
  padding: 16px;
  color: #616161;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.heading {
  display: block;
  width: 100%;
  padding: 6px 12px;
  border: 0;
  background: transparent;
  text-align: left;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.heading:hover {
  background: #deecf9;
}
</style>
