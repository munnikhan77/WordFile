<script setup>
import { getPageMetrics } from '~/utils/pageMetrics'
import { collectHeadings } from '~/composables/useWordEditor'
import { collectFootnotes } from '~/utils/citations'
import { findText, replaceAllText, replaceSelection } from '~/composables/useFindReplace'
import { uid, sanitizeFilename, filenameWithExt, templateById } from '~/composables/useWordFiles'
import { copyEditorSelection, cutEditorSelection, pasteEditorClipboard, copyImageOnly } from '~/composables/useEditorClipboard'
import {
  createHeaderFooterState,
  createSectionHF,
  emptyHfHtml,
  hfHasContent,
  migrateLegacyHeaderFooter,
  resolveSection,
  setHfHtml,
  stripSectionPageNumbers
} from '~/utils/headerFooter'
import { pageAtPos, pageGapsKey, stripAutoPageGaps, stripAutoPageGapsHtml } from '~/utils/tiptap/pageGaps'
import { exportPdfViaPrint } from '~/utils/office/exportPdf'

const { library, saveDocument, deleteDocument, exportWordDoc, exportHtml, exportJson, writeSavedFile, pickAndReadDocument, buildSaveBlob, downloadBlob } = useWordFiles()
const { sources, style, showNotes, indexEntries, authorities, insertNote, resetReferences } = useReferences()
const mailMerge = useMailMerge()

const SESSION_KEY = 'wordfile.session.v3'
const SESSION_KEY_LEGACY = 'wordfile.session.v2'
const AUTORECOVER_KEY = 'wordfile.autorecover.v1'

function readSession() {
  if (!import.meta.client) return null
  try {
    const raw =
      localStorage.getItem(SESSION_KEY) ||
      localStorage.getItem(SESSION_KEY_LEGACY) ||
      localStorage.getItem('wordfile.session.v1')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const bootSession = readSession()
const title = ref(bootSession?.doc?.title || 'Document1')
/** Contextual tabs (Header & Footer, Table, Picture) only exist while their object is active. */
const CONTEXT_TABS = ['HeaderFooter', 'Table', 'Picture']
function restoredTab(saved) {
  return saved && !CONTEXT_TABS.includes(saved) ? saved : 'Home'
}
const tab = ref(restoredTab(bootSession?.tab))
// Word-like: always land in the document with a caret on first paint.
const startOpen = ref(false)
const startSection = ref(bootSession?.startSection || 'home')
const fileOpen = ref(false)
const fileSection = ref('info')
const zoom = ref(bootSession?.zoom || 100)
const showRuler = ref(bootSession?.showRuler !== false)
const showNav = ref(Boolean(bootSession?.showNav))
const viewMode = ref(bootSession?.viewMode || 'print')
const pageSize = ref(bootSession?.doc?.pageSize || 'a4')
const orientation = ref(bootSession?.doc?.orientation || 'portrait')
const margins = ref(bootSession?.doc?.margins || 'normal')
const customMargin = ref(bootSession?.doc?.customMargin || null)
const columns = ref(bootSession?.doc?.columns ?? 1)
const lineNumbers = ref(bootSession?.doc?.lineNumbers || 'none')
const hyphenation = ref(Boolean(bootSession?.doc?.hyphenation))
const ribbonCollapsed = ref(Boolean(bootSession?.ribbonCollapsed))
const pageColor = ref(bootSession?.pageColor || '#ffffff')
const watermark = ref(bootSession?.watermark || '')
const pageBorder = ref(bootSession?.pageBorder || 'none')
const showGrid = ref(Boolean(bootSession?.showGrid))
const pageMovement = ref(bootSession?.pageMovement || 'vertical')
const theme = ref(bootSession?.theme || 'office')
const focusMode = ref(Boolean(bootSession?.focusMode))
const mergePreview = ref(false)
const dirty = ref(Boolean(bootSession?.dirty))
const lastSaved = ref(bootSession?.lastSaved || null)
const currentDocId = ref(bootSession?.doc?.id || null)
const savedOnce = ref(Boolean(bootSession?.savedOnce))
const autoSaveOn = ref(Boolean(bootSession?.autoSaveOn))
const wantAutoSave = ref(false)
const saving = ref(false)
const saveFormat = ref(bootSession?.doc?.saveFormat || 'docx')
const saveAsOpen = ref(false)
const savePromptOpen = ref(false)
const fileHandle = ref(null)
const pendingAction = ref(null)
const header = ref(bootSession?.doc?.header || '')
const footer = ref(bootSession?.doc?.footer || '')
const showHeader = ref(Boolean(bootSession?.doc?.showHeader))
const showFooter = ref(Boolean(bootSession?.doc?.showFooter))
const pageNumbers = ref(Boolean(bootSession?.doc?.pageNumbers))
const pageNumberPosition = ref(bootSession?.doc?.pageNumberPosition || 'bottom')
const pageNumberAlign = ref(bootSession?.doc?.pageNumberAlign || 'center')
const pageNumberStyle = ref(bootSession?.doc?.pageNumberStyle || 'plain')
const headerFooter = ref(
  migrateLegacyHeaderFooter(bootSession?.doc || {})
)
const hfMode = ref(null)
const hfEditPage = ref(1)
const hfSlot = ref('primary')
const hfSectionIndex = ref(0)
const hfEditor = shallowRef(null)
const paragraphDialog = useParagraphDialog()
const priorTab = ref('Home')
const authorName = ref(bootSession?.doc?.author || 'Author')
const findOpen = ref(false)
const showReplace = ref(false)
const findQuery = ref('')
const replacement = ref('')
const findMatchCase = ref(false)
const findWholeWord = ref(false)
const autoRecoverAt = ref(null)
const tick = ref(0)
const pageCount = ref(1)
const currentPage = ref(1)
const canvasScroll = ref(0)
const scrollRestore = ref(0)
const showMarks = ref(false)
const context = reactive({ open: false, x: 0, y: 0, from: 0, to: 0, image: null })

let restoring = false
let sessionReady = false
let persistTimer = null

const editor = useWordEditor({
  onUpdate: () => {
    if (restoring) return
    dirty.value = true
    schedulePersist()
  },
  onTransaction: ({ editor: ed, transaction } = {}) => {
    tick.value += 1
    // Word's status bar follows the insertion point
    if (ed && transaction && (transaction.selectionSet || transaction.docChanged || transaction.getMeta(pageGapsKey))) {
      currentPage.value = pageAtPos(ed, ed.state.selection.head)
    }
  }
})

const metrics = computed(() => getPageMetrics(pageSize.value, orientation.value, margins.value, customMargin.value))
const inTable = computed(() => {
  tick.value
  return Boolean(editor.value?.isActive('table'))
})
const inPicture = computed(() => {
  tick.value
  return Boolean(editor.value?.isActive('image'))
})
const canUndo = computed(() => {
  tick.value
  return Boolean(editor.value?.can().undo())
})
const canRedo = computed(() => {
  tick.value
  return Boolean(editor.value?.can().redo())
})
const wordCount = computed(() => editor.value?.storage.characterCount.words() || 0)
const charCount = computed(() => editor.value?.storage.characterCount.characters() || 0)
const headings = computed(() => {
  tick.value
  return collectHeadings(editor.value)
})
const footnotes = computed(() => {
  tick.value
  return collectFootnotes(editor.value, 'footnote')
})
const endnotes = computed(() => {
  tick.value
  return collectFootnotes(editor.value, 'endnote')
})
const readOnly = computed(() => viewMode.value === 'read')

watch(viewMode, (mode) => {
  editor.value?.setEditable(mode !== 'read')
})

watch(title, (value) => {
  document.title = `${value} - Word`
})

watch(inTable, (value) => {
  if (inPicture.value) return
  if (value && tab.value === 'Home') return
  if (value) tab.value = 'Table'
  if (!value && tab.value === 'Table') tab.value = 'Home'
})

watch(inPicture, (value) => {
  if (value) tab.value = 'Picture'
  if (!value && tab.value === 'Picture') tab.value = inTable.value ? 'Table' : 'Home'
})

function snapshot() {
  const rawJson = editor.value?.getJSON() || {
    type: 'doc',
    content: [{ type: 'paragraph', attrs: { textAlign: 'left' } }]
  }
  const rawHtml = editor.value?.getHTML() || '<p></p>'
  return {
    id: currentDocId.value || uid(),
    title: title.value,
    html: stripAutoPageGapsHtml(rawHtml),
    json: stripAutoPageGaps(rawJson) || {
      type: 'doc',
      content: [{ type: 'paragraph', attrs: { textAlign: 'left' } }]
    },
    header: header.value,
    footer: footer.value,
    showHeader: showHeader.value,
    showFooter: showFooter.value,
    pageNumbers: pageNumbers.value,
    pageNumberPosition: pageNumberPosition.value,
    pageNumberAlign: pageNumberAlign.value,
    pageNumberStyle: pageNumberStyle.value,
    headerFooter: headerFooter.value,
    author: authorName.value,
    pageSize: pageSize.value,
    orientation: orientation.value,
    margins: margins.value,
    customMargin: customMargin.value,
    columns: columns.value,
    lineNumbers: lineNumbers.value,
    hyphenation: hyphenation.value,
    sources: sources.value,
    citationStyle: style.value,
    indexEntries: indexEntries.value,
    authorities: authorities.value,
    saved: savedOnce.value,
    saveFormat: saveFormat.value
  }
}

function persistSession() {
  if (!import.meta.client || restoring || !sessionReady) return
  try {
    const selection = editor.value?.state.selection
    const payload = {
      startOpen: startOpen.value,
      startSection: startSection.value,
      dirty: dirty.value,
      savedOnce: savedOnce.value,
      lastSaved: lastSaved.value,
      autoSaveOn: autoSaveOn.value,
      tab: tab.value,
      zoom: zoom.value,
      viewMode: viewMode.value,
      showRuler: showRuler.value,
      showNav: showNav.value,
      pageColor: pageColor.value,
      watermark: watermark.value,
      pageBorder: pageBorder.value,
      showGrid: showGrid.value,
      pageMovement: pageMovement.value,
      theme: theme.value,
      ribbonCollapsed: ribbonCollapsed.value,
      focusMode: focusMode.value,
      showMarks: showMarks.value,
      canvasScroll: canvasScroll.value,
      currentPage: currentPage.value,
      selection: selection ? { from: selection.from, to: selection.to } : null,
      doc: snapshot()
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload))
    // GFG AutoRecover-style crash snapshot (separate key, throttled by schedulePersist)
    localStorage.setItem(AUTORECOVER_KEY, JSON.stringify({ savedAt: Date.now(), doc: payload.doc, title: payload.doc?.title }))
    autoRecoverAt.value = Date.now()
  } catch {
    // Quota or private mode — keep editing even if the session cannot be stored.
  }
}

function loadAutoRecoverMeta() {
  if (!import.meta.client) return
  try {
    const raw = localStorage.getItem(AUTORECOVER_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    autoRecoverAt.value = parsed?.savedAt || null
  } catch {
    autoRecoverAt.value = null
  }
}

function recoverAutoRecover() {
  if (!import.meta.client || !editor.value) return
  try {
    const raw = localStorage.getItem(AUTORECOVER_KEY)
    if (!raw) {
      window.alert('No AutoRecover snapshot found.')
      return
    }
    const parsed = JSON.parse(raw)
    const doc = parsed?.doc
    if (!doc) {
      window.alert('AutoRecover snapshot is empty.')
      return
    }
    if (!window.confirm('Restore the AutoRecover version? Unsaved changes in the editor will be replaced.')) return
    title.value = doc.title || title.value
    applyDocumentBody(doc)
    fileOpen.value = false
  } catch {
    window.alert('Could not restore AutoRecover snapshot.')
  }
}

function applyDocumentBody(doc) {
  header.value = doc.header ?? header.value
  footer.value = doc.footer ?? footer.value
  showHeader.value = doc.showHeader ?? showHeader.value
  showFooter.value = doc.showFooter ?? showFooter.value
  pageNumbers.value = doc.pageNumbers ?? pageNumbers.value
  pageNumberPosition.value = doc.pageNumberPosition ?? pageNumberPosition.value
  pageNumberAlign.value = doc.pageNumberAlign ?? pageNumberAlign.value
  pageNumberStyle.value = doc.pageNumberStyle ?? pageNumberStyle.value
  if (doc.headerFooter) headerFooter.value = stripSectionPageNumbers(doc.headerFooter)
  authorName.value = doc.author || authorName.value
  pageSize.value = doc.pageSize || pageSize.value
  orientation.value = doc.orientation || orientation.value
  margins.value = doc.margins || margins.value
  customMargin.value = doc.customMargin || customMargin.value
  columns.value = doc.columns ?? columns.value
  lineNumbers.value = doc.lineNumbers || lineNumbers.value
  hyphenation.value = Boolean(doc.hyphenation)
  sources.value = doc.sources ? [...doc.sources] : sources.value
  style.value = doc.citationStyle || style.value
  indexEntries.value = doc.indexEntries ? [...doc.indexEntries] : indexEntries.value
  authorities.value = doc.authorities ? [...doc.authorities] : authorities.value
  editor.value?.commands.setContent(doc.json || doc.html || '<p></p>')
  dirty.value = true
  persistSession()
  focusEditorCaret()
}

function schedulePersist() {
  if (restoring || !sessionReady) return
  clearTimeout(persistTimer)
  persistTimer = setTimeout(persistSession, 250)
}

/**
 * A blank document (new, blank template, or reloaded while empty) starts left-aligned.
 * Only runs when the body has no content, so it never rewrites real formatting.
 */
function ensureLeftAlign(ed = editor.value) {
  if (!ed?.view || !isContentBlank(ed.getJSON())) return
  const { state } = ed
  const tr = state.tr
  state.doc.descendants((node, pos) => {
    if (node.type.name !== 'paragraph' && node.type.name !== 'heading') return
    if (node.attrs.textAlign && node.attrs.textAlign !== 'left') {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign: 'left' })
    }
  })
  if (!tr.docChanged) return
  tr.setMeta('addToHistory', false)
  ed.view.dispatch(tr)
}

function isContentBlank(raw) {
  if (!raw) return true
  if (typeof raw === 'string') {
    return !raw.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim()
  }
  if (typeof raw !== 'object') return true
  let has = false
  const walk = (node) => {
    if (!node || has) return
    if (node.type === 'text' && String(node.text || '').trim()) has = true
    if (node.type === 'image' || node.type === 'table' || node.type === 'pageBreak') has = true
    if (Array.isArray(node.content)) node.content.forEach(walk)
  }
  walk(raw)
  return !has
}

function loadEditorContent(raw, emitUpdate = false) {
  const ed = editor.value
  if (!ed) return
  ed.commands.setContent(raw || { type: 'doc', content: [{ type: 'paragraph' }] }, emitUpdate)
  // A blank page always reopens left-aligned (default); pages with text keep their formatting
  ensureLeftAlign(ed)
}

function focusEditorCaret() {
  if (startOpen.value || viewMode.value === 'read' || fileOpen.value) return

  const tryFocus = () => {
    const ed = editor.value
    if (!ed || startOpen.value || fileOpen.value || viewMode.value === 'read') return false
    if (!ed.view?.dom) return false
    try {
      const blank = !String(ed.state.doc.textContent || '').trim()
      if (blank) {
        ed.chain().focus('start', { scrollIntoView: false }).setTextSelection(1).run()
      } else {
        ed.commands.focus(undefined, { scrollIntoView: false })
      }
      ed.view.dom.focus({ preventScroll: true })
      return document.activeElement === ed.view.dom || ed.view.hasFocus()
    } catch {
      return false
    }
  }

  nextTick(() => {
    requestAnimationFrame(() => {
      if (tryFocus()) return
      setTimeout(() => {
        if (tryFocus()) return
        setTimeout(tryFocus, 200)
      }, 60)
    })
  })
}

function applySession(session) {
  restoring = true
  const doc = session.doc
  if (doc) {
    currentDocId.value = doc.id
    title.value = doc.title || 'Document1'
    header.value = doc.header || ''
    footer.value = doc.footer || ''
    showHeader.value = Boolean(doc.showHeader)
    showFooter.value = Boolean(doc.showFooter)
    pageNumbers.value = Boolean(doc.pageNumbers)
    pageNumberPosition.value = doc.pageNumberPosition || 'bottom'
    pageNumberAlign.value = doc.pageNumberAlign || 'center'
    pageNumberStyle.value = doc.pageNumberStyle || 'plain'
    headerFooter.value = stripSectionPageNumbers(migrateLegacyHeaderFooter(doc))
    authorName.value = doc.author || 'Author'
    // Old Page Number flow opened an empty Footer editor; keep numbers without that box.
    if (pageNumbers.value && showFooter.value && !String(doc.footer || '').trim()) {
      showFooter.value = false
    }
    pageSize.value = doc.pageSize || 'a4'
    orientation.value = doc.orientation || 'portrait'
    margins.value = doc.margins || 'normal'
    customMargin.value = doc.customMargin || null
    columns.value = doc.columns ?? 1
    lineNumbers.value = doc.lineNumbers || 'none'
    hyphenation.value = Boolean(doc.hyphenation)
    sources.value = doc.sources ? [...doc.sources] : []
    style.value = doc.citationStyle || 'apa'
    indexEntries.value = doc.indexEntries ? [...doc.indexEntries] : []
    authorities.value = doc.authorities ? [...doc.authorities] : []
    saveFormat.value = doc.saveFormat || 'docx'
    loadEditorContent(doc.json || doc.html || '<p></p>', false)
  }
  startOpen.value = false
  startSection.value = session.startSection || 'home'
  dirty.value = Boolean(session.dirty)
  lastSaved.value = session.lastSaved || null
  savedOnce.value = Boolean(session.savedOnce)
  autoSaveOn.value = Boolean(session.autoSaveOn)
  tab.value = restoredTab(session.tab)
  zoom.value = session.zoom || 100
  viewMode.value = session.viewMode || 'print'
  showRuler.value = session.showRuler !== false
  showNav.value = Boolean(session.showNav)
  pageColor.value = session.pageColor || '#ffffff'
  watermark.value = session.watermark || ''
  pageBorder.value = session.pageBorder || 'none'
  showGrid.value = Boolean(session.showGrid)
  pageMovement.value = session.pageMovement || 'vertical'
  theme.value = session.theme || 'office'
  ribbonCollapsed.value = Boolean(session.ribbonCollapsed)
  focusMode.value = Boolean(session.focusMode)
  showMarks.value = Boolean(session.showMarks)
  fileOpen.value = false
  currentPage.value = session.currentPage || 1

  if (session.selection && editor.value) {
    const size = editor.value.state.doc.content.size
    const from = Math.max(1, Math.min(session.selection.from, size))
    const to = Math.max(1, Math.min(session.selection.to, size))
    editor.value.commands.setTextSelection({ from, to })
  }

  // After refresh, keep the page at the top unless the caret is deep in the doc.
  // Focus/scrollIntoView was previously rewriting canvasScroll and pushing the view to the footer.
  const selFrom = session.selection?.from ?? 1
  const blank = isContentBlank(doc?.json || doc?.html)
  if (blank || selFrom <= 2 || currentPage.value <= 1) {
    canvasScroll.value = 0
    currentPage.value = 1
  } else {
    canvasScroll.value = Math.max(0, Number(session.canvasScroll) || 0)
  }
  const intendedScroll = canvasScroll.value

  nextTick(() => {
    editor.value?.setEditable(viewMode.value !== 'read')
    canvasScroll.value = intendedScroll
    scrollRestore.value += 1
    if (!startOpen.value) focusEditorCaret()
    const snap = () => {
      canvasScroll.value = intendedScroll
      scrollRestore.value += 1
    }
    setTimeout(() => {
      snap()
      if (!startOpen.value) focusEditorCaret()
      snap()
    }, 80)
    setTimeout(() => {
      snap()
      restoring = false
      persistSession()
    }, 280)
    setTimeout(snap, 450)
  })
}

function onCanvasScroll(top) {
  if (restoring) return
  canvasScroll.value = top
}

function onPages(count) {
  pageCount.value = Math.max(1, count)
  if (currentPage.value > pageCount.value) currentPage.value = pageCount.value
  if (restoring) {
    nextTick(() => {
      scrollRestore.value += 1
    })
  }
}

function applyDoc(doc, handle = null) {
  currentDocId.value = doc.id
  title.value = doc.title
  header.value = doc.header || ''
  footer.value = doc.footer || ''
  showHeader.value = doc.showHeader
  showFooter.value = doc.showFooter
  pageNumbers.value = Boolean(doc.pageNumbers)
  pageNumberPosition.value = doc.pageNumberPosition || 'bottom'
  pageNumberAlign.value = doc.pageNumberAlign || 'center'
  pageNumberStyle.value = doc.pageNumberStyle || 'plain'
  headerFooter.value = stripSectionPageNumbers(migrateLegacyHeaderFooter(doc))
  authorName.value = doc.author || 'Author'
  if (pageNumbers.value && showFooter.value && !String(doc.footer || '').trim()) {
    showFooter.value = false
  }
  pageSize.value = doc.pageSize || 'a4'
  orientation.value = doc.orientation || 'portrait'
  margins.value = doc.margins || 'normal'
  customMargin.value = doc.customMargin || null
  columns.value = doc.columns ?? 1
  lineNumbers.value = doc.lineNumbers || 'none'
  hyphenation.value = Boolean(doc.hyphenation)
  sources.value = doc.sources ? [...doc.sources] : []
  style.value = doc.citationStyle || 'apa'
  indexEntries.value = doc.indexEntries ? [...doc.indexEntries] : []
  authorities.value = doc.authorities ? [...doc.authorities] : []
  saveFormat.value = doc.saveFormat || 'docx'
  editor.value?.commands.setContent(doc.json || doc.html || '<p></p>')
  dirty.value = false
  lastSaved.value = doc.updatedAt
  savedOnce.value = true
  fileHandle.value = handle
  fileOpen.value = false
  startOpen.value = false
  currentPage.value = 1
  canvasScroll.value = 0
  scrollRestore.value += 1
  persistSession()
  focusEditorCaret()
}

function persistLibrary() {
  const snap = snapshot()
  snap.saved = true
  snap.saveFormat = saveFormat.value
  const doc = saveDocument(snap)
  currentDocId.value = doc.id
  lastSaved.value = doc.updatedAt
  savedOnce.value = true
  dirty.value = false
  if (wantAutoSave.value) {
    autoSaveOn.value = true
    wantAutoSave.value = false
  }
  persistSession()
  return doc
}

async function saveQuiet() {
  saving.value = true
  persistLibrary()
  if (fileHandle.value) {
    await writeSavedFile({
      doc: snapshot(),
      format: saveFormat.value,
      handle: fileHandle.value,
      prompt: false
    })
  }
  saving.value = false
}

function save() {
  if (!savedOnce.value) {
    saveAsOpen.value = true
    return
  }
  saveQuiet()
  fileOpen.value = false
}

function openSaveAs() {
  saveAsOpen.value = true
}

async function confirmSaveAs({ name, format }, browse = true) {
  title.value = sanitizeFilename(name)
  saveFormat.value = format
  saving.value = true
  try {
    const result = await writeSavedFile({
      doc: snapshot(),
      format,
      handle: browse ? null : fileHandle.value,
      prompt: browse || !fileHandle.value
    })
    saving.value = false
    if (result?.cancelled) return
    if (result?.handle) fileHandle.value = result.handle
    persistLibrary()
    saveAsOpen.value = false
    fileOpen.value = false
    runPending()
  } catch {
    saving.value = false
    window.alert('Could not save the file. Try another format, or Export from File.')
  }
}

async function exportAs(format) {
  const doc = snapshot()
  const blob = await buildSaveBlob(doc, format)
  downloadBlob(blob, filenameWithExt(doc.title, format))
}

function setAutoSave(value) {
  if (value && !savedOnce.value) {
    wantAutoSave.value = true
    saveAsOpen.value = true
    return
  }
  autoSaveOn.value = value
}

function runPending() {
  const action = pendingAction.value
  pendingAction.value = null
  savePromptOpen.value = false
  if (!action) return
  if (action.type === 'create') applyTemplate(action.template)
  else if (action.type === 'open') applyDoc(action.doc)
  else if (action.type === 'open-file') applyDoc(action.doc, action.handle)
  else if (action.type === 'close' || action.type === 'home') {
    resetDocument()
    startOpen.value = true
    startSection.value = action.section || 'home'
    fileOpen.value = false
    persistSession()
  }
  else if (action.type === 'new') {
    fileOpen.value = true
    fileSection.value = 'new'
  }
}

async function onPromptSave() {
  savePromptOpen.value = false
  if (!savedOnce.value) {
    saveAsOpen.value = true
    return
  }
  await saveQuiet()
  runPending()
}

function onPromptDiscard() {
  dirty.value = false
  savePromptOpen.value = false
  runPending()
}

function resetDocument() {
  currentDocId.value = uid()
  title.value = 'Document1'
  header.value = ''
  footer.value = ''
  showHeader.value = false
  showFooter.value = false
  pageNumbers.value = false
  pageNumberPosition.value = 'bottom'
  pageNumberAlign.value = 'center'
  pageNumberStyle.value = 'plain'
  headerFooter.value = createHeaderFooterState()
  hfMode.value = null
  pageSize.value = 'a4'
  orientation.value = 'portrait'
  margins.value = 'normal'
  customMargin.value = null
  columns.value = 1
  lineNumbers.value = 'none'
  hyphenation.value = false
  editor.value?.commands.setContent('<p></p>')
  ensureLeftAlign()
  resetReferences()
  savedOnce.value = false
  autoSaveOn.value = false
  lastSaved.value = null
  fileHandle.value = null
  saveFormat.value = 'docx'
  dirty.value = false
  fileOpen.value = false
  tab.value = 'Home'
  persistSession()
  focusEditorCaret()
}

function applyTemplate(template) {
  currentDocId.value = uid()
  title.value = template.name === 'Blank document' || template.name === 'Single spaced (blank)' ? 'Document1' : template.name
  header.value = ''
  footer.value = ''
  showHeader.value = false
  showFooter.value = false
  pageNumbers.value = false
  pageNumberPosition.value = 'bottom'
  pageNumberAlign.value = 'center'
  pageNumberStyle.value = 'plain'
  headerFooter.value = createHeaderFooterState()
  hfMode.value = null
  pageSize.value = 'a4'
  orientation.value = 'portrait'
  margins.value = 'normal'
  customMargin.value = null
  columns.value = 1
  lineNumbers.value = 'none'
  hyphenation.value = false
  editor.value?.commands.setContent(template.html || '<p></p>')
  if (template.id === 'blank' || template.id === 'singlespace' || !template.html || template.html === '<p></p>') {
    ensureLeftAlign()
  }
  resetReferences()
  savedOnce.value = false
  autoSaveOn.value = false
  lastSaved.value = null
  fileHandle.value = null
  saveFormat.value = 'docx'
  dirty.value = false
  fileOpen.value = false
  startOpen.value = false
  tab.value = 'Home'
  currentPage.value = 1
  canvasScroll.value = 0
  persistSession()
  focusEditorCaret()
}

function createFromStart(id) {
  applyTemplate(templateById(id))
}

function goStart(section = 'home') {
  if (dirty.value && !startOpen.value) {
    pendingAction.value = { type: 'home', section }
    savePromptOpen.value = true
    return
  }
  startOpen.value = true
  startSection.value = section
  fileOpen.value = false
  persistSession()
}

function insertComment() {
  if (!editor.value) return
  const text = window.prompt('Comment', '')
  if (text === null || !text.trim()) return
  editor.value.chain().focus().setHighlight({ color: '#FFF2CC' }).insertContent(` [${text.trim()}] `).unsetHighlight().run()
}

function finishMerge() {
  if (!editor.value) return
  const template = editor.value.getHTML() || ''
  const parts = mailMerge.recipients.value.map((rec) => mailMerge.applyFields(template, rec))
  editor.value.commands.setContent(parts.join('<div data-page-break class="page-break"></div>'))
  mergePreview.value = true
}

async function exportPdf() {
  try {
    await exportAs('pdf')
  } catch {
    // Rendering failed (e.g. cross-origin images) — fall back to the print-to-PDF dialog.
    exportPdfViaPrint(title.value || 'Document')
  }
}

function insertCrossRefFromApp() {
  const heads = collectHeadings(editor.value)
  if (!heads.length) {
    window.alert('Add a Heading 1–3 first, then insert a cross-reference.')
    return
  }
  const list = heads.map((h, i) => `${i + 1}. ${'  '.repeat(h.level - 1)}${h.text}`).join('\n')
  const pick = window.prompt(`Cross-reference heading:\n${list}\n\nEnter number:`, '1')
  if (pick == null) return
  const idx = Math.max(0, Math.min(heads.length - 1, Number(pick) - 1))
  const target = heads[idx]
  editor.value
    ?.chain()
    .focus()
    .insertContent(`<a href="#jump-${target.pos}" class="cross-ref">${target.text}</a>`)
    .run()
}

function applySpacing(value) {
  editor.value?.chain().focus().setLineHeight(value).run()
}

function openFileMenu() {
  fileOpen.value = true
  fileSection.value = 'info'
}

function enablePageNumbers(options = {}) {
  viewMode.value = 'print'
  pageNumbers.value = true
  pageNumberPosition.value = options.position || 'bottom'
  pageNumberAlign.value = options.align || 'center'
  pageNumberStyle.value = options.style || 'plain'

  const sections = headerFooter.value.sections.map((s, i) => {
    if (i !== hfSectionIndex.value) return s
    return createSectionHF({
      ...s,
      pageNumber: {
        ...s.pageNumber,
        enabled: true,
        position: options.position || 'bottom',
        align: options.align || 'center',
        style: options.style || 'plain'
      }
    })
  })
  headerFooter.value = { ...headerFooter.value, sections }

  // Word opens the header/footer after inserting a page number. The number itself is drawn by the
  // page-number layer, so clear any old page field to avoid showing it twice.
  headerFooter.value = stripSectionPageNumbers(headerFooter.value, hfSectionIndex.value)
  const kind = (options.position || 'bottom') === 'top' ? 'header' : 'footer'
  openHeaderFooter(kind, 1)

  dirty.value = true
  schedulePersist()
  nextTick(() => {
    scrollRestore.value += 1
  })
}

function removePageNumbers() {
  pageNumbers.value = false
  const sections = headerFooter.value.sections.map((s, i) => {
    if (i !== hfSectionIndex.value) return s
    return createSectionHF({
      ...s,
      pageNumber: { ...s.pageNumber, enabled: false }
    })
  })
  // Remove Page Numbers also removes page fields placed in the header/footer
  headerFooter.value = stripSectionPageNumbers({ ...headerFooter.value, sections }, hfSectionIndex.value)
  dirty.value = true
  schedulePersist()
}

const activeHfSection = computed(() => resolveSection(headerFooter.value, hfSectionIndex.value))

function syncLegacyHfFlags() {
  const sec = activeHfSection.value
  const h = sec.headers?.primary || ''
  const f = sec.footers?.primary || ''
  header.value = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  footer.value = f.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  showHeader.value = hfHasContent(sec.headers?.primary) || hfHasContent(sec.headers?.first) || hfHasContent(sec.headers?.even)
  showFooter.value = hfHasContent(sec.footers?.primary) || hfHasContent(sec.footers?.first) || hfHasContent(sec.footers?.even)
  pageNumbers.value = Boolean(sec.pageNumber?.enabled)
  pageNumberPosition.value = sec.pageNumber?.position || 'bottom'
  pageNumberAlign.value = sec.pageNumber?.align || 'center'
  pageNumberStyle.value = sec.pageNumber?.style || 'plain'
}

function openHeaderFooter(kind = 'header', page = 1, slot) {
  viewMode.value = 'print'
  if (!hfMode.value) priorTab.value = tab.value === 'HeaderFooter' ? 'Insert' : tab.value
  hfMode.value = kind
  hfEditPage.value = page || 1
  hfSlot.value = slot || (page === 1 && activeHfSection.value.differentFirstPage ? 'first' : 'primary')
  tab.value = 'HeaderFooter'
  editor.value?.setEditable(false)
  // Put the caret in the header/footer being edited (Word behavior)
  nextTick(() => window.dispatchEvent(new CustomEvent('word-hf-focus', { detail: { kind } })))
}

function closeHeaderFooter() {
  hfMode.value = null
  hfEditor.value = null
  editor.value?.setEditable(viewMode.value !== 'read')
  if (tab.value === 'HeaderFooter') tab.value = priorTab.value || 'Home'
  syncLegacyHfFlags()
  dirty.value = true
  schedulePersist()
}

function applyHfHtml(kind, html) {
  headerFooter.value = setHfHtml(
    headerFooter.value,
    kind,
    hfSlot.value || 'primary',
    html || emptyHfHtml(),
    hfSectionIndex.value
  )
  syncLegacyHfFlags()
  dirty.value = true
  schedulePersist()
}

function onActivateHf({ kind, page, slot }) {
  openHeaderFooter(kind, page, slot)
}

function onUpdateHfHtml({ kind, slot, html }) {
  hfSlot.value = slot || hfSlot.value
  applyHfHtml(kind, html)
}

function onHfEditorReady(ed) {
  hfEditor.value = ed
}

function updateHfSection(partial) {
  const sections = headerFooter.value.sections.map((s, i) =>
    i === hfSectionIndex.value ? createSectionHF({ ...s, ...partial }) : s
  )
  headerFooter.value = { ...headerFooter.value, sections }
  dirty.value = true
  schedulePersist()
}

function insertHeaderTemplate(html) {
  applyHfHtml('header', html)
  openHeaderFooter('header', hfEditPage.value)
}

function insertFooterTemplate(html) {
  applyHfHtml('footer', html)
  openHeaderFooter('footer', hfEditPage.value)
}

function removeHeader() {
  applyHfHtml('header', emptyHfHtml())
}

function removeFooter() {
  applyHfHtml('footer', emptyHfHtml())
}

function insertHfField(type) {
  if (hfEditor.value?.commands?.insertDocField) {
    hfEditor.value.chain().focus().insertDocField(type).run()
    return
  }
  const kind = hfMode.value || 'header'
  const current = kind === 'header'
    ? activeHfSection.value.headers[hfSlot.value] || emptyHfHtml()
    : activeHfSection.value.footers[hfSlot.value] || emptyHfHtml()
  const field = `<span data-field="${type}" class="doc-field">${type}</span>`
  applyHfHtml(kind, current.replace(/<\/p>\s*$/i, `${field}</p>`) || `<p>${field}</p>`)
}

function shiftSection(dir) {
  const next = Math.max(0, Math.min(headerFooter.value.sections.length - 1, hfSectionIndex.value + dir))
  hfSectionIndex.value = next
  if (!headerFooter.value.sections.length) {
    headerFooter.value = createHeaderFooterState()
  }
}

/**
 * Layout → Breaks → Section Break (GFG / Word).
 * Next/Even/Odd Page: hard page break + new section (Link to Previous on by default).
 * Continuous: new section without forcing a new page.
 */
function insertSectionBreak(kind = 'nextPage') {
  const needsPage =
    kind === 'nextPage' || kind === 'evenPage' || kind === 'oddPage'
  if (needsPage) {
    editor.value?.chain().focus().setPageBreak().run()
  }
  const sections = [
    ...headerFooter.value.sections,
    createSectionHF({ linkToPrevious: true })
  ]
  headerFooter.value = { ...headerFooter.value, sections, activeSection: sections.length - 1 }
  hfSectionIndex.value = sections.length - 1
  dirty.value = true
  schedulePersist()
}

function createFromTemplate(template) {
  if (dirty.value) {
    pendingAction.value = { type: 'create', template }
    savePromptOpen.value = true
    return
  }
  applyTemplate(template)
}

function openDocument(doc) {
  if (dirty.value) {
    pendingAction.value = { type: 'open', doc }
    savePromptOpen.value = true
    return
  }
  applyDoc(doc)
}

function closeDocument() {
  if (dirty.value) {
    pendingAction.value = { type: 'home', section: 'home' }
    savePromptOpen.value = true
    return
  }
  resetDocument()
  startOpen.value = true
  startSection.value = 'home'
  fileOpen.value = false
  persistSession()
}

function printDoc() {
  fileOpen.value = false
  nextTick(() => window.print())
}

function openFind(replace = false) {
  findOpen.value = true
  showReplace.value = replace
}

function onKeydown(event) {
  if (event.key === 'Escape' && hfMode.value) {
    event.preventDefault()
    closeHeaderFooter()
    return
  }
  if (event.key === 'F12') {
    event.preventDefault()
    openSaveAs()
    return
  }
  const ctrl = event.ctrlKey || event.metaKey
  if (!ctrl) return
  const key = event.key.toLowerCase()
  if (event.altKey && key === 'f') {
    event.preventDefault()
    insertNote(editor.value, 'footnote')
    tab.value = 'References'
    return
  }
  if (event.altKey && key === 'd') {
    event.preventDefault()
    insertNote(editor.value, 'endnote')
    tab.value = 'References'
    return
  }
  if (key === 's') {
    event.preventDefault()
    if (event.shiftKey) openSaveAs()
    else save()
    return
  }
  if (key === 'p') {
    event.preventDefault()
    printDoc()
  }
  if (key === 'f') {
    event.preventDefault()
    openFind(false)
  }
  if (key === 'h') {
    event.preventDefault()
    openFind(true)
  }
  if (key === 'o') {
    event.preventDefault()
    if (startOpen.value) startSection.value = 'open'
    else {
      fileOpen.value = true
      fileSection.value = 'open'
    }
  }
  if (key === 'n') {
    event.preventDefault()
    if (startOpen.value) startSection.value = 'new'
    else {
      fileOpen.value = true
      fileSection.value = 'new'
    }
  }
  if (key === 'k') {
    event.preventDefault()
    insertLink()
  }
  // The editor handles Ctrl+Enter itself when focused
  if (key === 'enter' && !event.defaultPrevented) {
    event.preventDefault()
    editor.value?.chain().focus().setPageBreak().run()
  }
}

function updateNote({ pos, text }) {
  if (!editor.value) return
  const node = editor.value.state.doc.nodeAt(pos)
  if (!node || node.type.name !== 'footnoteRef') return
  editor.value.view.dispatch(
    editor.value.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, text })
  )
}

function onShowNotes() {
  showNotes.value = true
}

function insertLink() {
  if (!editor.value) return
  const url = window.prompt('Address', editor.value.getAttributes('link').href || 'https://')
  if (url === null) return
  if (!url) editor.value.chain().focus().unsetLink().run()
  else editor.value.chain().focus().setLink({ href: url }).run()
}

function openContextMenu(event) {
  const current = editor.value
  context.open = true
  context.x = event.clientX
  context.y = event.clientY
  context.from = current?.state.selection.from || 0
  context.to = current?.state.selection.to || 0
  context.image = current?.isActive('image') ? { ...current.getAttributes('image') } : null
}

function contextSnapshot() {
  return { from: context.from, to: context.to, image: context.image }
}

function closeContextMenu() {
  context.open = false
}

async function contextCopy() {
  closeContextMenu()
  if (context.image?.src) await copyImageOnly(editor.value, context.image)
  else await copyEditorSelection(editor.value, contextSnapshot())
}

async function contextCut() {
  closeContextMenu()
  if (context.image?.src) {
    await copyImageOnly(editor.value, context.image)
    editor.value?.chain().focus().deleteRange({ from: context.from, to: context.to }).run()
    return
  }
  await cutEditorSelection(editor.value, contextSnapshot())
}

async function contextPaste() {
  closeContextMenu()
  await pasteEditorClipboard(editor.value)
}

function runTellMe(query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return
  if (q.includes('bold')) editor.value?.chain().focus().toggleBold().run()
  else if (q.includes('italic')) editor.value?.chain().focus().toggleItalic().run()
  else if (q.includes('underline')) editor.value?.chain().focus().toggleUnderline().run()
  else if (q.includes('find') || q.includes('replace')) openFind(q.includes('replace'))
  else if (q.includes('print')) printDoc()
  else if (q.includes('save as')) openSaveAs()
  else if (q.includes('save')) save()
  else if (q.includes('table')) tab.value = 'Insert'
  else if (q.includes('header')) openHeaderFooter('header', 1)
  else if (q.includes('footer')) openHeaderFooter('footer', 1)
  else if (q.includes('page number')) enablePageNumbers({ position: 'bottom', align: 'center' })
  else if (q.includes('page break')) editor.value?.chain().focus().setPageBreak().run()
  else if (q.includes('layout')) tab.value = 'Layout'
  else if (q.includes('footnote') || q.includes('citation') || q.includes('bibliography') || q.includes('caption') || q.includes('reference') || q.includes('table of contents') || q.includes('toc'))
    tab.value = 'References'
  else if (q.includes('help')) tab.value = 'Help'
  else openFind(false)
}

function shareDoc() {
  exportWordDoc(snapshot())
}

async function openFromComputer() {
  try {
    const result = await pickAndReadDocument()
    if (result.cancelled || !result.doc) return
    if (dirty.value) {
      pendingAction.value = { type: 'open-file', doc: result.doc, handle: result.handle }
      savePromptOpen.value = true
      return
    }
    applyDoc(result.doc, result.handle)
  } catch {
    window.alert('Could not open that file. Use a .docx Word document and try again.')
  }
}

function onBeforeUnload() {
  // Session is already in localStorage — don't block refresh with a browser prompt.
  persistSession()
}

watch(editor, (ed) => {
  if (!ed || sessionReady) return
  sessionReady = true
  nextTick(() => {
    const session = readSession()
    if (session) applySession(session)
    else {
      restoring = false
      canvasScroll.value = 0
      scrollRestore.value += 1
      if (!startOpen.value) focusEditorCaret()
    }
  })
}, { immediate: true })

watch(startOpen, (open) => {
  if (!open) focusEditorCaret()
})

watch(
  () => [
    startOpen.value,
    startSection.value,
    dirty.value,
    savedOnce.value,
    autoSaveOn.value,
    tab.value,
    zoom.value,
    viewMode.value,
    pageSize.value,
    orientation.value,
    margins.value,
    customMargin.value,
    columns.value,
    lineNumbers.value,
    hyphenation.value,
    pageColor.value,
    watermark.value,
    pageBorder.value,
    showGrid.value,
    pageMovement.value,
    theme.value,
    ribbonCollapsed.value,
    showRuler.value,
    showNav.value,
    showMarks.value,
    header.value,
    footer.value,
    showHeader.value,
    showFooter.value,
    pageNumbers.value,
    pageNumberPosition.value,
    pageNumberAlign.value,
    pageNumberStyle.value,
    headerFooter.value,
    title.value,
    canvasScroll.value,
    currentPage.value
  ],
  schedulePersist
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('beforeunload', onBeforeUnload)
  window.addEventListener('word-show-notes', onShowNotes)
  loadAutoRecoverMeta()
  // Show blinking caret as soon as the document surface is ready (Word-like).
  focusEditorCaret()
  setTimeout(focusEditorCaret, 120)
  setTimeout(focusEditorCaret, 400)
})
onBeforeUnmount(() => {
  persistSession()
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('beforeunload', onBeforeUnload)
  window.removeEventListener('word-show-notes', onShowNotes)
  editor.value?.destroy()
})

let autosaveTimer = null
watch(dirty, (value) => {
  if (!value || !autoSaveOn.value || !savedOnce.value) return
  clearTimeout(autosaveTimer)
  autosaveTimer = setTimeout(() => {
    if (dirty.value && autoSaveOn.value && savedOnce.value) saveQuiet()
  }, 2000)
})
</script>

<template>
  <div class="app" :class="{ focus: focusMode }" @mousedown="context.open = false">
    <StartScreen
      v-if="startOpen"
      :documents="library"
      :section="startSection"
      @select="startSection = $event"
      @create="createFromStart"
      @open="openDocument"
      @remove="deleteDocument"
      @browse="openFromComputer"
      @feedback="window.alert('Send feedback about WordFile from this computer. This is a Word-style editor, not Microsoft Word.')"
    />

    <div v-else class="document">
    <TitleBar
      :title="title"
      :dirty="dirty"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :saved-once="savedOnce"
      :auto-save="autoSaveOn"
      :saving="saving"
      :save-format="saveFormat"
      @update:title="title = $event"
      @update:auto-save="setAutoSave"
      @save="save"
      @undo="editor?.chain().focus().undo().run()"
      @redo="editor?.chain().focus().redo().run()"
      @search="runTellMe"
      @share="shareDoc"
    />

    <Ribbon
      :tab="tab"
      :editor="editor"
      :tick="tick"
      :in-table="inTable"
      :in-picture="inPicture"
      :in-header-footer="Boolean(hfMode)"
      :hf-kind="hfMode || 'header'"
      :hf-section="activeHfSection"
      :hf-slot="hfSlot"
      :hf-editor="hfEditor"
      :title="title"
      :page-size="pageSize"
      :orientation="orientation"
      :margins="margins"
      :columns="columns"
      :line-numbers="lineNumbers"
      :hyphenation="hyphenation"
      :view-mode="viewMode"
      :show-ruler="showRuler"
      :show-nav="showNav"
      :zoom="zoom"
      :word-count="wordCount"
      :char-count="charCount"
      :headings="headings"
      :show-marks="showMarks"
      :page-count="pageCount"
      :collapsed="ribbonCollapsed || focusMode"
      :theme="theme"
      :page-color="pageColor"
      :watermark="watermark"
      :show-grid="showGrid"
      :page-movement="pageMovement"
      :merge-preview="mergePreview"
      @update:tab="tab = $event"
      @file="openFileMenu"
      @share="shareDoc"
      @collapse="ribbonCollapsed = !ribbonCollapsed"
      @find="openFind(false)"
      @replace="openFind(true)"
      @toggle-header="openHeaderFooter('header', 1)"
      @toggle-footer="openHeaderFooter('footer', 1)"
      @page-numbers="enablePageNumbers"
      @remove-page-numbers="removePageNumbers"
      @close-header-footer="closeHeaderFooter"
      @go-header="openHeaderFooter('header', hfEditPage)"
      @go-footer="openHeaderFooter('footer', hfEditPage)"
      @update:hf-section="updateHfSection"
      @insert-header="insertHeaderTemplate"
      @insert-footer="insertFooterTemplate"
      @remove-header="removeHeader"
      @remove-footer="removeFooter"
      @insert-hf-field="insertHfField"
      @prev-section="shiftSection(-1)"
      @next-section="shiftSection(1)"
      @comment="insertComment"
      @cross-ref="insertCrossRefFromApp"
      @update:page-size="pageSize = $event"
      @update:orientation="orientation = $event"
      @update:margins="(value) => { margins = value; customMargin = null }"
      @update:columns="columns = $event"
      @update:line-numbers="lineNumbers = $event"
      @update:hyphenation="hyphenation = $event"
      @section-break="insertSectionBreak"
      @update:view-mode="viewMode = $event"
      @update:show-ruler="showRuler = $event"
      @update:show-nav="showNav = $event"
      @update:zoom="zoom = $event"
      @update:show-marks="showMarks = $event"
      @update:theme="theme = $event"
      @update:page-color="pageColor = $event"
      @update:watermark="watermark = $event"
      @page-border="pageBorder = $event"
      @spacing="applySpacing"
      @update:show-grid="showGrid = $event"
      @update:page-movement="pageMovement = $event"
      @focus="focusMode = !focusMode"
      @new-window="window.open(location.href, '_blank')"
      @update:merge-preview="mergePreview = $event"
      @finish-merge="finishMerge"
    />

    <FindReplaceBar
      v-if="findOpen"
      :query="findQuery"
      :replacement="replacement"
      :show-replace="showReplace"
      :match-case="findMatchCase"
      :whole-word="findWholeWord"
      @update:query="findQuery = $event"
      @update:replacement="replacement = $event"
      @update:show-replace="showReplace = $event"
      @update:match-case="findMatchCase = $event"
      @update:whole-word="findWholeWord = $event"
      @next="editor && findText(editor, findQuery, false, { matchCase: findMatchCase, wholeWord: findWholeWord })"
      @prev="editor && findText(editor, findQuery, true, { matchCase: findMatchCase, wholeWord: findWholeWord })"
      @replace="editor && replaceSelection(editor, replacement) && findText(editor, findQuery, false, { matchCase: findMatchCase, wholeWord: findWholeWord })"
      @replace-all="editor && replaceAllText(editor, findQuery, replacement, { matchCase: findMatchCase, wholeWord: findWholeWord })"
      @close="findOpen = false"
    />

    <DocumentWorkspace
      class="workspace"
      :editor="editor"
      :metrics="metrics"
      :zoom="zoom"
      :view-mode="viewMode"
      :show-ruler="showRuler"
      :show-nav="showNav"
      :headings="headings"
      :header="header"
      :footer="footer"
      :show-header="showHeader"
      :show-footer="showFooter"
      :header-footer="headerFooter"
      :hf-mode="hfMode"
      :hf-edit-page="hfEditPage"
      :section-index="hfSectionIndex"
      :title="title"
      :author="authorName"
      :page-numbers="pageNumbers"
      :page-number-position="pageNumberPosition"
      :page-number-align="pageNumberAlign"
      :page-number-style="pageNumberStyle"
      :read-only="readOnly"
      :show-marks="showMarks"
      :page-color="pageColor"
      :watermark="watermark"
      :page-border="pageBorder"
      :columns="columns"
      :line-numbers="lineNumbers"
      :hyphenation="hyphenation"
      :show-grid="showGrid"
      :page-movement="pageMovement"
      :scroll-top="canvasScroll"
      :scroll-restore="scrollRestore"
      :tick="tick"
      @update:header="header = $event"
      @update:footer="footer = $event"
      @update:hf-html="onUpdateHfHtml"
      @activate-hf="onActivateHf"
      @deactivate-hf="closeHeaderFooter"
      @hf-editor-ready="onHfEditorReady"
      @hf-transaction="tick += 1"
      @update:show-nav="showNav = $event"
      @update:margin="customMargin = $event"
      @pages="onPages"
      @page="currentPage = $event"
      @scroll="onCanvasScroll"
      @jump="editor?.chain().focus().setTextSelection($event).scrollIntoView().run()"
      @contextmenu="openContextMenu"
    />

    <NotesPane
      v-if="showNotes"
      :footnotes="footnotes"
      :endnotes="endnotes"
      @update-note="updateNote"
      @jump="editor?.chain().focus().setTextSelection($event).scrollIntoView().run()"
      @close="showNotes = false"
    />

    <StatusBar
      :page="currentPage"
      :page-count="pageCount"
      :word-count="wordCount"
      :view-mode="viewMode"
      :zoom="zoom"
      @update:view-mode="viewMode = $event"
      @update:zoom="zoom = $event"
    />

    <EditorContextMenu
      :open="context.open"
      :x="context.x"
      :y="context.y"
      @cut="contextCut"
      @copy="contextCopy"
      @paste="contextPaste"
      @bold="editor?.chain().focus().toggleBold().run(); context.open = false"
      @italic="editor?.chain().focus().toggleItalic().run(); context.open = false"
      @underline="editor?.chain().focus().toggleUnderline().run(); context.open = false"
      @link="insertLink(); context.open = false"
      @close="context.open = false"
    />

    <FileBackstage
      v-if="fileOpen"
      :section="fileSection"
      :title="title"
      :word-count="wordCount"
      :last-saved="lastSaved"
      :page-size="pageSize"
      :documents="library"
      :saved-once="savedOnce"
      :file-name="filenameWithExt(title, saveFormat)"
      :auto-recover-at="autoRecoverAt"
      :page-count="pageCount"
      :author="authorName"
      :read-only="readOnly"
      @close="fileOpen = false"
      @mark-final="viewMode = 'read'; fileOpen = false"
      @select="fileSection = $event"
      @save="save()"
      @save-as="openSaveAs"
      @browse="openSaveAs"
      @close-doc="closeDocument"
      @create="createFromTemplate"
      @open="openDocument"
      @open-file="openFromComputer"
      @remove="deleteDocument"
      @print="printDoc"
      @export-word="exportWordDoc(snapshot())"
      @export-html="exportHtml(title, stripAutoPageGapsHtml(editor?.getHTML() || ''))"
      @export-json="exportJson(snapshot())"
      @export-pdf="exportPdf"
      @export-rtf="exportAs('rtf')"
      @export-odt="exportAs('odt')"
      @export-xlsx="exportAs('xlsx')"
      @export-txt="exportAs('txt')"
      @export-mhtml="exportAs('mhtml')"
      @export-xml="exportAs('xml')"
      @home="goStart('home')"
      @share="shareDoc"
      @recover="recoverAutoRecover"
    />
    </div>

    <ParagraphDialog
      v-if="paragraphDialog.open.value"
      :editor="editor"
      @close="paragraphDialog.hide()"
    />

    <SaveAsDialog
      :open="saveAsOpen"
      :title="title"
      :format="saveFormat"
      @close="saveAsOpen = false"
      @save="confirmSaveAs($event, true)"
      @browse="confirmSaveAs($event, true)"
    />

    <SavePromptDialog
      :open="savePromptOpen"
      :title="title"
      @save="onPromptSave"
      @discard="onPromptDiscard"
      @cancel="savePromptOpen = false; pendingAction = null"
    />
  </div>
</template>

<style scoped>
.app {
  position: relative;
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #fff;
  color: #242424;
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
  user-select: none;
}

.app :deep(.word-prose) {
  user-select: text;
}

.document {
  display: flex;
  flex-direction: column;
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
}

.app.focus :deep(.ribbon),
.app.focus :deep(.titlebar) {
  display: none;
}

  @media print {
  .app {
    height: auto;
    display: block;
  }

  .app > :not(.document) {
    display: none !important;
  }

  .document > :not(.workspace) {
    display: none !important;
  }
}
</style>
