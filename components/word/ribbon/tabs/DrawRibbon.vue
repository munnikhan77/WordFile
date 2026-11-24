<script setup>
const props = defineProps({
  editor: { type: Object, default: null }
})

function run(command) {
  if (!props.editor) return
  command(props.editor.chain().focus())
}
</script>

<template>
  <div class="simple">
    <RibbonGroup label="Drawing Tools">
      <RibbonButton icon="pen" label="Text Highlight" large @click="run((c) => c.toggleHighlight({ color: '#FFFF00' }).run())" />
      <RibbonButton icon="shape" label="Box Border" large @click="run((c) => c.setHorizontalRule().run())" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.simple {
  display: flex;
  height: 100%;
}
</style>
