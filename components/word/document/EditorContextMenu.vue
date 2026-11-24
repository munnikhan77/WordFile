<script setup>
defineProps({
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  open: { type: Boolean, default: false }
})

const emit = defineEmits(['cut', 'copy', 'paste', 'bold', 'italic', 'underline', 'link', 'close'])
const paragraphDialog = useParagraphDialog()

/** Word right-click ▸ Paragraph... */
function openParagraph() {
  if (picking) return
  picking = true
  emit('close')
  paragraphDialog.show()
  setTimeout(() => {
    picking = false
  }, 0)
}

let picking = false
function pick(action) {
  if (picking) return
  picking = true
  emit('close')
  emit(action)
  setTimeout(() => {
    picking = false
  }, 0)
}
</script>

<template>
  <div v-if="open" class="menu" :style="{ left: x + 'px', top: y + 'px' }" @mousedown.prevent.stop>
    <RibbonMenuItem text="Cut" @mousedown.prevent.stop="pick('cut')" @click="pick('cut')" />
    <RibbonMenuItem text="Copy" @mousedown.prevent.stop="pick('copy')" @click="pick('copy')" />
    <RibbonMenuItem text="Paste" @mousedown.prevent.stop="pick('paste')" @click="pick('paste')" />
    <div class="line" />
    <RibbonMenuItem text="Bold" @mousedown.prevent.stop="pick('bold')" @click="pick('bold')" />
    <RibbonMenuItem text="Italic" @mousedown.prevent.stop="pick('italic')" @click="pick('italic')" />
    <RibbonMenuItem text="Underline" @mousedown.prevent.stop="pick('underline')" @click="pick('underline')" />
    <div class="line" />
    <RibbonMenuItem text="Paragraph..." @mousedown.prevent.stop="openParagraph" @click="openParagraph" />
    <div class="line" />
    <RibbonMenuItem text="Hyperlink..." @mousedown.prevent.stop="pick('link')" @click="pick('link')" />
  </div>
</template>

<style scoped>
.menu {
  position: fixed;
  z-index: 80;
  min-width: 180px;
  padding: 4px 0;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}

.line {
  height: 1px;
  margin: 4px 0;
  background: #edebe9;
}
</style>
