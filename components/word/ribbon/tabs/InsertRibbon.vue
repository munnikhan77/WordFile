<script setup>
import { NodeSelection, TextSelection } from '@tiptap/pm/state'
import { EQUATION_PRESETS } from '~/utils/tiptap'
import { SHAPE_GALLERY, LINE_KINDS, svgFor } from '~/utils/tiptap/shape'
import { FOOTER_GALLERY, HEADER_GALLERY } from '~/utils/headerFooter'
import { captureScreenFrame } from '~/utils/screenCapture'
import { importDocxFile } from '~/utils/office/importDocx'

const props = defineProps({
  editor: { type: Object, default: null }
})

const emit = defineEmits([
  'toggle-header',
  'toggle-footer',
  'page-numbers',
  'remove-page-numbers',
  'comment',
  'share',
  'cross-ref',
  'insert-header',
  'insert-footer',
  'remove-header',
  'remove-footer'
])

const imageInput = ref(null)
const objectInput = ref(null)
const textFileInput = ref(null)
const { blocks: quickParts, insert: insertBuildingBlock, saveSelection: saveQuickPartSelection, remove: removeQuickPart, refresh: refreshQuickParts } = useBuildingBlocks()
refreshQuickParts()
const { recent: recentSymbols, use: useSymbol } = useRecentSymbols()
const { mine: myAddins, openPane, install: installAddin } = useAddins()

/** Which modal dialog is open (only one at a time, like Word). */
const dialog = ref(null)
const dialogArg = ref(null)
function openDialog(name, arg = null) {
  leaveSelectedGraphic()
  dialogArg.value = arg
  dialog.value = name
}
function closeDialog() {
  dialog.value = null
}

/**
 * Word inserts after a selected picture/shape instead of replacing it:
 * move the caret into the paragraph following the object (creating one if needed).
 */
function leaveSelectedGraphic() {
  const ed = props.editor
  const sel = ed?.state.selection
  if (!(sel instanceof NodeSelection) || !sel.node.isBlock) return
  const tr = ed.state.tr
  const after = sel.to
  if (!tr.doc.resolve(after).nodeAfter?.isTextblock) tr.insert(after, ed.state.schema.nodes.paragraph.create())
  tr.setSelection(TextSelection.create(tr.doc, after + 1))
  ed.view.dispatch(tr)
}

function run(command) {
  if (!props.editor) return
  leaveSelectedGraphic()
  command(props.editor.chain().focus())
}

function insertHtml(html) {
  run((chain) => chain.insertContent(html).run())
}

// ---------------------------------------------------------------- Pages

const COVER_PAGES = [
  { id: 'title', label: 'Austin' },
  { id: 'banded', label: 'Banded' },
  { id: 'sidebar', label: 'Sideline' },
  { id: 'facet', label: 'Facet' }
]

function coverHtml(variant) {
  const date = new Date().toLocaleDateString()
  if (variant === 'sidebar') {
    return `<table class="cover-page" style="width:100%;border:none"><tr><td style="width:30%;background:#2b579a;color:#fff;padding:24px;border:none"><p class="title" style="color:#fff">[Document title]</p></td><td style="padding:24px;border:none"><p class="subtitle">[Document subtitle]</p><p>[Author name]<br>${date}</p></td></tr></table>`
  }
  if (variant === 'banded') {
    return `<p class="title cover-page" style="text-align:center">[DOCUMENT TITLE]</p><p class="subtitle cover-page" style="text-align:center">[Author name] · ${date}</p>`
  }
  if (variant === 'facet') {
    return `<p class="cover-page"></p><p class="title cover-page" style="text-align:right">[Document title]</p><p class="subtitle cover-page" style="text-align:right">[Document subtitle]</p><p class="cover-page" style="text-align:right">[Abstract — draw your reader in with an engaging abstract.]</p>`
  }
  return `<p class="title cover-page">[Document title]</p><p class="subtitle cover-page">[Document subtitle]</p><p class="cover-page">[Author name]<br>${date}</p>`
}

/** Word always places a cover page at the start of the document, replacing any existing one. */
function coverPage(variant) {
  if (!props.editor) return
  removeCoverPage(false)
  props.editor
    .chain()
    .focus()
    .insertContentAt(0, `${coverHtml(variant)}<div data-page-break class="page-break"></div>`)
    .setTextSelection(1)
    .scrollIntoView()
    .run()
}

function isCoverNode(node) {
  return /\bcover-page\b/.test(node?.attrs?.class || '')
}

function removeCoverPage(focus = true) {
  const ed = props.editor
  if (!ed) return
  const doc = ed.state.doc
  if (!isCoverNode(doc.firstChild)) return
  let end = 0
  let done = false
  doc.forEach((node, offset) => {
    if (done) return
    if (isCoverNode(node)) end = offset + node.nodeSize
    else if (node.type.name === 'pageBreak') {
      end = offset + node.nodeSize
      done = true
    } else done = true
  })
  const chain = ed.chain()
  if (focus) chain.focus()
  chain.deleteRange({ from: 0, to: end }).run()
}

/** Word Blank Page: break, empty page, break — caret lands on the blank page. */
function blankPage() {
  run((chain) =>
    chain
      .setPageBreak()
      .command(({ tr, state }) => {
        const $from = tr.selection.$from
        if ($from.depth < 1) return false
        const before = $from.before(1)
        tr.insert(before, [state.schema.nodes.paragraph.create(), state.schema.nodes.pageBreak.create()])
        tr.setSelection(TextSelection.create(tr.doc, before + 1))
        return true
      })
      .run()
  )
}

// ---------------------------------------------------------------- Tables

function insertTable(size) {
  run((chain) => chain.insertTable({ rows: size.rows, cols: size.cols, withHeaderRow: size.withHeaderRow ?? true }).run())
}

/** Convert Text to Table: each selected paragraph is a row, tabs/commas split columns. */
function convertTextToTable() {
  const ed = props.editor
  if (!ed) return
  const { from, to, empty } = ed.state.selection
  if (empty) {
    window.alert('Select the text you want to convert to a table.')
    return
  }
  const text = ed.state.doc.textBetween(from, to, '\n', '\t')
  const lines = text.split('\n').filter((l) => l.trim())
  const sep = lines.some((l) => l.includes('\t')) ? '\t' : ','
  const rows = lines.map((l) => l.split(sep).map((c) => c.trim()))
  const cols = Math.max(...rows.map((r) => r.length))
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const html = `<table class="table-grid">${rows
    .map((r) => `<tr>${Array.from({ length: cols }, (_, i) => `<td><p>${esc(r[i] || '')}</p></td>`).join('')}</tr>`)
    .join('')}</table>`
  ed.chain().focus().deleteSelection().insertContent(html).run()
}

const QUICK_TABLES = [
  {
    label: 'Calendar',
    html: () => {
      const d = new Date()
      const first = new Date(d.getFullYear(), d.getMonth(), 1).getDay()
      const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
      const cells = [...Array(first).fill(''), ...Array.from({ length: days }, (_, i) => String(i + 1))]
      while (cells.length % 7) cells.push('')
      const weeks = []
      for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
      const month = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
      return `<p class="subtitle">${month}</p><table class="table-grid"><tr>${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<th>${x}</th>`).join('')}</tr>${weeks.map((w) => `<tr>${w.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`
    }
  },
  {
    label: 'Double Table',
    html: () =>
      '<table class="table-grid"><tr><th>College</th><th>New students</th><th>Graduating students</th><th>Change</th></tr><tr><td>Cedar University</td><td>110</td><td>103</td><td>+7</td></tr><tr><td>Elm College</td><td>223</td><td>214</td><td>+9</td></tr><tr><td>Maple Academy</td><td>197</td><td>120</td><td>+77</td></tr></table>'
  },
  {
    label: 'Matrix',
    html: () =>
      '<table class="table-grid"><tr><th>City or Town</th><th>Point A</th><th>Point B</th><th>Point C</th></tr><tr><td>Point A</td><td>—</td><td></td><td></td></tr><tr><td>Point B</td><td>87</td><td>—</td><td></td></tr><tr><td>Point C</td><td>64</td><td>56</td><td>—</td></tr></table>'
  },
  {
    label: 'Tabular List',
    html: () =>
      '<table class="table-banded"><tr><th>Item</th><th>Needed</th></tr><tr><td>Books</td><td>1</td></tr><tr><td>Magazines</td><td>3</td></tr><tr><td>Notebooks</td><td>1</td></tr><tr><td>Paper pads</td><td>1</td></tr></table>'
  }
]

// ---------------------------------------------------------------- Illustrations

function onImage(event) {
  const files = Array.from(event.target.files || [])
  if (props.editor) files.forEach((file) => insertImageFile(props.editor, file))
  event.target.value = ''
}

function insertShapeKind(kind) {
  run((chain) =>
    chain
      .insertShape(LINE_KINDS.has(kind) ? { kind, fill: 'transparent', stroke: '#4472C4', height: 40 } : { kind, fill: '#4472C4', stroke: '#2F528F' })
      .run()
  )
}

function shapeThumb(kind) {
  return svgFor(kind, LINE_KINDS.has(kind) ? 'none' : '#ffffff', '#404040')
}

const screenClip = ref(null)

async function screenshotWindow() {
  const frame = await captureScreenFrame()
  if (frame) insertCaptured(frame)
}

async function screenClipping() {
  const frame = await captureScreenFrame()
  if (frame) screenClip.value = frame
}

function insertCaptured(frame) {
  screenClip.value = null
  const maxW = 600
  const scale = Math.min(1, maxW / frame.width)
  run((chain) =>
    chain.setImage({ src: frame.src, width: Math.round(frame.width * scale), height: Math.round(frame.height * scale), alt: 'Screenshot' }).run()
  )
}

// ---------------------------------------------------------------- Add-ins / Media

function openWikipedia() {
  installAddin('wikipedia')
}

function openAddin(id) {
  openPane.value = id
}

// ---------------------------------------------------------------- Header & Footer

function headerPreview(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || '[Type here]'
}

// ---------------------------------------------------------------- Text

function insertTextBox(kind = 'simple') {
  const styles = {
    simple: { fill: '#ffffff', borderColor: '#000000' },
    filled: { fill: '#DEEBF7', borderColor: '#4472C4' },
    accent: { fill: '#4472C4', borderColor: '#2F528F' },
    quote: { fill: '#ffffff', borderColor: '#ED7D31' }
  }
  run((chain) => chain.insertTextBox(styles[kind] || styles.simple).run())
}

const WORDART = [
  { preset: 'fill', style: 'color:#2b579a;font-weight:700' },
  { preset: 'outline', style: 'color:transparent;-webkit-text-stroke:1px #2b579a;font-weight:700' },
  { preset: 'shadow', style: 'color:#2b579a;text-shadow:2px 2px 0 #c8c6c4;font-weight:700' },
  { preset: 'gradient', style: 'background:linear-gradient(90deg,#2b579a,#5b9bd5);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:700' },
  { preset: 'glow', style: 'color:#2b579a;text-shadow:0 0 6px #5b9bd5;font-weight:700' }
]

/** WordArt: style the selection, or insert "Your text here" selected so typing replaces it. */
function insertWordArt(preset) {
  const ed = props.editor
  if (!ed) return
  const { empty, from } = ed.state.selection
  if (!empty) {
    ed.chain().focus().setTextEffect(preset).run()
    return
  }
  const text = 'Your text here'
  ed.chain()
    .focus()
    .insertContent(text)
    .setTextSelection({ from, to: from + text.length })
    .setTextEffect(preset)
    .run()
}

const dropCap = reactive({ position: 'dropped', lines: 3 })

function currentDropCap() {
  const cls = props.editor?.getAttributes('paragraph')?.class || ''
  const m = cls.match(/dropcap-(dropped|margin)/)
  const l = cls.match(/dc-lines-(\d)/)
  return { position: m ? m[1] : 'none', lines: l ? Number(l[1]) : 3 }
}

function setDropCap(position, lines = 3) {
  const ed = props.editor
  if (!ed) return
  const cls = (ed.getAttributes('paragraph')?.class || '').replace(/\s*(dropcap-\S+|dc-lines-\d)\s*/g, ' ').trim()
  const next = position === 'none' ? cls : `${cls} dropcap-${position}${lines !== 3 ? ` dc-lines-${lines}` : ''}`.trim()
  ed.chain().focus().updateAttributes('paragraph', { class: next || null }).run()
}

function openDropCapOptions() {
  Object.assign(dropCap, currentDropCap())
  if (dropCap.position === 'none') dropCap.lines = 3
  openDialog('dropcap')
}

const newPartName = ref('')
function openSaveQuickPart() {
  const ed = props.editor
  if (!ed || ed.state.selection.empty) {
    window.alert('Select the text you want to save to the Quick Part Gallery.')
    return
  }
  const { from, to } = ed.state.selection
  newPartName.value = ed.state.doc.textBetween(from, to, ' ').trim().split(/\s+/).slice(0, 3).join(' ') || 'My Quick Part'
  openDialog('quickpart')
}

function saveQuickPart() {
  if (!newPartName.value.trim()) return
  saveQuickPartSelection(props.editor, newPartName.value.trim())
  closeDialog()
}

function insertDocProperty(label) {
  const values = {
    Author: (() => {
      try {
        return localStorage.getItem('wordfile:author') || 'Author'
      } catch {
        return 'Author'
      }
    })(),
    Title: document.title.replace(/\s*-\s*Word$/, '') || 'Document1',
    Company: '[Company]',
    Subject: '[Subject]'
  }
  insertHtml(values[label] || label)
}

function onObjectFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || !props.editor) return
  if (file.size > 10 * 1024 * 1024) {
    window.alert('This file is too large to embed (10 MB maximum).')
    return
  }
  if (file.type.startsWith('image/')) {
    insertImageFile(props.editor, file)
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    props.editor
      .chain()
      .focus()
      .insertContent({
        type: 'text',
        text: `📄 ${file.name}`,
        marks: [{ type: 'link', attrs: { href: String(reader.result), title: `${file.name} — Ctrl+Click to open` } }]
      })
      .insertContent(' ')
      .run()
  }
  reader.readAsDataURL(file)
}

/** Object › Text from File: inserts the content of .docx / .txt / .html files at the cursor. */
async function onTextFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || !props.editor) return
  try {
    let html = ''
    if (/\.docx$/i.test(file.name)) html = (await importDocxFile(file)).html
    else if (/\.html?$/i.test(file.name)) html = new DOMParser().parseFromString(await file.text(), 'text/html').body.innerHTML
    else {
      const text = await file.text()
      html = text
        .split(/\r?\n/)
        .map((l) => `<p>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`)
        .join('')
    }
    props.editor.chain().focus().insertContent(html).run()
  } catch {
    window.alert(`Word couldn't read ${file.name}.`)
  }
}

// ---------------------------------------------------------------- Symbols

const EQUATION_GALLERY = [
  { id: 'quadratic', label: 'Quadratic Formula' },
  { id: 'pythagoras', label: 'Pythagorean Theorem' },
  { id: 'sum', label: 'Sum of Series' },
  { id: 'integral', label: 'Integral' },
  { id: 'fraction', label: 'Fraction' },
  { id: 'limit', label: 'Limit' }
]

function insertEquationPreset(id) {
  run((chain) => chain.insertEquation(id, true).run())
}

function insertSymbol(char) {
  insertHtml(char)
  useSymbol(char)
}
</script>

<template>
  <div class="insert">
    <!-- Pages -->
    <RibbonGroup label="Pages" :launcher="false">
      <div class="stack">
        <RibbonMenu icon="coverPage" label="Cover Page" caret>
          <p class="menu-label">Built-in</p>
          <div class="cover-grid">
            <button v-for="c in COVER_PAGES" :key="c.id" type="button" class="cover" :class="c.id" @click="coverPage(c.id)">
              <span class="sheet"><i /><b /><b /><em /></span>
              <span>{{ c.label }}</span>
            </button>
          </div>
          <hr />
          <RibbonMenuItem @click="removeCoverPage()"><FluentIcon name="removeItem" :size="16" /> Remove Current Cover Page</RibbonMenuItem>
        </RibbonMenu>
        <RibbonButton icon="blankPage" label="Blank Page" @click="blankPage" />
        <RibbonButton icon="pageBreak" label="Page Break" title="Page Break (Ctrl+Enter)" @click="run((c) => c.setPageBreak().run())" />
      </div>
    </RibbonGroup>
    <RibbonDivider />

    <!-- Tables -->
    <RibbonGroup label="Tables" :launcher="false">
      <TablePicker @insert="insertTable">
        <hr />
        <RibbonMenuItem @click="openDialog('table')"><FluentIcon name="table" :size="16" /> Insert Table...</RibbonMenuItem>
        <RibbonMenuItem @click="openDialog('table')"><FluentIcon name="drawTable" :size="16" /> Draw Table</RibbonMenuItem>
        <RibbonMenuItem @click="convertTextToTable"><FluentIcon name="convertTable" :size="16" /> Convert Text to Table...</RibbonMenuItem>
        <RibbonMenuItem @click="insertTable({ rows: 5, cols: 4, withHeaderRow: true })"><FluentIcon name="excel" :size="16" /> Excel Spreadsheet</RibbonMenuItem>
        <p class="menu-label">Quick Tables</p>
        <RibbonMenuItem v-for="q in QUICK_TABLES" :key="q.label" @click="insertHtml(q.html())"><FluentIcon name="quickTable" :size="16" /> {{ q.label }}</RibbonMenuItem>
      </TablePicker>
    </RibbonGroup>
    <RibbonDivider />

    <!-- Illustrations -->
    <RibbonGroup label="Illustrations" :launcher="false">
      <RibbonMenu icon="picture" label="Pictures" large caret>
        <p class="menu-label">Insert Picture From</p>
        <RibbonMenuItem @click="imageInput?.click()"><FluentIcon name="computer" :size="16" /> This Device...</RibbonMenuItem>
        <RibbonMenuItem @click="openDialog('icons')"><FluentIcon name="stockImages" :size="16" /> Stock Images...</RibbonMenuItem>
        <RibbonMenuItem @click="openWikipedia"><FluentIcon name="onlinePictures" :size="16" /> Online Pictures...</RibbonMenuItem>
      </RibbonMenu>
      <div class="stack">
        <RibbonMenu icon="shapes" label="Shapes" caret>
          <div class="shape-gallery">
            <template v-for="group in SHAPE_GALLERY" :key="group.title">
              <p class="menu-label">{{ group.title }}</p>
              <div class="shape-row">
                <button
                  v-for="item in group.items"
                  :key="group.title + item.kind"
                  type="button"
                  class="shape"
                  :title="item.label"
                  @click="insertShapeKind(item.kind)"
                  v-html="shapeThumb(item.kind)"
                />
              </div>
            </template>
          </div>
        </RibbonMenu>
        <RibbonButton icon="icons" label="Icons" @click="openDialog('icons')" />
        <RibbonMenu icon="models" label="3D Models" caret>
          <RibbonMenuItem @click="openDialog('model3d', 'device')"><FluentIcon name="computer" :size="16" /> This Device...</RibbonMenuItem>
          <RibbonMenuItem @click="openDialog('model3d', 'stock')"><FluentIcon name="models" :size="16" /> Stock 3D Models...</RibbonMenuItem>
        </RibbonMenu>
      </div>
      <div class="stack">
        <RibbonButton icon="smartart" label="SmartArt" @click="openDialog('smartart')" />
        <RibbonButton icon="chart" label="Chart" @click="openDialog('chart')" />
        <RibbonMenu icon="screenshot" label="Screenshot" caret>
          <p class="menu-label">Available Windows</p>
          <RibbonMenuItem @click="screenshotWindow"><FluentIcon name="window" :size="16" /> Choose a window or screen...</RibbonMenuItem>
          <hr />
          <RibbonMenuItem @click="screenClipping"><FluentIcon name="crop" :size="16" /> Screen Clipping</RibbonMenuItem>
        </RibbonMenu>
      </div>
      <input ref="imageInput" class="hidden" type="file" accept="image/*" multiple @change="onImage" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Add-ins -->
    <RibbonGroup label="Add-ins" :launcher="false">
      <div class="stack center">
        <RibbonButton icon="getAddins" label="Get Add-ins" @click="openDialog('addins', 'store')" />
        <RibbonMenu icon="myAddins" label="My Add-ins" caret>
          <p class="menu-label">Recently Used Add-ins</p>
          <RibbonMenuItem v-for="a in myAddins" :key="a.id" @click="openAddin(a.id)"><FluentIcon :name="a.icon" :size="16" /> {{ a.name }}</RibbonMenuItem>
          <p v-if="!myAddins.length" class="menu-empty">No add-ins yet</p>
          <hr />
          <RibbonMenuItem @click="openDialog('addins', 'mine')">See My Add-ins...</RibbonMenuItem>
        </RibbonMenu>
      </div>
      <RibbonButton icon="wikipediaW" label="Wikipedia" large @click="openWikipedia" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Media -->
    <RibbonGroup label="Media" :launcher="false">
      <RibbonButton icon="onlineVideo" label="Online Videos" large @click="openDialog('video')" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Links -->
    <RibbonGroup label="Links" :launcher="false">
      <div class="stack">
        <RibbonButton icon="link" label="Link" title="Add a Hyperlink (Ctrl+K)" @click="openDialog('link')" />
        <RibbonButton icon="bookmark" label="Bookmark" @click="openDialog('bookmark')" />
        <RibbonButton icon="crossref" label="Cross-reference" @click="emit('cross-ref')" />
      </div>
    </RibbonGroup>
    <RibbonDivider />

    <!-- Comments -->
    <RibbonGroup label="Comments" :launcher="false">
      <RibbonButton icon="newComment" label="Comment" large title="New Comment (Ctrl+Alt+M)" @click="emit('comment')" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Header & Footer -->
    <RibbonGroup label="Header & Footer" :launcher="false">
      <div class="stack">
        <RibbonMenu icon="header" label="Header" caret>
          <p class="menu-label">Built-in</p>
          <button v-for="item in HEADER_GALLERY" :key="item.id" type="button" class="hf-item" @click="emit('insert-header', item.html)">
            <span class="hf-name">{{ item.label }}</span>
            <span class="hf-prev">{{ headerPreview(item.html) }}</span>
          </button>
          <hr />
          <RibbonMenuItem @click="emit('toggle-header')"><FluentIcon name="editItem" :size="16" /> Edit Header</RibbonMenuItem>
          <RibbonMenuItem @click="emit('remove-header')"><FluentIcon name="removeItem" :size="16" /> Remove Header</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="footer" label="Footer" caret>
          <p class="menu-label">Built-in</p>
          <button v-for="item in FOOTER_GALLERY" :key="item.id" type="button" class="hf-item" @click="emit('insert-footer', item.html)">
            <span class="hf-name">{{ item.label }}</span>
            <span class="hf-prev">{{ headerPreview(item.html) }}</span>
          </button>
          <hr />
          <RibbonMenuItem @click="emit('toggle-footer')"><FluentIcon name="editItem" :size="16" /> Edit Footer</RibbonMenuItem>
          <RibbonMenuItem @click="emit('remove-footer')"><FluentIcon name="removeItem" :size="16" /> Remove Footer</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="pageNumber" label="Page Number" caret>
          <template #default="{ close }">
            <PageNumberMenu
              @pick="(opts) => { emit('page-numbers', opts); close() }"
              @remove="() => { emit('remove-page-numbers'); close() }"
            />
          </template>
        </RibbonMenu>
      </div>
    </RibbonGroup>
    <RibbonDivider />

    <!-- Text -->
    <RibbonGroup label="Text" :launcher="false">
      <RibbonMenu icon="textbox" label="Text Box" large caret>
        <p class="menu-label">Built-in</p>
        <div class="tb-grid">
          <button type="button" class="tb" @click="insertTextBox('simple')"><span class="tb-prev simple">Aa</span>Simple Text Box</button>
          <button type="button" class="tb" @click="insertTextBox('filled')"><span class="tb-prev filled">Aa</span>Filled Text Box</button>
          <button type="button" class="tb" @click="insertTextBox('accent')"><span class="tb-prev accent">Aa</span>Accent Sidebar</button>
          <button type="button" class="tb" @click="insertTextBox('quote')"><span class="tb-prev quote">“ ”</span>Quote</button>
        </div>
        <hr />
        <RibbonMenuItem @click="insertTextBox('simple')"><FluentIcon name="pen" :size="16" /> Draw Text Box</RibbonMenuItem>
      </RibbonMenu>
      <div class="text-grid">
        <RibbonMenu icon="quickParts" title="Explore Quick Parts" caret>
          <p class="menu-label">AutoText</p>
          <RibbonMenuItem v-for="block in quickParts" :key="block.id" @click="insertBuildingBlock(props.editor, block)">
            <span class="qp">{{ block.name }}</span>
            <span v-if="!block.id.startsWith('builtin-')" class="qp-del" title="Delete" @click.stop="removeQuickPart(block.id)">✕</span>
          </RibbonMenuItem>
          <hr />
          <p class="menu-label">Document Property</p>
          <RibbonMenuItem v-for="p in ['Author', 'Title', 'Company', 'Subject']" :key="p" @click="insertDocProperty(p)">{{ p }}</RibbonMenuItem>
          <hr />
          <RibbonMenuItem @click="openSaveQuickPart"><FluentIcon name="save" :size="16" /> Save Selection to Quick Part Gallery...</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="wordartA" title="WordArt" caret>
          <div class="wa-grid">
            <button v-for="w in WORDART" :key="w.preset" type="button" class="wa" :title="`WordArt: ${w.preset}`" @click="insertWordArt(w.preset)">
              <span :style="w.style">A</span>
            </button>
          </div>
        </RibbonMenu>
        <RibbonMenu icon="dropCapA" title="Drop Cap" caret>
          <button type="button" class="dc" @click="setDropCap('none')"><span class="dc-prev none">W<i /><i /><i /></span>None</button>
          <button type="button" class="dc" @click="setDropCap('dropped')"><span class="dc-prev dropped"><b>W</b><i /><i /><i /></span>Dropped</button>
          <button type="button" class="dc" @click="setDropCap('margin')"><span class="dc-prev margin"><b>W</b><i /><i /><i /></span>In margin</button>
          <hr />
          <RibbonMenuItem @click="openDropCapOptions">Drop Cap Options...</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="signature" title="Add a Signature Line" caret>
          <RibbonMenuItem @click="openDialog('signature')"><FluentIcon name="signature" :size="16" /> Microsoft Office Signature Line...</RibbonMenuItem>
        </RibbonMenu>
        <RibbonButton icon="date" title="Date & Time" @click="openDialog('datetime')" />
        <RibbonMenu icon="insertObject" title="Object" caret>
          <RibbonMenuItem @click="objectInput?.click()"><FluentIcon name="insertObject" :size="16" /> Object...</RibbonMenuItem>
          <RibbonMenuItem @click="textFileInput?.click()"><FluentIcon name="textFile" :size="16" /> Text from File...</RibbonMenuItem>
        </RibbonMenu>
      </div>
      <input ref="objectInput" class="hidden" type="file" @change="onObjectFile" />
      <input ref="textFileInput" class="hidden" type="file" accept=".docx,.txt,.htm,.html,.md" @change="onTextFile" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Symbols -->
    <RibbonGroup label="Symbols" :launcher="false">
      <div class="stack">
        <RibbonMenu icon="equation" label="Equation" caret>
          <p class="menu-label">Built-in</p>
          <button v-for="eq in EQUATION_GALLERY" :key="eq.id" type="button" class="eq" @click="insertEquationPreset(eq.id)">
            <span class="eq-name">{{ eq.label }}</span>
            <code>{{ EQUATION_PRESETS[eq.id] }}</code>
          </button>
          <hr />
          <RibbonMenuItem @click="openDialog('equation')"><FluentIcon name="equation" :size="16" /> Insert New Equation</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="symbol" label="Symbol" caret>
          <div class="sym-grid">
            <button v-for="c in recentSymbols" :key="c" type="button" class="sym" @click="insertSymbol(c)">{{ c }}</button>
          </div>
          <hr />
          <RibbonMenuItem @click="openDialog('symbol')"><FluentIcon name="symbol" :size="16" /> More Symbols...</RibbonMenuItem>
        </RibbonMenu>
      </div>
    </RibbonGroup>

    <!-- Dialogs -->
    <LinkDialog v-if="dialog === 'link'" :editor="editor" @close="closeDialog" />
    <BookmarkDialog v-if="dialog === 'bookmark'" :editor="editor" @close="closeDialog" />
    <DateTimeDialog v-if="dialog === 'datetime'" :editor="editor" @close="closeDialog" />
    <SymbolDialog v-if="dialog === 'symbol'" :editor="editor" @close="closeDialog" />
    <ChartDialog v-if="dialog === 'chart'" :editor="editor" @close="closeDialog" />
    <SmartArtDialog v-if="dialog === 'smartart'" :editor="editor" @close="closeDialog" />
    <IconsDialog v-if="dialog === 'icons'" :editor="editor" @close="closeDialog" />
    <Model3DDialog v-if="dialog === 'model3d'" :editor="editor" :source="dialogArg" @close="closeDialog" />
    <VideoDialog v-if="dialog === 'video'" :editor="editor" @close="closeDialog" />
    <SignatureDialog v-if="dialog === 'signature'" :editor="editor" @close="closeDialog" />
    <TableDialog v-if="dialog === 'table'" @insert="insertTable" @close="closeDialog" />
    <EquationDialog v-if="dialog === 'equation'" :editor="editor" @close="closeDialog" />
    <AddinsDialog v-if="dialog === 'addins'" :tab="dialogArg" @close="closeDialog" />

    <WordDialog v-if="dialog === 'dropcap'" title="Drop Cap" :width="300" @ok="setDropCap(dropCap.position, dropCap.lines); closeDialog()" @cancel="closeDialog">
      <fieldset>
        <legend>Position</legend>
        <div class="dc-options">
          <label v-for="p in ['none', 'dropped', 'margin']" :key="p" class="dc-opt" :class="{ on: dropCap.position === p }">
            <input v-model="dropCap.position" type="radio" :value="p" hidden />
            <span class="dc-prev" :class="p"><b v-if="p !== 'none'">W</b><template v-else>W</template><i /><i /><i /></span>
            {{ p === 'none' ? 'None' : p === 'dropped' ? 'Dropped' : 'In margin' }}
          </label>
        </div>
      </fieldset>
      <fieldset :disabled="dropCap.position === 'none'">
        <legend>Options</legend>
        <label>Lines to drop: <input v-model.number="dropCap.lines" type="number" min="1" max="5" style="width: 60px" /></label>
      </fieldset>
    </WordDialog>

    <WordDialog v-if="dialog === 'quickpart'" title="Create New Building Block" :width="340" :ok-disabled="!newPartName.trim()" @ok="saveQuickPart" @cancel="closeDialog">
      <div class="qp-form">
        <label>Name:</label><input v-model="newPartName" type="text" autofocus />
        <label>Gallery:</label><select disabled><option>Quick Parts</option></select>
        <label>Category:</label><select disabled><option>General</option></select>
      </div>
    </WordDialog>

    <ScreenClipOverlay v-if="screenClip" :capture="screenClip" @done="insertCaptured" @cancel="screenClip = null" />
    <AddinPane :editor="editor" />
  </div>
</template>

<style scoped>
.insert {
  display: flex;
  align-items: stretch;
  height: 100%;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.stack.center {
  align-self: center;
  padding-top: 4px;
}

.stack :deep(.ribbon-btn) {
  justify-content: flex-start;
  height: auto;
  min-height: 24px;
  padding: 2px 4px;
}

.text-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(3, auto);
  gap: 1px;
}

.text-grid :deep(.ribbon-btn) {
  height: 24px;
  padding: 0 3px;
}

.hidden {
  display: none;
}
</style>

<style>
/* Flyout content is teleported to <body>, so these styles are global but namespaced. */
.ribbon-menu-flyout hr {
  margin: 4px 0;
  border: 0;
  border-top: 1px solid #e1dfdd;
}

.ribbon-menu-flyout .item {
  display: flex !important;
  align-items: center;
  gap: 8px;
}

.ribbon-menu-flyout .menu-empty {
  margin: 4px 14px;
  color: #8a8886;
  font: 12px 'Segoe UI', sans-serif;
}

.ribbon-menu-flyout .cover-grid {
  display: grid;
  grid-template-columns: repeat(2, 120px);
  gap: 8px;
  padding: 4px 12px 8px;
}

.ribbon-menu-flyout .cover {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border: 1px solid transparent;
  background: transparent;
  font: 12px 'Segoe UI', sans-serif;
  cursor: pointer;
}

.ribbon-menu-flyout .cover:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .cover .sheet {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 90px;
  height: 116px;
  padding: 12px 8px;
  border: 1px solid #c8c6c4;
  background: #fff;
}

.ribbon-menu-flyout .cover .sheet i {
  display: block;
  height: 10px;
  width: 80%;
  background: #2b579a;
}

.ribbon-menu-flyout .cover .sheet b {
  display: block;
  height: 4px;
  width: 60%;
  background: #a19f9d;
}

.ribbon-menu-flyout .cover.banded .sheet {
  justify-content: center;
}

.ribbon-menu-flyout .cover.banded .sheet i {
  width: 100%;
  height: 26px;
  margin: 0 -8px;
  width: calc(100% + 16px);
}

.ribbon-menu-flyout .cover.sidebar .sheet {
  padding-left: 34px;
}

.ribbon-menu-flyout .cover.sidebar .sheet em {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 26px;
  background: #2b579a;
}

.ribbon-menu-flyout .cover.facet .sheet {
  align-items: flex-end;
  justify-content: flex-end;
}

.ribbon-menu-flyout .cover.facet .sheet em {
  position: absolute;
  left: 0;
  top: 0;
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #2b579a 50%, transparent 50%);
}

.ribbon-menu-flyout .shape-gallery {
  width: 300px;
  max-height: 460px;
  overflow: auto;
  padding-bottom: 6px;
}

.ribbon-menu-flyout .shape-row {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 0 12px;
}

.ribbon-menu-flyout .shape {
  width: 26px;
  height: 22px;
  padding: 3px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
}

.ribbon-menu-flyout .shape svg {
  width: 100%;
  height: 100%;
}

.ribbon-menu-flyout .shape:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .hf-item,
.ribbon-menu-flyout .eq {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 280px;
  margin: 2px 10px;
  padding: 6px 8px;
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  font: 12px 'Segoe UI', sans-serif;
  cursor: pointer;
}

.ribbon-menu-flyout .hf-item:hover,
.ribbon-menu-flyout .eq:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .hf-name,
.ribbon-menu-flyout .eq-name {
  font-weight: 600;
}

.ribbon-menu-flyout .hf-prev {
  padding: 6px;
  border: 1px dashed #c8c6c4;
  background: #fff;
  color: #605e5c;
}

.ribbon-menu-flyout .eq code {
  font: 13px 'Cambria Math', Cambria, serif;
  color: #242424;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ribbon-menu-flyout .tb-grid {
  display: grid;
  grid-template-columns: repeat(2, 120px);
  gap: 8px;
  padding: 4px 12px 8px;
}

.ribbon-menu-flyout .tb {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border: 1px solid transparent;
  background: transparent;
  font: 12px 'Segoe UI', sans-serif;
  cursor: pointer;
}

.ribbon-menu-flyout .tb:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .tb-prev {
  display: grid;
  place-items: center;
  width: 90px;
  height: 60px;
  border: 1px solid #000;
  font: 18px Calibri, Carlito, sans-serif;
}

.ribbon-menu-flyout .tb-prev.filled {
  background: #deebf7;
  border-color: #4472c4;
}

.ribbon-menu-flyout .tb-prev.accent {
  background: #4472c4;
  border-color: #2f528f;
  color: #fff;
}

.ribbon-menu-flyout .tb-prev.quote {
  border: 0;
  border-left: 4px solid #ed7d31;
  color: #ed7d31;
  font-size: 26px;
}

.ribbon-menu-flyout .wa-grid {
  display: grid;
  grid-template-columns: repeat(5, 44px);
  gap: 4px;
  padding: 6px 10px;
}

.ribbon-menu-flyout .wa {
  height: 44px;
  border: 1px solid transparent;
  background: transparent;
  font: 32px Calibri, Carlito, sans-serif;
  cursor: pointer;
}

.ribbon-menu-flyout .wa:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .dc,
.wd .dc-opt {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 4px 14px;
  border: 1px solid transparent;
  background: transparent;
  font: 12px 'Segoe UI', sans-serif;
  text-align: left;
  cursor: pointer;
}

.ribbon-menu-flyout .dc:hover {
  background: #c7e0f4;
}

.dc-prev {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 44px;
  height: 40px;
  padding: 4px;
  border: 1px solid #c8c6c4;
  background: #fff;
  font: 11px Calibri, Carlito, sans-serif;
}

.dc-prev i {
  display: block;
  height: 3px;
  background: #a19f9d;
}

.dc-prev b {
  position: absolute;
  top: 3px;
  left: 4px;
  font: 700 20px Calibri, Carlito, sans-serif;
  line-height: 1;
}

.dc-prev.dropped i {
  margin-left: 20px;
}

.dc-prev.margin b {
  left: -16px;
}

.wd .dc-options {
  display: flex;
  gap: 4px;
}

.wd .dc-opt {
  flex-direction: column;
  width: auto;
  padding: 4px;
}

.wd .dc-opt.on .dc-prev {
  outline: 2px solid #0078d7;
}

.ribbon-menu-flyout .sym-grid {
  display: grid;
  grid-template-columns: repeat(5, 32px);
  gap: 2px;
  padding: 6px 10px;
}

.ribbon-menu-flyout .sym {
  height: 30px;
  border: 1px solid #e1dfdd;
  background: #fff;
  font-size: 16px;
  cursor: pointer;
}

.ribbon-menu-flyout .sym:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .qp {
  flex: 1;
}

.ribbon-menu-flyout .qp-del {
  padding: 0 4px;
  color: #a19f9d;
}

.ribbon-menu-flyout .qp-del:hover {
  color: #a4262c;
}

.wd .qp-form {
  display: grid;
  grid-template-columns: 70px 1fr;
  gap: 6px;
  align-items: center;
}
</style>
