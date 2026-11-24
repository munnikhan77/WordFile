<script setup>
defineProps({
  page: { type: Number, default: 1 },
  pageCount: { type: Number, default: 1 },
  wordCount: { type: Number, default: 0 },
  language: { type: String, default: 'English (United States)' },
  viewMode: { type: String, required: true },
  zoom: { type: Number, required: true }
})

const emit = defineEmits(['update:viewMode', 'update:zoom'])
</script>

<template>
  <footer class="status">
    <div class="left">
      <span class="chip">Page {{ page }} of {{ pageCount }}</span>
      <span class="chip">{{ wordCount }} word{{ wordCount === 1 ? '' : 's' }}</span>
      <span class="chip" title="Spelling and Grammar"><FluentIcon name="proofing" :size="14" /></span>
    </div>
    <div class="right">
      <span class="focus" @click="emit('update:viewMode', viewMode === 'read' ? 'print' : 'read')">Focus</span>
      <RibbonButton icon="printLayout" title="Print Layout" :active="viewMode === 'print'" @click="emit('update:viewMode', 'print')" />
      <RibbonButton icon="webLayout" title="Web Layout" :active="viewMode === 'web'" @click="emit('update:viewMode', 'web')" />
      <RibbonButton icon="readMode" title="Read Mode" :active="viewMode === 'read'" @click="emit('update:viewMode', 'read')" />
      <ZoomControl :zoom="zoom" @update:zoom="emit('update:zoom', $event)" />
    </div>
  </footer>
</template>

<style scoped>
.status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 24px;
  padding: 0 8px;
  background: #f3f2f1;
  border-top: 1px solid #c8c6c4;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}

.left,
.right {
  display: flex;
  align-items: center;
  gap: 0;
}

.chip {
  padding: 0 10px;
  border-right: 1px solid #c8c6c4;
  line-height: 24px;
}

.right {
  gap: 4px;
}

.focus {
  padding: 0 10px;
  cursor: pointer;
  color: #185abd;
}
</style>
