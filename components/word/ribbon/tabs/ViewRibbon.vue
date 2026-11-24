<script setup>
defineProps({
  viewMode: { type: String, required: true },
  showRuler: { type: Boolean, required: true },
  showNav: { type: Boolean, required: true },
  zoom: { type: Number, required: true },
  showGrid: { type: Boolean, default: false },
  pageMovement: { type: String, default: 'vertical' }
})

const emit = defineEmits([
  'update:viewMode',
  'update:showRuler',
  'update:showNav',
  'update:zoom',
  'update:showGrid',
  'update:pageMovement',
  'focus',
  'new-window'
])
</script>

<template>
  <div class="view">
    <RibbonGroup label="Views">
      <RibbonButton icon="readMode" title="Read Mode" :label="'Read\nMode'" large :active="viewMode === 'read'" @click="emit('update:viewMode', 'read')" />
      <RibbonButton icon="printLayout" title="Print Layout" :label="'Print\nLayout'" large :active="viewMode === 'print'" @click="emit('update:viewMode', 'print')" />
      <RibbonButton icon="webLayout" title="Web Layout" :label="'Web\nLayout'" large :active="viewMode === 'web'" @click="emit('update:viewMode', 'web')" />
      <RibbonButton icon="outline" label="Outline" large :active="viewMode === 'outline'" @click="emit('update:viewMode', 'outline')" />
      <RibbonButton icon="draft" label="Draft" large :active="viewMode === 'draft'" @click="emit('update:viewMode', 'draft')" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Immersive">
      <RibbonButton icon="focus" label="Focus" large @click="emit('focus')" />
      <RibbonButton icon="immersive" title="Immersive Reader" :label="'Immersive\nReader'" large @click="emit('update:viewMode', 'read')" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Page Movement">
      <RibbonButton icon="printLayout" label="Vertical" large :active="pageMovement === 'vertical'" @click="emit('update:pageMovement', 'vertical')" />
      <RibbonButton icon="side" title="Side to Side" :label="'Side\nto Side'" large :active="pageMovement === 'side'" @click="emit('update:pageMovement', 'side')" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Show">
      <div class="stack">
        <label class="check"><input type="checkbox" :checked="showRuler" @change="emit('update:showRuler', $event.target.checked)" /> Ruler</label>
        <label class="check"><input type="checkbox" :checked="showGrid" @change="emit('update:showGrid', $event.target.checked)" /> Gridlines</label>
        <label class="check"><input type="checkbox" :checked="showNav" @change="emit('update:showNav', $event.target.checked)" /> Navigation Pane</label>
      </div>
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Zoom">
      <RibbonButton icon="zoomIn" label="Zoom" large @click="emit('update:zoom', 100)" />
      <RibbonButton icon="blankPage" label="100%" large @click="emit('update:zoom', 100)" />
      <div class="stack">
        <RibbonButton icon="onePage" label="One Page" @click="emit('update:zoom', 90)" />
        <RibbonButton icon="window" label="Multiple Pages" @click="emit('update:zoom', 70)" />
        <RibbonButton icon="size" label="Page Width" @click="emit('update:zoom', 120)" />
      </div>
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Window">
      <div class="grid">
        <RibbonButton icon="plus" label="New Window" @click="emit('new-window')" />
        <RibbonButton icon="window" label="Arrange All" @click="emit('new-window')" />
        <RibbonButton icon="split" label="Split" @click="emit('update:showNav', true)" />
        <RibbonButton icon="side" label="View Side by Side" @click="emit('update:pageMovement', 'side')" />
        <RibbonButton icon="side" label="Synchronous Scrolling" @click="emit('update:pageMovement', 'side')" />
        <RibbonButton icon="window" label="Reset Window Position" @click="emit('update:zoom', 100)" />
      </div>
      <RibbonButton icon="switchWindows" title="Switch Windows" :label="'Switch\nWindows'" large @click="emit('new-window')" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Macros">
      <RibbonButton icon="macros" label="Macros" large @click="window.alert('Recorded macros are not available in WordFile. Use the ribbon commands instead.')" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="SharePoint">
      <RibbonButton icon="sharepoint" label="Properties" large @click="window.alert('Document properties are stored with the local .docx file.')" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.view {
  display: flex;
  align-items: stretch;
  height: 100%;
  overflow-x: auto;
}

.stack,
.grid {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(3, auto);
}

/* Word breaks large-button labels onto two lines */
.view :deep(.ribbon-btn.large) {
  min-width: 44px;
  padding: 4px 4px 2px;
}

.view :deep(.ribbon-btn.large .label) {
  white-space: pre-line;
}

.stack :deep(.ribbon-btn),
.grid :deep(.ribbon-btn) {
  justify-content: flex-start;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px 0;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}
</style>
