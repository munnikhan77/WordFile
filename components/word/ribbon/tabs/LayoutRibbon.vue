<script setup>
import { MARGINS, PAGE_SIZES } from '~/constants/word'

const paragraphDialog = useParagraphDialog()

const props = defineProps({
  editor: { type: Object, default: null },
  tick: { type: Number, default: 0 },
  pageSize: { type: String, required: true },
  orientation: { type: String, required: true },
  margins: { type: String, required: true },
  columns: { type: [Number, String], default: 1 },
  lineNumbers: { type: String, default: 'none' },
  hyphenation: { type: Boolean, default: false }
})

const emit = defineEmits([
  'update:pageSize',
  'update:orientation',
  'update:margins',
  'update:columns',
  'update:lineNumbers',
  'update:hyphenation',
  'section-break'
])

const marginOptions = Object.entries(MARGINS).map(([value, item]) => ({
  value,
  label: `${item.label} (${item.t}" margins)`
}))

const sizeOptions = Object.entries(PAGE_SIZES).map(([value, item]) => ({
  value,
  label: item.label
}))

const wrapItems = [
  { id: 'inline', text: 'In Line with Text' },
  { id: 'square', text: 'Square' },
  { id: 'tight', text: 'Tight' },
  { id: 'through', text: 'Through' },
  { id: 'topBottom', text: 'Top and Bottom' },
  { id: 'behind', text: 'Behind Text' },
  { id: 'inFront', text: 'In Front of Text' }
]

const positions = [
  { id: 'tl', label: 'Top Left', wrap: 'square', x: 0, y: 0 },
  { id: 'tc', label: 'Top Center', wrap: 'square', x: 180, y: 0 },
  { id: 'tr', label: 'Top Right', wrap: 'square', x: 360, y: 0 },
  { id: 'ml', label: 'Middle Left', wrap: 'square', x: 0, y: 160 },
  { id: 'mc', label: 'Middle Center', wrap: 'square', x: 180, y: 160 },
  { id: 'mr', label: 'Middle Right', wrap: 'square', x: 360, y: 160 },
  { id: 'bl', label: 'Bottom Left', wrap: 'square', x: 0, y: 320 },
  { id: 'bc', label: 'Bottom Center', wrap: 'square', x: 180, y: 320 },
  { id: 'br', label: 'Bottom Right', wrap: 'square', x: 360, y: 320 }
]

function run(command) {
  if (!props.editor) return
  command(props.editor.chain().focus())
}

/** Delete content on the current hard-break page (GFG delete a page). */
function deleteCurrentPage() {
  if (!props.editor) return
  const { state } = props.editor
  const pos = state.selection.from
  const breaks = []
  state.doc.descendants((node, nodePos) => {
    if (node.type.name === 'pageBreak' || node.type.name === 'autoPageGap') {
      breaks.push(nodePos)
    }
  })
  const before = [...breaks].filter((b) => b < pos).pop()
  const after = breaks.find((b) => b >= pos)
  const from = before != null ? before + 1 : 1
  const to = after != null ? after : state.doc.content.size
  if (to <= from) return
  if (!window.confirm('Delete the content on this page?')) return
  props.editor.chain().focus().deleteRange({ from, to }).run()
}

function paraAttrs() {
  props.tick
  if (!props.editor) return { indent: 0, hanging: 0, rightIndent: 0, spaceBefore: 0, spaceAfter: 8 }
  const type = props.editor.isActive('heading') ? 'heading' : 'paragraph'
  const attrs = props.editor.getAttributes(type) || {}
  const hanging = Math.max(0, -(Number(attrs.firstLine) || 0))
  return {
    // Word shows "Left" as where a hanging paragraph's first line starts (same as the Paragraph dialog)
    indent: Math.max(0, (Number(attrs.indent) || 0) - hanging),
    hanging,
    rightIndent: Number(attrs.rightIndent) || 0,
    spaceBefore: Number(attrs.spaceBefore) || 0,
    spaceAfter: attrs.spaceAfter === null || attrs.spaceAfter === undefined ? 8 : Number(attrs.spaceAfter) || 0
  }
}

function formatInches(value) {
  const n = Number(value) || 0
  if (Math.abs(n) < 0.001) return '0"'
  return `${Number(n.toFixed(2))}"`
}

function formatPts(value) {
  return `${Math.round(Number(value) || 0)} pt`
}

function parseInchesInput(raw) {
  const text = String(raw || '').trim().replace(/"/g, '').replace(/in$/i, '')
  const n = Number(text)
  return Number.isFinite(n) ? Math.max(0, Math.min(6, n)) : 0
}

function parsePtsInput(raw) {
  const text = String(raw || '').trim().replace(/pt$/i, '')
  const n = Number(text)
  return Number.isFinite(n) ? Math.max(0, Math.min(1584, n)) : 0
}

function setLeftIndent(raw) {
  const { hanging } = paraAttrs()
  run((c) => c.setIndentation({ indent: parseInchesInput(raw) + (hanging || 0) }).run())
}

function setRightIndent(raw) {
  run((c) => c.setIndentation({ rightIndent: parseInchesInput(raw) }).run())
}

function bumpIndent(side, dir) {
  const step = 0.1
  const current = paraAttrs()
  if (side === 'left') {
    const left = Math.max(0, Number((current.indent + dir * step).toFixed(2)))
    run((c) => c.setIndentation({ indent: left + (current.hanging || 0) }).run())
  } else {
    run((c) => c.setIndentation({ rightIndent: Math.max(0, Number((current.rightIndent + dir * step).toFixed(2))) }).run())
  }
}

function setSpace(which, raw) {
  const pts = parsePtsInput(raw)
  if (which === 'before') run((c) => c.setIndentation({ spaceBefore: pts }).run())
  else run((c) => c.setIndentation({ spaceAfter: pts }).run())
}

function bumpSpace(which, dir) {
  const step = 6
  const current = paraAttrs()
  const next = Math.max(0, (which === 'before' ? current.spaceBefore : current.spaceAfter) + dir * step)
  setSpace(which, String(next))
}

function imageAttrs() {
  props.tick
  return props.editor?.getAttributes('image') || {}
}

function patchImage(next) {
  if (!props.editor?.isActive('image')) return false
  props.editor.chain().focus().updateAttributes('image', next).run()
  return true
}

function needImage() {
  if (props.editor?.isActive('image')) return true
  window.alert('Select a picture first to use Arrange tools.')
  return false
}

function setWrap(id) {
  if (!needImage()) return
  patchImage({
    wrap: id,
    zIndex: id === 'behind' ? 0 : id === 'inFront' ? 6 : 1,
    offsetX: id === 'inline' ? 0 : imageAttrs().offsetX,
    offsetY: id === 'inline' ? 0 : imageAttrs().offsetY
  })
}

function setPosition(item) {
  if (!needImage()) return
  patchImage({ wrap: item.wrap, offsetX: item.x, offsetY: item.y, zIndex: 2 })
}

function bring(dir) {
  if (!needImage()) return
  const z = Number(imageAttrs().zIndex) || 1
  patchImage({ zIndex: Math.max(0, Math.min(12, z + dir)) })
}

function rotateBy(deg) {
  if (!needImage()) return
  const current = Number(imageAttrs().rotate) || 0
  let next = current + deg
  next = ((next % 360) + 360) % 360
  if (next > 180) next -= 360
  patchImage({ rotate: next })
}

function alignParent(align) {
  run((c) => c.setTextAlign(align).run())
}

function insertColumnBreak() {
  run((c) => c.insertContent('<p style="break-after:column"></p>').run())
}
</script>

<template>
  <div class="layout">
    <RibbonGroup label="Page Setup">
      <RibbonMenu icon="margins" label="Margins" large>
        <RibbonMenuItem
          v-for="option in marginOptions"
          :key="option.value"
          :text="option.label"
          @click="emit('update:margins', option.value)"
        />
      </RibbonMenu>
      <RibbonMenu icon="portrait" label="Orientation" large>
        <RibbonMenuItem text="Portrait" @click="emit('update:orientation', 'portrait')" />
        <RibbonMenuItem text="Landscape" @click="emit('update:orientation', 'landscape')" />
      </RibbonMenu>
      <RibbonMenu icon="size" label="Size" large>
        <RibbonMenuItem
          v-for="option in sizeOptions"
          :key="option.value"
          :text="option.label"
          @click="emit('update:pageSize', option.value)"
        />
      </RibbonMenu>
      <RibbonMenu icon="columns" label="Columns" large>
        <RibbonMenuItem text="One" @click="emit('update:columns', 1)" />
        <RibbonMenuItem
          text="Two (Web Layout)"
          @click="emit('update:columns', 2)"
        />
        <RibbonMenuItem text="Three (Web Layout)" @click="emit('update:columns', 3)" />
        <RibbonMenuItem text="Left (Web Layout)" @click="emit('update:columns', 'left')" />
        <RibbonMenuItem text="Right (Web Layout)" @click="emit('update:columns', 'right')" />
      </RibbonMenu>
      <div class="setup-stack">
        <RibbonMenu icon="breaks" label="Breaks">
          <p class="menu-label">Page Breaks</p>
          <RibbonMenuItem text="Page" @click="run((c) => c.setPageBreak().run())" />
          <RibbonMenuItem text="Column" @click="insertColumnBreak" />
          <RibbonMenuItem text="Text Wrapping" @click="run((c) => c.setHardBreak().run())" />
          <p class="menu-label">Section Breaks</p>
          <RibbonMenuItem text="Next Page" @click="emit('section-break', 'nextPage')" />
          <RibbonMenuItem text="Continuous" @click="emit('section-break', 'continuous')" />
          <RibbonMenuItem text="Even Page" @click="emit('section-break', 'evenPage')" />
          <RibbonMenuItem text="Odd Page" @click="emit('section-break', 'oddPage')" />
          <RibbonMenuItem text="Delete Current Page Content" @click="deleteCurrentPage" />
        </RibbonMenu>
        <RibbonMenu icon="lineNumbers" label="Line Numbers">
          <RibbonMenuItem text="None" @click="emit('update:lineNumbers', 'none')" />
          <RibbonMenuItem text="Continuous" @click="emit('update:lineNumbers', 'continuous')" />
          <RibbonMenuItem text="Restart Each Page" @click="emit('update:lineNumbers', 'restart')" />
          <RibbonMenuItem text="Suppress for Current Paragraph" @click="run((c) => c.updateAttributes('paragraph', { class: 'no-line-num' }).run())" />
        </RibbonMenu>
        <RibbonMenu icon="hyphenation" label="Hyphenation">
          <RibbonMenuItem text="None" @click="emit('update:hyphenation', false)" />
          <RibbonMenuItem text="Automatic" @click="emit('update:hyphenation', true)" />
        </RibbonMenu>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Paragraph" @launch="paragraphDialog.show()">
      <div class="para">
        <div class="para-block">
          <p class="para-title">Indent</p>
          <label class="spin">
            <span>Left:</span>
            <input
              :value="formatInches(paraAttrs().indent)"
              title="Left Indent"
              @change="setLeftIndent($event.target.value)"
              @keydown.enter.prevent="setLeftIndent($event.target.value)"
            />
            <span class="spinners">
              <button type="button" tabindex="-1" @click="bumpIndent('left', 1)">▴</button>
              <button type="button" tabindex="-1" @click="bumpIndent('left', -1)">▾</button>
            </span>
          </label>
          <label class="spin">
            <span>Right:</span>
            <input
              :value="formatInches(paraAttrs().rightIndent)"
              title="Right Indent"
              @change="setRightIndent($event.target.value)"
              @keydown.enter.prevent="setRightIndent($event.target.value)"
            />
            <span class="spinners">
              <button type="button" tabindex="-1" @click="bumpIndent('right', 1)">▴</button>
              <button type="button" tabindex="-1" @click="bumpIndent('right', -1)">▾</button>
            </span>
          </label>
        </div>
        <div class="para-block">
          <p class="para-title">Spacing</p>
          <label class="spin">
            <span>Before:</span>
            <input
              :value="formatPts(paraAttrs().spaceBefore)"
              title="Spacing Before"
              @change="setSpace('before', $event.target.value)"
              @keydown.enter.prevent="setSpace('before', $event.target.value)"
            />
            <span class="spinners">
              <button type="button" tabindex="-1" @click="bumpSpace('before', 1)">▴</button>
              <button type="button" tabindex="-1" @click="bumpSpace('before', -1)">▾</button>
            </span>
          </label>
          <label class="spin">
            <span>After:</span>
            <input
              :value="formatPts(paraAttrs().spaceAfter)"
              title="Spacing After"
              @change="setSpace('after', $event.target.value)"
              @keydown.enter.prevent="setSpace('after', $event.target.value)"
            />
            <span class="spinners">
              <button type="button" tabindex="-1" @click="bumpSpace('after', 1)">▴</button>
              <button type="button" tabindex="-1" @click="bumpSpace('after', -1)">▾</button>
            </span>
          </label>
        </div>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Arrange">
      <RibbonMenu icon="position" label="Position" large>
        <p class="menu-label">With Text Wrapping</p>
        <div class="pos-grid">
          <button
            v-for="item in positions"
            :key="item.id"
            type="button"
            class="pos"
            :title="item.label"
            @click="setPosition(item)"
          />
        </div>
        <RibbonMenuItem text="In Line with Text" @click="setWrap('inline')" />
      </RibbonMenu>
      <RibbonMenu icon="wrap" label="Wrap Text" large>
        <RibbonMenuItem v-for="item in wrapItems" :key="item.id" :text="item.text" @click="setWrap(item.id)" />
      </RibbonMenu>
      <div class="setup-stack">
        <RibbonButton icon="bringForward" label="Bring Forward" @click="bring(1)" />
        <RibbonButton icon="sendBackward" label="Send Backward" @click="bring(-1)" />
        <RibbonButton icon="selectionPane" label="Selection Pane" @click="window.alert('Selection Pane lists floating objects when a picture is selected.')" />
      </div>
      <RibbonMenu icon="alignObjects" label="Align" large>
        <RibbonMenuItem text="Align Left" @click="alignParent('left')" />
        <RibbonMenuItem text="Align Center" @click="alignParent('center')" />
        <RibbonMenuItem text="Align Right" @click="alignParent('right')" />
      </RibbonMenu>
      <RibbonMenu icon="group" label="Group" large>
        <RibbonMenuItem text="Group" @click="window.alert('Group works with multiple selected drawing objects.')" />
        <RibbonMenuItem text="Ungroup" @click="window.alert('Ungroup works with a grouped object.')" />
      </RibbonMenu>
      <RibbonMenu icon="rotate" label="Rotate" large>
        <RibbonMenuItem @click="rotateBy(90)">
          <span class="row"><FluentIcon name="rotateRight" :size="16" /> Rotate Right 90°</span>
        </RibbonMenuItem>
        <RibbonMenuItem @click="rotateBy(-90)">
          <span class="row"><FluentIcon name="rotateLeft" :size="16" /> Rotate Left 90°</span>
        </RibbonMenuItem>
        <RibbonMenuItem
          @click="needImage() && patchImage({ flipV: !imageAttrs().flipV })"
        >
          <span class="row"><FluentIcon name="flipV" :size="16" /> Flip Vertical</span>
        </RibbonMenuItem>
        <RibbonMenuItem
          @click="needImage() && patchImage({ flipH: !imageAttrs().flipH })"
        >
          <span class="row"><FluentIcon name="flipH" :size="16" /> Flip Horizontal</span>
        </RibbonMenuItem>
      </RibbonMenu>
    </RibbonGroup>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  align-items: stretch;
  height: 100%;
  min-width: max-content;
}

.setup-stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-top: 2px;
}

.para {
  display: flex;
  gap: 10px;
  padding: 2px 4px 0;
}

.para-block {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 148px;
}

.para-title {
  margin: 0 0 2px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}

.spin {
  display: grid;
  grid-template-columns: 48px minmax(64px, 1fr) 16px;
  align-items: stretch;
  gap: 0 4px;
  height: 22px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}

.spin > span:first-child {
  display: flex;
  align-items: center;
}

.spin input {
  height: 22px;
  min-width: 0;
  padding: 0 6px;
  border: 1px solid #8a8886;
  border-right: 0;
  background: #fff;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.spin input:focus {
  outline: 1px solid #185abd;
  border-color: #185abd;
}

.spinners {
  display: flex;
  flex-direction: column;
  height: 22px;
  border: 1px solid #8a8886;
}

.spinners button {
  flex: 1;
  padding: 0;
  border: 0;
  background: #fff;
  color: #605e5c;
  font-size: 8px;
  line-height: 1;
  cursor: pointer;
}

.spinners button:hover {
  background: #deecf9;
}

.menu-label {
  margin: 6px 10px 2px;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}

.pos-grid {
  display: grid;
  grid-template-columns: repeat(3, 28px);
  gap: 4px;
  padding: 6px 10px 8px;
}

.pos {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid #c8c6c4;
  background:
    linear-gradient(#a19f9d, #a19f9d) 4px 4px / 8px 6px no-repeat,
    #f3f2f1;
  cursor: pointer;
}

.pos:hover {
  border-color: #185abd;
  background-color: #deecf9;
}

.row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
</style>
