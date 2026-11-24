<script setup>
import { FONT_FAMILIES, FONT_SIZES } from '~/constants/word'
import { canonicalFont, fontStack, WORD_STYLE_SPECS } from '~/utils/fonts'
import { copyEditorSelection, cutEditorSelection, pasteEditorClipboard, copyImageOnly, selectedImageAttrs } from '~/composables/useEditorClipboard'

const paragraphDialog = useParagraphDialog()

const props = defineProps({
  editor: { type: Object, default: null },
  tick: { type: Number, default: 0 },
  showMarks: { type: Boolean, default: false }
})

const emit = defineEmits(['find', 'replace', 'update:showMarks'])

const fontOptions = FONT_FAMILIES.map((name) => ({
  label: name === 'Calibri' ? 'Calibri (Body)' : name === 'Calibri Light' ? 'Calibri Light (Headings)' : name,
  value: name
}))
const sizeOptions = FONT_SIZES.map((size) => ({ label: String(size), value: String(size) }))
const painter = ref(null)
const customStyles = useCustomStyles()

const fontFamily = computed(() => {
  props.tick
  return canonicalFont(props.editor?.getAttributes('textStyle').fontFamily || 'Calibri')
})

const fontSize = computed(() => {
  props.tick
  const size = props.editor?.getAttributes('textStyle').fontSize || '11pt'
  return String(size).replace('pt', '')
})

const currentStyle = computed(() => {
  props.tick
  if (!props.editor) return 'normal'
  if (props.editor.isActive('heading', { level: 1 })) return 'heading1'
  if (props.editor.isActive('heading', { level: 2 })) return 'heading2'
  if (props.editor.isActive('heading', { level: 3 })) return 'heading3'
  const cls = props.editor.getAttributes('paragraph').class
  return cls || 'normal'
})

function run(command) {
  if (!props.editor) return
  try {
    command(props.editor.chain().focus())
  } catch {
    // Header/footer editor has a smaller schema — commands it lacks are no-ops (as in Word)
  }
}

function isActive(name, attrs) {
  props.tick
  return Boolean(props.editor?.isActive(name, attrs))
}

function currentAlign() {
  props.tick
  if (!props.editor) return 'left'
  const { $from } = props.editor.state.selection
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth)
    if (node.type.name === 'paragraph' || node.type.name === 'heading') {
      return node.attrs.textAlign || 'left'
    }
  }
  return 'left'
}

function setFont(family) {
  run((chain) => chain.setFontFamily(family).run())
}

function setSize(size) {
  run((chain) => chain.setFontSize(`${size}pt`).run())
}

function bumpSize(direction) {
  const current = Number(fontSize.value) || 11
  const next =
    direction > 0
      ? FONT_SIZES.find((size) => size > current) || Math.min(72, current + 1)
      : [...FONT_SIZES].reverse().find((size) => size < current) || Math.max(8, current - 1)
  setSize(next)
}

function applyStyle(style) {
  if (!props.editor) return
  if (style.id?.startsWith('custom-')) {
    customStyles.apply(props.editor, style)
    return
  }
  const spec = WORD_STYLE_SPECS[style.id]
  const chain = props.editor.chain().focus()
  if (style.tag === 'heading') {
    chain.setHeading({ level: style.level })
  } else {
    chain.setParagraph().updateAttributes('paragraph', { class: style.id === 'normal' ? null : style.id })
  }
  if (spec) {
    chain.setFontFamily(spec.fontFamily).setFontSize(spec.fontSize)
    if (spec.italic) chain.setItalic()
    else chain.unsetItalic()
    if (spec.color) chain.setColor(spec.color)
    else chain.unsetColor()
  }
  chain.run()
}

function onApplyStyle(style) {
  applyStyle(style)
}

function createCustomStyle() {
  const created = customStyles.createFromEditor(props.editor)
  if (created) applyStyle(created)
}

function setParaBorder(edge, value) {
  if (!props.editor) return
  const clear = {
    borderTop: null,
    borderRight: null,
    borderBottom: null,
    borderLeft: null
  }
  if (edge === 'clear') {
    props.editor.chain().focus().updateAttributes('paragraph', clear).run()
    return
  }
  if (edge === 'all') {
    props.editor
      .chain()
      .focus()
      .updateAttributes('paragraph', {
        borderTop: value,
        borderRight: value,
        borderBottom: value,
        borderLeft: value
      })
      .run()
    return
  }
  props.editor.chain().focus().updateAttributes('paragraph', { [edge]: value }).run()
}

async function clipboard(action) {
  if (action === 'paste') {
    await pasteEditorClipboard(props.editor)
    return
  }
  if (selectedImageAttrs(props.editor)) {
    if (action === 'cut') await cutEditorSelection(props.editor)
    else await copyImageOnly(props.editor)
    return
  }
  if (action === 'cut') {
    await cutEditorSelection(props.editor)
    return
  }
  await copyEditorSelection(props.editor)
}

function pickFormat() {
  if (!props.editor) return
  painter.value = {
    bold: props.editor.isActive('bold'),
    italic: props.editor.isActive('italic'),
    underline: props.editor.isActive('underline'),
    strike: props.editor.isActive('strike'),
    color: props.editor.getAttributes('textStyle').color,
    fontFamily: props.editor.getAttributes('textStyle').fontFamily,
    fontSize: props.editor.getAttributes('textStyle').fontSize,
    highlight: props.editor.getAttributes('highlight').color
  }
}

watch(() => props.tick, () => {
  if (!painter.value || !props.editor) return
  const { empty } = props.editor.state.selection
  if (empty) return
  const chain = props.editor.chain().focus()
  painter.value.bold ? chain.setBold() : chain.unsetBold()
  painter.value.italic ? chain.setItalic() : chain.unsetItalic()
  painter.value.underline ? chain.setUnderline() : chain.unsetUnderline()
  painter.value.strike ? chain.setStrike() : chain.unsetStrike()
  if (painter.value.fontFamily) chain.setFontFamily(painter.value.fontFamily)
  if (painter.value.fontSize) chain.setFontSize(painter.value.fontSize)
  if (painter.value.color) chain.setColor(painter.value.color)
  if (painter.value.highlight) chain.setHighlight({ color: painter.value.highlight })
  chain.run()
  painter.value = null
})

function changeCase(mode) {
  if (!props.editor) return
  const { from, to, empty } = props.editor.state.selection
  if (empty) return
  const text = props.editor.state.doc.textBetween(from, to, '')
  let next = text
  if (mode === 'upper') next = text.toUpperCase()
  if (mode === 'lower') next = text.toLowerCase()
  if (mode === 'title') {
    next = text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
  }
  if (mode === 'toggle') {
    next = [...text].map((char) => (char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase())).join('')
  }
  props.editor.chain().focus().insertContentAt({ from, to }, next).run()
}

/** Sort selected paragraphs A→Z (GFG Sort Text). */
function sortParagraphs() {
  if (!props.editor) return
  const { state } = props.editor
  const { from, to } = state.selection
  const blocks = []
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.isTextblock && node.type.name !== 'heading') {
      blocks.push({ pos, node, text: node.textContent })
    }
    return node.type.name !== 'table'
  })
  if (blocks.length < 2) {
    // fall back: sort all paragraphs in doc
    const all = []
    state.doc.descendants((node, pos) => {
      if (node.type.name === 'paragraph') all.push({ pos, node, text: node.textContent })
      return node.type.name !== 'table'
    })
    if (all.length < 2) return
    const sorted = [...all].sort((a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base' }))
    let tr = state.tr
    // replace from bottom so positions stay valid
    for (let i = all.length - 1; i >= 0; i -= 1) {
      tr = tr.replaceWith(all[i].pos, all[i].pos + all[i].node.nodeSize, sorted[i].node.copy(sorted[i].node.content))
    }
    props.editor.view.dispatch(tr)
    return
  }
  const sorted = [...blocks].sort((a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base' }))
  let tr = state.tr
  for (let i = blocks.length - 1; i >= 0; i -= 1) {
    tr = tr.replaceWith(blocks[i].pos, blocks[i].pos + blocks[i].node.nodeSize, sorted[i].node.copy(sorted[i].node.content))
  }
  props.editor.view.dispatch(tr)
}

</script>

<template>
  <div class="home">
    <RibbonGroup label="Clipboard">
      <RibbonButton icon="paste" label="Paste" large title="Paste (Ctrl+V)" @click="clipboard('paste')" />
      <div class="stack labels">
        <RibbonButton icon="cut" label="Cut" title="Cut (Ctrl+X)" @click="clipboard('cut')" />
        <RibbonButton icon="copy" label="Copy" title="Copy (Ctrl+C)" @click="clipboard('copy')" />
        <RibbonButton icon="painter" label="Format Painter" title="Format Painter" :active="Boolean(painter)" @click="pickFormat" />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Font">
      <div class="font-block">
        <div class="row">
          <RibbonSelect :model-value="fontFamily" :options="fontOptions" :width="148" font-preview title="Font" @update:model-value="setFont" />
          <RibbonSelect :model-value="fontSize" :options="sizeOptions" :width="48" title="Font Size" @update:model-value="setSize" />
          <RibbonButton icon="grow" title="Grow Font" @click="bumpSize(1)" />
          <RibbonButton icon="shrink" title="Shrink Font" @click="bumpSize(-1)" />
          <RibbonMenu icon="case" title="Change Case">
            <RibbonMenuItem text="Sentence case." @click="changeCase('title')" />
            <RibbonMenuItem text="lowercase" @click="changeCase('lower')" />
            <RibbonMenuItem text="UPPERCASE" @click="changeCase('upper')" />
            <RibbonMenuItem text="tOGGLE cASE" @click="changeCase('toggle')" />
          </RibbonMenu>
          <RibbonButton icon="eraser" title="Clear All Formatting" @click="run((c) => c.clearNodes().unsetAllMarks().setFontFamily('Calibri').setFontSize('11pt').unsetColor().run())" />
        </div>
        <div class="row">
          <RibbonButton icon="bold" title="Bold (Ctrl+B)" :active="isActive('bold')" @click="run((c) => c.toggleBold().run())" />
          <RibbonButton icon="italic" title="Italic (Ctrl+I)" :active="isActive('italic')" @click="run((c) => c.toggleItalic().run())" />
          <RibbonMenu icon="underline" title="Underline" :active="isActive('underline') || isActive('doubleUnderline')">
            <RibbonMenuItem text="Underline" @click="run((c) => c.unsetMark('doubleUnderline').toggleUnderline().run())" />
            <RibbonMenuItem text="Double underline" @click="run((c) => c.unsetUnderline().toggleDoubleUnderline().run())" />
            <RibbonMenuItem text="No underline" @click="run((c) => c.unsetUnderline().unsetMark('doubleUnderline').run())" />
          </RibbonMenu>
          <RibbonButton icon="strike" title="Strikethrough" :active="isActive('strike')" @click="run((c) => c.toggleStrike().run())" />
          <RibbonButton icon="sub" title="Subscript" :active="isActive('subscript')" @click="run((c) => c.toggleSubscript().run())" />
          <RibbonButton icon="super" title="Superscript" :active="isActive('superscript')" @click="run((c) => c.toggleSuperscript().run())" />
          <RibbonButton icon="wordart" title="Text Effects and Typography" @click="run((c) => c.setColor('#2F5496').run())" />
          <ColorPicker
            mode="highlight"
            title="Text Highlight Color"
            icon="highlight"
            @pick="(color) => run((c) => color ? c.setHighlight({ color }).run() : c.unsetHighlight().run())"
          />
          <ColorPicker
            mode="font"
            title="Font Color"
            icon="colorA"
            @pick="(color) => run((c) => color ? c.setColor(color).run() : c.unsetColor().run())"
          />
        </div>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Paragraph" @launch="paragraphDialog.show()">
      <div class="font-block">
        <div class="row">
          <RibbonButton icon="bullets" title="Bullets" :active="isActive('bulletList')" @click="run((c) => c.toggleBulletList().run())" />
          <RibbonButton icon="numbers" title="Numbering" :active="isActive('orderedList')" @click="run((c) => c.toggleOrderedList().run())" />
          <RibbonMenu icon="multilevel" title="Multilevel List">
            <RibbonMenuItem text="Bulleted · Level 1" @click="run((c) => c.toggleBulletList().run())" />
            <RibbonMenuItem text="Increase list level" @click="run((c) => c.sinkListItem('listItem').run())" />
            <RibbonMenuItem text="Decrease list level" @click="run((c) => c.liftListItem('listItem').run())" />
            <RibbonMenuItem text="Numbered · Level 1" @click="run((c) => c.toggleOrderedList().run())" />
          </RibbonMenu>
          <RibbonButton icon="outdent" title="Decrease Indent (Ctrl+Shift+M)" @click="run((c) => c.outdent().run())" />
          <RibbonButton icon="indent" title="Increase Indent (Ctrl+M)" @click="run((c) => c.indent().run())" />
          <RibbonButton icon="sort" title="Sort" @click="sortParagraphs" />
          <RibbonButton icon="checkbox" title="Check Box" @click="run((c) => c.insertCheckbox(false).run())" />
          <RibbonButton icon="pilcrow" title="Show/Hide ¶" :active="showMarks" @click="emit('update:showMarks', !showMarks)" />
        </div>
        <div class="row">
          <RibbonButton icon="alignLeft" title="Align Left (Ctrl+L)" :active="currentAlign() === 'left'" @click="run((c) => c.setTextAlign('left').run())" />
          <RibbonButton icon="alignCenter" title="Center (Ctrl+E)" :active="currentAlign() === 'center'" @click="run((c) => c.setTextAlign('center').run())" />
          <RibbonButton icon="alignRight" title="Align Right (Ctrl+R)" :active="currentAlign() === 'right'" @click="run((c) => c.setTextAlign('right').run())" />
          <RibbonButton icon="alignJustify" title="Justify (Ctrl+J)" :active="currentAlign() === 'justify'" @click="run((c) => c.setTextAlign('justify').run())" />
          <RibbonMenu icon="spacing" title="Line and Paragraph Spacing">
            <RibbonMenuItem text="1.0" @click="run((c) => c.setLineHeight('1').run())" />
            <RibbonMenuItem text="1.15" @click="run((c) => c.setLineHeight('1.15').run())" />
            <RibbonMenuItem text="1.5" @click="run((c) => c.setLineHeight('1.5').run())" />
            <RibbonMenuItem text="2.0" @click="run((c) => c.setLineHeight('2').run())" />
            <RibbonMenuItem text="2.5" @click="run((c) => c.setLineHeight('2.5').run())" />
            <RibbonMenuItem text="3.0" @click="run((c) => c.setLineHeight('3').run())" />
          </RibbonMenu>
          <ColorPicker
            mode="theme"
            title="Shading"
            icon="shading"
            @pick="(color) => run((c) => c.updateAttributes('paragraph', { shading: color || null }).run())"
          />
          <RibbonMenu icon="border" title="Borders">
            <RibbonMenuItem text="Bottom Border" @click="setParaBorder('borderBottom', '1px solid #000')" />
            <RibbonMenuItem text="Top Border" @click="setParaBorder('borderTop', '1px solid #000')" />
            <RibbonMenuItem text="Left Border" @click="setParaBorder('borderLeft', '1px solid #000')" />
            <RibbonMenuItem text="Right Border" @click="setParaBorder('borderRight', '1px solid #000')" />
            <RibbonMenuItem text="Outside Borders" @click="setParaBorder('all', '1px solid #000')" />
            <RibbonMenuItem text="Left Vertical Line" @click="setParaBorder('borderLeft', '2px solid #000')" />
            <RibbonMenuItem text="Right Vertical Line" @click="setParaBorder('borderRight', '2px solid #000')" />
            <RibbonMenuItem text="No Border" @click="setParaBorder('clear')" />
          </RibbonMenu>
        </div>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Styles" class="grow">
      <StyleGallery :active="currentStyle" :custom-styles="customStyles.styles.value" @apply="onApplyStyle" />
      <div class="stack labels">
        <RibbonButton icon="plus" label="New Style" title="Create a Style" @click="createCustomStyle" />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Editing">
      <div class="stack labels">
        <RibbonButton icon="find" label="Find" title="Find (Ctrl+F)" @click="emit('find')" />
        <RibbonButton icon="replace" label="Replace" title="Replace (Ctrl+H)" @click="emit('replace')" />
        <RibbonButton icon="select" label="Select" title="Select All (Ctrl+A)" @click="run((c) => c.selectAll().run())" />
      </div>
    </RibbonGroup>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  align-items: stretch;
  width: 100%;
  /* Word shrinks the Styles gallery before anything scrolls */
  min-width: 0;
  height: 100%;
}

.grow {
  flex: 1 1 0 !important;
  min-width: 190px !important;
}

.grow :deep(.body) {
  width: 100%;
  min-width: 0;
}

.stack {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  gap: 1px;
}

.labels :deep(.ribbon-btn) {
  justify-content: flex-start;
  min-width: 108px;
  height: auto;
  min-height: 22px;
  padding: 2px 6px;
}

.labels :deep(.label) {
  white-space: nowrap;
}

.font-block {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  gap: 4px;
}

.row {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 2px;
}
</style>
