<script setup>
const emit = defineEmits(['find', 'file'])
</script>

<template>
  <div class="help">
    <RibbonGroup label="Help">
      <RibbonButton icon="help" label="Help" large title="Word keyboard shortcuts" @click="window.alert('Ctrl+B Bold\nCtrl+I Italic\nCtrl+U Underline\nCtrl+S Save\nCtrl+P Print\nCtrl+F Find\nCtrl+H Replace\nCtrl+Z Undo\nCtrl+Y Redo\nCtrl+K Link\nCtrl+Enter Page break')" />
      <RibbonButton icon="info" label="About Word" large @click="window.alert('WordFile\nA Microsoft Word-style editor for the browser.')" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Training">
      <RibbonButton icon="find" label="Tell me" large @click="emit('find')" />
      <RibbonButton icon="file" label="New" large @click="emit('file')" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.help {
  display: flex;
  height: 100%;
}
</style>
