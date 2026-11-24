<script setup>
const props = defineProps({
  editor: { type: Object, default: null },
  theme: { type: String, default: 'office' },
  pageColor: { type: String, default: '#ffffff' },
  watermark: { type: String, default: '' }
})

const emit = defineEmits(['update:theme', 'update:pageColor', 'update:watermark', 'page-border', 'spacing'])

const themes = [
  { id: 'office', label: 'Office', color: '#2F5496', heading: 'Title' },
  { id: 'facet', label: 'Facet', color: '#1D4E89', heading: 'TITLE' },
  { id: 'integral', label: 'Integral', color: '#C00000', heading: 'Title' },
  { id: 'ion', label: 'Ion', color: '#C65911', heading: 'TITLE' },
  { id: 'retrospect', label: 'Retrospect', color: '#548235', heading: 'Title' },
  { id: 'organic', label: 'Organic', color: '#548235', heading: 'Title' },
  { id: 'slice', label: 'Slice', color: '#5B9BD5', heading: 'TITLE' },
  { id: 'ionboardroom', label: 'Ion Boardroom', color: '#833C0C', heading: 'Title' }
]

function applyTheme(theme) {
  emit('update:theme', theme.id)
  if (!props.editor) return
  props.editor.chain().focus().setColor(theme.color).run()
}

function setDefault() {
  emit('update:theme', 'office')
  emit('update:pageColor', '#ffffff')
  emit('update:watermark', '')
  if (!props.editor) return
  props.editor.chain().focus().unsetColor().setFontFamily('Calibri').setFontSize('11pt').run()
}
</script>

<template>
  <div class="design">
    <RibbonGroup label="Document Formatting">
      <RibbonMenu icon="theme" label="Themes" large>
        <RibbonMenuItem v-for="item in themes" :key="item.id" :text="item.label" @click="applyTheme(item)" />
      </RibbonMenu>
      <div class="gallery">
        <button
          v-for="item in themes"
          :key="item.id"
          type="button"
          class="look"
          :class="{ active: theme === item.id }"
          :title="item.label"
          @click="applyTheme(item)"
        >
          <span class="mini">
            <b :style="{ color: item.color }">{{ item.heading }}</b>
            <i /><i /><i />
          </span>
        </button>
      </div>
      <div class="stack">
        <RibbonMenu icon="colorA" label="Colors">
          <RibbonMenuItem v-for="item in themes" :key="item.id" :text="item.label" @click="applyTheme(item)" />
        </RibbonMenu>
        <RibbonMenu icon="wordart" label="Fonts">
          <RibbonMenuItem text="Calibri / Calibri Light" @click="props.editor?.chain().focus().setFontFamily('Calibri').run()" />
          <RibbonMenuItem text="Arial" @click="props.editor?.chain().focus().setFontFamily('Arial').run()" />
          <RibbonMenuItem text="Times New Roman" @click="props.editor?.chain().focus().setFontFamily('Times New Roman').run()" />
        </RibbonMenu>
        <RibbonMenu icon="spacing" label="Paragraph Spacing">
          <RibbonMenuItem text="No Paragraph Space" @click="emit('spacing', '1')" />
          <RibbonMenuItem text="Compact" @click="emit('spacing', '1.15')" />
          <RibbonMenuItem text="Open" @click="emit('spacing', '1.5')" />
          <RibbonMenuItem text="Double" @click="emit('spacing', '2')" />
        </RibbonMenu>
        <RibbonButton icon="effects" label="Effects" @click="window.alert('Theme effects stay on the page as font and heading colors.')" />
        <RibbonButton icon="save" label="Set as Default" @click="setDefault" />
      </div>
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Page Background">
      <RibbonMenu icon="watermark" label="Watermark" large>
        <RibbonMenuItem text="Confidential" @click="emit('update:watermark', 'CONFIDENTIAL')" />
        <RibbonMenuItem text="Draft" @click="emit('update:watermark', 'DRAFT')" />
        <RibbonMenuItem text="Do Not Copy" @click="emit('update:watermark', 'DO NOT COPY')" />
        <RibbonMenuItem text="Remove Watermark" @click="emit('update:watermark', '')" />
      </RibbonMenu>
      <ColorPicker title="Page Color" icon="pageColor" label="Page Color" large mode="theme" @pick="(color) => emit('update:pageColor', color || '#ffffff')" />
      <RibbonMenu icon="pageBorder" label="Page Borders" large>
        <RibbonMenuItem text="Box" @click="emit('page-border', 'box')" />
        <RibbonMenuItem text="Shadow" @click="emit('page-border', 'shadow')" />
        <RibbonMenuItem text="No Border" @click="emit('page-border', 'none')" />
      </RibbonMenu>
    </RibbonGroup>
  </div>
</template>

<style scoped>
.design {
  display: flex;
  align-items: stretch;
  height: 100%;
  width: 100%;
}

.gallery {
  display: flex;
  gap: 3px;
  padding: 2px 4px 0;
  overflow-x: auto;
  flex: 1;
  min-width: 0;
}

.look {
  width: 68px;
  height: 64px;
  padding: 3px;
  border: 1px solid #c8c6c4;
  background: #fff;
  cursor: pointer;
  flex: 0 0 68px;
}

.look.active,
.look:hover {
  border-color: #185abd;
  background: #deecf9;
}

.mini {
  display: block;
  height: 100%;
  padding: 4px 5px;
  background: #fff;
  text-align: left;
}

.mini b {
  display: block;
  font: 300 11px 'Calibri Light', Calibri, Carlito, sans-serif;
  margin-bottom: 4px;
}

.mini i {
  display: block;
  height: 3px;
  margin: 3px 0;
  background: #d0d0d0;
  font-style: normal;
}

.mini i:nth-child(3) {
  width: 80%;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
</style>
