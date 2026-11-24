<script setup>
import { EditorContent } from '@tiptap/vue-3'
import { getPageGeometry, pageGeometryToPx } from '~/utils/pageMetrics'
import { pageNumberStyleSpec } from '~/constants/pageNumbers'
import {
  WORD_FOOTER_FROM_BOTTOM_IN,
  WORD_HEADER_FROM_TOP_IN,
  WORD_WORKSPACE_GRAY
} from '~/constants/wordBehavior'
import {
  createHeaderFooterState,
  getHfHtml,
  hfSlotForPage,
  pageNumberDisplay,
  resolveSection
} from '~/utils/headerFooter'

const props = defineProps({
  editor: { type: Object, default: null },
  metrics: { type: Object, required: true },
  zoom: { type: Number, required: true },
  viewMode: { type: String, required: true },
  headerFooter: { type: Object, default: null },
  hfMode: { type: String, default: null },
  hfEditPage: { type: Number, default: 1 },
  sectionIndex: { type: Number, default: 0 },
  title: { type: String, default: 'Document1' },
  author: { type: String, default: 'Author' },
  header: { type: String, default: '' },
  footer: { type: String, default: '' },
  showHeader: { type: Boolean, default: false },
  showFooter: { type: Boolean, default: false },
  pageNumbers: { type: Boolean, default: false },
  pageNumberPosition: { type: String, default: 'bottom' },
  pageNumberAlign: { type: String, default: 'center' },
  pageNumberStyle: { type: String, default: 'plain' },
  readOnly: { type: Boolean, default: false },
  showMarks: { type: Boolean, default: false },
  pageHeight: { type: Number, default: 0 },
  pageColor: { type: String, default: '#ffffff' },
  watermark: { type: String, default: '' },
  pageBorder: { type: String, default: 'none' },
  columns: { type: [Number, String], default: 1 },
  lineNumbers: { type: String, default: 'none' },
  hyphenation: { type: Boolean, default: false },
  tick: { type: Number, default: 0 }
})

const emit = defineEmits([
  'update:header',
  'update:footer',
  'update:hf-html',
  'activate-hf',
  'deactivate-hf',
  'hf-editor-ready',
  'hf-transaction',
  'contextmenu',
  'pages'
])
const pageEl = ref(null)
const pageCount = ref(1)

const hfState = computed(() => props.headerFooter || createHeaderFooterState())
/** Section Page Setup (margins-from-edge, different first/odd-even) — local section, not linked content. */
const section = computed(() => resolveSection(hfState.value, props.sectionIndex))

/**
 * Document geometry (inches) → layout px. Zoom is a view transform only;
 * Print Layout lays out at 100% and scales via stage CSS zoom.
 */
const geometry = computed(() =>
  getPageGeometry(props.metrics, {
    headerFromTopIn: section.value.headerFromTop ?? WORD_HEADER_FROM_TOP_IN,
    footerFromBottomIn: section.value.footerFromBottom ?? WORD_FOOTER_FROM_BOTTOM_IN
  })
)
const geoPx = computed(() => pageGeometryToPx(geometry.value, props.zoom))

const pageHeightPx = computed(() => geoPx.value.heightPx)
const contentHeightPx = computed(() => geoPx.value.contentHeightPx)
const marginTopPx = computed(() => geoPx.value.marginTopPx)
const marginBottomPx = computed(() => geoPx.value.marginBottomPx)
const pageGapPx = computed(() => geoPx.value.pageGapPx)
const bodySpacerPx = computed(() => geoPx.value.bodySpacerPx)
const pageStridePx = computed(() => geoPx.value.pageStridePx)
const sidePadPx = computed(() => geoPx.value.marginLeftPx)
const headerFromTopPx = computed(() => geoPx.value.headerFromTopPx)
const footerFromBottomPx = computed(() => geoPx.value.footerFromBottomPx)
const pnPosition = computed(() => section.value.pageNumber?.position || props.pageNumberPosition || 'bottom')
const pnAlign = computed(() => section.value.pageNumber?.align || props.pageNumberAlign || 'center')
const pnStyle = computed(() => section.value.pageNumber?.style || props.pageNumberStyle || 'plain')
const pnFormat = computed(() => section.value.pageNumber?.format || 'arabic')

const styleSpec = computed(() => pageNumberStyleSpec(pnStyle.value))

function pageNumText(page) {
  const start = Number(section.value.pageNumber?.startAt) || 1
  return pageNumberDisplay(start + page - 1, pageCount.value, pnStyle.value, pnFormat.value)
}

const paperStyle = computed(() => {
  if (props.viewMode === 'web') {
    return {
      width: '100%',
      minHeight: '100%',
      padding: '24px 48px',
      boxShadow: 'none',
      background: '#fff',
      zoom: props.zoom / 100
    }
  }

  const g = geoPx.value
  const pad = props.metrics.margin

  return {
    width: g.widthPx + 'px',
    minHeight: Math.max(g.heightPx, pageCount.value * g.pageStridePx - g.pageGapPx) + 'px',
    /* Document margins — not arbitrary CSS padding */
    padding: `${g.marginTopPx}px ${g.marginRightPx}px ${g.marginBottomPx}px ${g.marginLeftPx}px`,
    '--page-h': g.heightPx + 'px',
    '--page-gap': g.pageGapPx + 'px',
    '--body-spacer': g.bodySpacerPx + 'px',
    '--page-pad-l': g.marginLeftPx + 'px',
    '--page-pad-r': g.marginRightPx + 'px',
    '--page-pad-t': g.marginTopPx + 'px',
    '--page-pad-b': g.marginBottomPx + 'px',
    '--content-h': g.contentHeightPx + 'px',
    '--margin-t-in': pad.t + 'in',
    '--margin-r-in': pad.r + 'in',
    '--margin-b-in': pad.b + 'in',
    '--margin-l-in': pad.l + 'in'
  }
})

const showPageNumbers = computed(() => {
  if (props.viewMode !== 'print') return false
  if (section.value.pageNumber?.enabled) return true
  return props.pageNumbers
})

const pageSheets = computed(() => {
  if (props.viewMode !== 'print') return []
  return Array.from({ length: pageCount.value }, (_, index) => index + 1)
})

/** Opaque covers at every sheet gutter — hide bleed even when soft gaps lag. */
const gutterCovers = computed(() => {
  if (props.viewMode !== 'print') return []
  const n = Math.max(1, pageCount.value)
  // One cover between each pair of sheets (and extras if content still tall)
  const covers = []
  for (let i = 1; i < n; i += 1) {
    covers.push(i)
  }
  return covers
})

function gutterCoverStyle(index) {
  const g = geoPx.value
  const paper = props.pageColor || '#ffffff'
  // Leave a clear strip of margin next to the text area so a selected picture's resize/rotate
  // handles (drawn just outside it, like Word) aren't painted over. The gray gap stays covered.
  const bottomClear = Math.max(0, Math.min(8, g.marginBottomPx - 4))
  const topClear = Math.max(0, Math.min(32, g.marginTopPx - 4))
  const bottomPaper = g.marginBottomPx - bottomClear
  // Between page `index` and `index+1`: start just below the text area of sheet `index`
  const top = index * g.pageStridePx - g.pageGapPx - g.marginBottomPx + bottomClear
  return {
    top: `${top}px`,
    height: `${g.bodySpacerPx - bottomClear - topClear}px`,
    background: [
      'linear-gradient(to bottom,',
      `${paper} 0, ${paper} ${bottomPaper}px,`,
      `${WORD_WORKSPACE_GRAY} ${bottomPaper}px, ${WORD_WORKSPACE_GRAY} ${bottomPaper + g.pageGapPx}px,`,
      `${paper} ${bottomPaper + g.pageGapPx}px, ${paper} 100%)`
    ].join(' ')
  }
}

const columnStyle = computed(() => {
  // Print Layout: single column only — CSS columns break soft pagination (Word uses a real engine)
  if (props.viewMode === 'print') return { columnCount: 1 }
  const cols = props.columns
  if (cols === 2 || cols === '2') return { columnCount: 2, columnGap: '0.5in' }
  if (cols === 3 || cols === '3') return { columnCount: 3, columnGap: '0.4in' }
  if (cols === 'left') return { columnCount: 2, columnGap: '0.5in', columnWidth: '30%' }
  if (cols === 'right') return { columnCount: 2, columnGap: '0.5in' }
  return { columnCount: 1 }
})

const paperClass = computed(() => [
  props.viewMode,
  props.pageBorder,
  {
    marks: props.showMarks,
    numbered: showPageNumbers.value,
    lined: props.lineNumbers !== 'none',
    'line-restart': props.lineNumbers === 'restart',
    hyphenate: props.hyphenation,
    'cols-left': props.columns === 'left',
    'cols-right': props.columns === 'right',
    paged: props.viewMode === 'print',
    'hf-editing': Boolean(props.hfMode),
    'hf-dim-body': Boolean(props.hfMode) && section.value.showDocumentText === false
  }
])

function syncPageGapStorage() {
  const ed = props.editor
  if (!ed?.storage?.pageGaps || ed.isDestroyed) return false
  const g = geoPx.value
  const nextH = Math.max(80, g.contentHeightPx)
  const nextGap = g.bodySpacerPx
  const nextEnabled = props.viewMode === 'print'
  const changed =
    ed.storage.pageGaps.pageHeightPx !== nextH ||
    ed.storage.pageGaps.gap !== nextGap ||
    ed.storage.pageGaps.marginTopPx !== g.marginTopPx ||
    ed.storage.pageGaps.marginBottomPx !== g.marginBottomPx ||
    ed.storage.pageGaps.pageGapPx !== g.pageGapPx ||
    ed.storage.pageGaps.enabled !== nextEnabled

  ed.storage.pageGaps.pageHeightPx = nextH
  ed.storage.pageGaps.marginTopPx = g.marginTopPx
  ed.storage.pageGaps.marginBottomPx = g.marginBottomPx
  ed.storage.pageGaps.pageGapPx = g.pageGapPx
  ed.storage.pageGaps.gap = nextGap
  ed.storage.pageGaps.enabled = nextEnabled

  return changed
}

function wakePageGaps(force = false) {
  const ed = props.editor
  if (!ed?.storage?.pageGaps || ed.isDestroyed) return
  const changed = syncPageGapStorage()
  if (!force && !changed) return
  const sched = ed.storage.pageGaps._schedule
  if (typeof sched === 'function') sched()
}

/** Sheets the laid-out content actually reaches — a floor so text never sits below the last page. */
function pagesFromContent() {
  const dom = props.editor?.view?.dom
  if (!dom || !pageEl.value || props.viewMode !== 'print') return 1
  const last = dom.lastElementChild
  if (!last) return 1
  const stride = pageStridePx.value
  if (!stride) return 1
  const bottom = last.getBoundingClientRect().bottom - pageEl.value.getBoundingClientRect().top
  const bodyBottomInSheet = stride - geoPx.value.pageGapPx - geoPx.value.marginBottomPx
  // Page n holds content down to (n-1)*stride + bodyBottomInSheet
  return Math.max(1, Math.ceil((bottom - bodyBottomInSheet) / stride - 0.001) + 1)
}

function measurePages() {
  if (!pageEl.value) return
  syncPageGapStorage()
  const count = Math.max(1, Number(props.editor?.storage?.pageGaps?.pageCount) || 1, pagesFromContent())
  if (pageCount.value !== count) {
    pageCount.value = count
    emit('pages', count)
  }
}

let observer = null

// Any edit can change how far the content reaches; re-check the sheet count after it renders
watch(() => props.tick, () => nextTick(measurePages))

onMounted(() => {
  if (props.editor?.storage?.pageGaps) props.editor.storage.pageGaps.onPublish = () => nextTick(measurePages)
  wakePageGaps(true)
  measurePages()
  // Count sheets only — never restart pagination from ResizeObserver (that froze the UI)
  observer = new ResizeObserver(() => {
    measurePages()
  })
  if (pageEl.value) observer.observe(pageEl.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  if (props.editor?.storage?.pageGaps) {
    props.editor.storage.pageGaps.enabled = false
    props.editor.storage.pageGaps.onPublish = undefined
  }
})

watch(
  () => [props.editor, pageHeightPx.value, contentHeightPx.value, props.viewMode, props.metrics],
  () => {
    wakePageGaps(true)
    nextTick(measurePages)
  }
)

// Pagination runs inside the editor plugin; every transaction just re-reads the page count
watch(
  () => props.tick,
  () => nextTick(measurePages)
)

watch(
  () => [
    props.editor?.storage?.pageGaps?.pageCount,
    props.zoom,
    props.pageNumbers,
    props.pageNumberStyle,
    props.headerFooter,
    props.showHeader,
    props.showFooter
  ],
  () => nextTick(measurePages),
  { deep: true }
)

function sheetStyle(page) {
  const stride = pageStridePx.value
  return {
    top: `${(page - 1) * stride}px`,
    height: `${pageHeightPx.value}px`,
    backgroundColor: props.pageColor || '#ffffff'
  }
}

function pageTop(page) {
  return (page - 1) * pageStridePx.value
}

function headerHtmlFor(page) {
  return getHfHtml(hfState.value, 'header', page, props.sectionIndex)
}

function footerHtmlFor(page) {
  return getHfHtml(hfState.value, 'footer', page, props.sectionIndex)
}

function slotLabel(kind, page) {
  const slot = hfSlotForPage(section.value, page)
  const base = kind === 'header' ? 'Header' : 'Footer'
  if (slot === 'first') return `First Page ${base}`
  if (slot === 'even') return `Even Page ${base}`
  return base
}

function isEditingBand(kind, page) {
  return props.hfMode === kind && Number(props.hfEditPage) === page
}

/** Double-click zones = margin bands (Word: header/footer live in margin area). */
function hitStyle(page, kind) {
  const h = pageHeightPx.value
  const top = pageTop(page)
  const mt = marginTopPx.value
  const mb = marginBottomPx.value
  if (kind === 'header') return { top: `${top}px`, left: '0', right: '0', height: `${mt}px` }
  return { top: `${top + h - mb}px`, left: '0', right: '0', height: `${mb}px` }
}

/**
 * Resolve which header/footer margin band contains a point in paper-local coords.
 * Used instead of blocking overlay divs so body text stays selectable.
 */
function bandAtPoint(localY) {
  const h = pageHeightPx.value
  const stride = pageStridePx.value
  const mt = marginTopPx.value
  const mb = marginBottomPx.value
  if (h < 1 || stride < 1) return null
  const page = Math.floor(localY / stride) + 1
  if (page < 1 || page > pageCount.value) return null
  const yInPage = localY - (page - 1) * stride
  if (yInPage >= 0 && yInPage < mt) return { kind: 'header', page }
  if (yInPage > h - mb && yInPage <= h) return { kind: 'footer', page }
  return null
}

function onPaperDblClick(event) {
  if (props.readOnly || props.viewMode !== 'print' || props.hfMode) return
  const el = pageEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const scale = rect.height / Math.max(1, el.offsetHeight) || 1
  const localY = (event.clientY - rect.top) / scale
  const band = bandAtPoint(localY)
  if (!band) return
  event.preventDefault()
  event.stopPropagation()
  activate(band.kind, band.page)
}

function activate(kind, page = 1) {
  if (props.readOnly) return
  emit('activate-hf', { kind, page, slot: hfSlotForPage(section.value, page) })
}

function onUpdateHtml(kind, page, html) {
  emit('update:hf-html', { kind, page, slot: hfSlotForPage(section.value, page), html })
}

/** The dimmed body is not editable while in header/footer mode. */
function onBodyMouseDown(event) {
  if (props.hfMode) event.preventDefault()
}

/** Word: double-click the dimmed body to leave header/footer mode. */
function onBodyDblClick() {
  if (props.hfMode) emit('deactivate-hf')
}

/**
 * Page numbers sit on the header/footer from-edge lines (OOXML), not arbitrary offsets.
 * Footer numbers align their bottom to footer-from-bottom.
 */
function pageNumberBoxStyle(page) {
  const h = pageHeightPx.value
  const stride = pageStridePx.value
  const leftPad = geoPx.value.marginLeftPx
  const rightPad = geoPx.value.marginRightPx
  const inHeader = pnPosition.value === 'top'
  const sheetTop = (page - 1) * stride
  const justifyContent =
    pnAlign.value === 'left'
      ? 'flex-start'
      : pnAlign.value === 'right'
        ? 'flex-end'
        : 'center'

  if (inHeader) {
    return {
      top: `${sheetTop + headerFromTopPx.value}px`,
      left: `${leftPad}px`,
      right: `${rightPad}px`,
      transform: 'none',
      justifyContent
    }
  }

  return {
    top: `${sheetTop + h - footerFromBottomPx.value}px`,
    left: `${leftPad}px`,
    right: `${rightPad}px`,
    transform: 'translateY(-100%)',
    justifyContent
  }
}
</script>

<template>
  <article
    ref="pageEl"
    class="paper"
    :class="paperClass"
    :style="{ ...paperStyle, backgroundColor: viewMode === 'print' ? 'transparent' : pageColor }"
    @contextmenu.prevent="emit('contextmenu', $event)"
    @dblclick="onPaperDblClick"
  >
    <div v-if="viewMode === 'print'" class="page-chrome" aria-hidden="true">
      <div
        v-for="n in pageSheets"
        :key="'sheet-' + n"
        class="page-sheet"
        :style="sheetStyle(n)"
      />
    </div>

    <!-- Above body (z-index 5) so text never paints through gray gutters -->
    <div
      v-if="viewMode === 'print'"
      class="gutter-layer"
      aria-hidden="true"
    >
      <div
        v-for="i in gutterCovers"
        :key="'gutter-' + i"
        class="gutter-cover"
        :style="gutterCoverStyle(i)"
      />
    </div>

    <div v-if="watermark" class="watermark">{{ watermark }}</div>

    <!-- Visual margin hints only — pointer-events:none so they never cover body text -->
    <template v-if="viewMode === 'print' && !readOnly && !hfMode">
      <div
        v-for="n in pageSheets"
        :key="'hit-h-' + n"
        class="hf-hit header"
        :style="hitStyle(n, 'header')"
        aria-hidden="true"
      />
      <div
        v-for="n in pageSheets"
        :key="'hit-f-' + n"
        class="hf-hit footer"
        :style="hitStyle(n, 'footer')"
        aria-hidden="true"
      />
    </template>

    <template v-if="viewMode === 'print'">
      <PageHeaderFooter
        v-for="n in pageSheets"
        :key="'hdr-' + n + '-' + (isEditingBand('header', n) ? 'on' : 'off')"
        kind="header"
        :html="headerHtmlFor(n)"
        :active="isEditingBand('header', n)"
        :page="n"
        :total-pages="pageCount"
        :title="title"
        :author="author"
        :file-name="title"
        :page-format="pnFormat"
        :label="slotLabel('header', n)"
        :editing="Boolean(hfMode)"
        :margin-px="marginTopPx"
        :right-pad-px="geoPx.marginRightPx"
        :from-edge-px="headerFromTopPx"
        :side-pad-px="sidePadPx"
        :page-top-px="pageTop(n)"
        :page-height-px="pageHeightPx"
        :show-document-text="section.showDocumentText"
        :read-only="readOnly"
        @activate="activate('header', n)"
        @update:html="onUpdateHtml('header', n, $event)"
        @ready="emit('hf-editor-ready', $event)"
        @transaction="emit('hf-transaction')"
      />
      <PageHeaderFooter
        v-for="n in pageSheets"
        :key="'ftr-' + n + '-' + (isEditingBand('footer', n) ? 'on' : 'off')"
        kind="footer"
        :html="footerHtmlFor(n)"
        :active="isEditingBand('footer', n)"
        :page="n"
        :total-pages="pageCount"
        :title="title"
        :author="author"
        :file-name="title"
        :page-format="pnFormat"
        :label="slotLabel('footer', n)"
        :editing="Boolean(hfMode)"
        :margin-px="marginBottomPx"
        :right-pad-px="geoPx.marginRightPx"
        :from-edge-px="footerFromBottomPx"
        :side-pad-px="sidePadPx"
        :page-top-px="pageTop(n)"
        :page-height-px="pageHeightPx"
        :show-document-text="section.showDocumentText"
        :read-only="readOnly"
        @activate="activate('footer', n)"
        @update:html="onUpdateHtml('footer', n, $event)"
        @ready="emit('hf-editor-ready', $event)"
        @transaction="emit('hf-transaction')"
      />
    </template>

    <EditorContent
      v-if="editor"
      :editor="editor"
      class="surface"
      :class="{ muted: hfMode }"
      :style="columnStyle"
      @mousedown="onBodyMouseDown"
      @dblclick="onBodyDblClick"
    />

    <div v-if="showPageNumbers" class="page-numbers" aria-hidden="true">
      <div
        v-for="n in pageCount"
        :key="`${n}-${pnPosition}-${pnAlign}-${pnStyle}`"
        class="page-num-row"
        :class="[pnPosition, pnStyle, pnAlign]"
        :style="pageNumberBoxStyle(n)"
      >
        <span v-if="styleSpec.accent" class="accent-bar" />
        <span
          class="page-num"
          :class="{
            bold: styleSpec.bold,
            circle: styleSpec.circle,
            brackets: styleSpec.brackets,
            xofy: styleSpec.format === 'xofy'
          }"
        >{{ pageNumText(n) }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.paper {
  position: relative;
  background-color: #fff;
  box-shadow: 0 0 0 1px #8a8886, 0 2px 8px rgba(0, 0, 0, 0.28);
}

/* Word-like stacked sheets with real gutters (spacers live in the editor). */
.paper.paged {
  background-color: transparent;
  background-image: none;
  box-shadow: none;
}

.page-chrome {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.page-sheet {
  position: absolute;
  left: 0;
  right: 0;
  background: #fff;
  box-shadow: 0 0 0 1px #a6a6a6, 0 2px 8px rgba(0, 0, 0, 0.22);
}

.gutter-layer {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
}

/* Sheet-aligned gutter mask — hides any body text that drifts into the workspace gap */
.gutter-cover {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
  user-select: none;
}

.paper.box {
  box-shadow: inset 0 0 0 2px #000, 0 2px 8px rgba(0, 0, 0, 0.28);
}

.paper.paged.box .page-sheet {
  box-shadow: inset 0 0 0 2px #000, 0 2px 8px rgba(0, 0, 0, 0.28);
}

.paper.shadow {
  box-shadow: 6px 6px 0 #8a8886, 0 0 0 1px #8a8886;
}

.paper.paged.shadow .page-sheet {
  box-shadow: 6px 6px 0 #8a8886, 0 0 0 1px #8a8886;
}

.watermark {
  position: absolute;
  inset: 35% 0 auto;
  z-index: 1;
  text-align: center;
  font: 700 42px 'Segoe UI', sans-serif;
  color: rgba(180, 180, 180, 0.45);
  transform: rotate(-28deg);
  pointer-events: none;
  letter-spacing: 6px;
}

.page-numbers {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  overflow: visible;
}

.page-num-row {
  position: absolute;
  display: flex;
  align-items: center;
  min-height: 20px;
}

.page-num-row.left {
  justify-content: flex-start;
}

.page-num-row.center {
  justify-content: center;
}

.page-num-row.right {
  justify-content: flex-end;
}

/* Word Accent Bar: colored rule across the text width */
.page-num-row.accentBar {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}

.page-num-row.accentBar.bottom {
  flex-direction: column-reverse;
}

.page-num-row.accentBar .page-num {
  display: block;
  width: 100%;
}

.page-num-row.accentBar.left .page-num {
  text-align: left;
}

.page-num-row.accentBar.center .page-num {
  text-align: center;
}

.page-num-row.accentBar.right .page-num {
  text-align: right;
}

.accent-bar {
  display: block;
  width: 100%;
  height: 3px;
  background: #2b579a;
}

.page-num {
  font: 11pt Calibri, Carlito, 'Segoe UI', sans-serif;
  color: #000;
  line-height: 1.15;
  user-select: none;
}

.page-num.bold {
  font-weight: 700;
  font-size: 14pt;
  letter-spacing: 0.02em;
}

.page-num.xofy {
  color: #404040;
  font-size: 10pt;
}

.page-num.brackets {
  letter-spacing: 0.04em;
}

.page-num.circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid #000;
  border-radius: 50%;
  font-size: 10pt;
  font-weight: 600;
}

.paper.web {
  box-shadow: none;
}

.surface {
  min-height: 200px;
  position: relative;
  z-index: 1;
}

.surface.muted :deep(.word-prose) {
  opacity: 0.42;
}

.paper.hf-dim-body .surface :deep(.word-prose) {
  opacity: 0.28;
}

.hf-hit {
  position: absolute;
  z-index: 2;
  cursor: default;
  background: transparent;
  /* Never steal clicks/selection from body text — dblclick handled on .paper */
  pointer-events: none;
}

.paper:not(.hf-editing) .hf-hit:hover {
  background: transparent;
}

.paper.hf-editing .page-sheet {
  box-shadow: 0 0 0 1px #a6a6a6, 0 2px 8px rgba(0, 0, 0, 0.18);
}

.paper.hyphenate :deep(.word-prose) {
  hyphens: auto;
  -webkit-hyphens: auto;
}

.paper.lined :deep(.word-prose) {
  counter-reset: line;
}

.paper.lined :deep(.word-prose p),
.paper.lined :deep(.word-prose h1),
.paper.lined :deep(.word-prose h2),
.paper.lined :deep(.word-prose h3) {
  position: relative;
  padding-left: 28px;
}

.paper.lined :deep(.word-prose p:not(.no-line-num))::before,
.paper.lined :deep(.word-prose h1)::before,
.paper.lined :deep(.word-prose h2)::before,
.paper.lined :deep(.word-prose h3)::before {
  counter-increment: line;
  content: counter(line);
  position: absolute;
  left: 0;
  top: 0;
  width: 22px;
  text-align: right;
  font: 9pt Calibri, Carlito, sans-serif;
  color: #a19f9d;
  user-select: none;
}

.paper.line-restart {
  background-image:
    repeating-linear-gradient(
      to bottom,
      transparent 0,
      transparent calc(var(--page-h) - 1px),
      #c8c6c4 calc(var(--page-h) - 1px),
      #c8c6c4 var(--page-h)
    );
}

.paper.cols-left :deep(.surface) {
  column-width: auto;
}

.paper.cols-left :deep(.word-prose) > *:first-child {
  column-span: none;
}

.paper.cols-left :deep(.surface) {
  column-count: 2;
}

.paper.cols-left :deep(.surface)::before {
  content: '';
}

:deep(.word-prose) {
  position: relative;
  outline: none;
  min-height: var(--content-h, 240px);
  font-family: Calibri, Carlito, sans-serif;
  font-size: 11pt;
  font-weight: 400;
  line-height: 1.08;
  color: #000;
  text-align: left;
  direction: ltr;
  caret-color: #000;
  overflow: visible;
}

:deep(.word-prose .word-checkbox) {
  display: inline-block;
  cursor: pointer;
  user-select: none;
  margin: 0 2px;
  font-size: 12pt;
  line-height: 1;
  vertical-align: baseline;
  color: #201f1e;
}

:deep(.word-prose .word-checkbox.checked) {
  color: #2b579a;
}

:deep(.word-prose [data-double-underline]) {
  text-decoration-line: underline;
  text-decoration-style: double;
}

:deep(.word-prose .word-textbox) {
  min-height: 1.5em;
}

:deep(.word-prose .word-form-field) {
  display: inline-block;
  min-width: 8em;
  padding: 1px 4px;
  margin: 0 2px;
  border-bottom: 1px solid #2b579a;
  background: #deecf9;
  cursor: pointer;
  color: #201f1e;
}

:deep(.word-prose .word-form-field.empty) {
  color: #605e5c;
  font-style: italic;
}

:deep(.word-prose .word-tc-ins),
:deep(.word-prose ins[data-insertion]) {
  color: #107c10;
  text-decoration: underline;
  background: #dff6dd;
}

:deep(.word-prose .word-tc-del),
:deep(.word-prose del[data-deletion]) {
  color: #a4262c;
  text-decoration: line-through;
  background: #fde7e9;
}

:deep(.word-prose .word-shape) {
  display: block;
  margin: 8px 0;
  line-height: 0;
  cursor: pointer;
}

:deep(.word-prose .word-shape svg) {
  width: 100%;
  height: 100%;
  display: block;
}

:deep(.word-prose .word-equation) {
  display: inline-block;
  padding: 1px 6px;
  margin: 0 2px;
  font-family: 'Cambria Math', 'Times New Roman', serif;
  font-style: italic;
  background: #f3f2f1;
  border: 1px solid #c8c6c4;
  border-radius: 2px;
  cursor: pointer;
  white-space: pre-wrap;
}

:deep(.word-prose .word-equation.display) {
  display: block;
  text-align: center;
  margin: 8px 0;
  padding: 8px;
}

:deep(.word-prose .word-signature-line) {
  display: inline-block;
  min-width: 220px;
  margin: 16px 0 8px;
  font-family: Calibri, Carlito, sans-serif;
  font-size: 10pt;
}

:deep(.word-prose .word-signature-line .sig-rule) {
  border-top: 1px solid #000;
  height: 28px;
  margin-bottom: 2px;
}

:deep(.word-prose .word-signature-line .sig-name),
:deep(.word-prose .word-signature-line .sig-title),
:deep(.word-prose .word-signature-line .sig-date) {
  line-height: 1.2;
}

:deep(.word-prose .word-dropdown-field) {
  display: inline-block;
  min-width: 7em;
  padding: 1px 6px;
  margin: 0 2px;
  border: 1px solid #2b579a;
  background: #deecf9;
  cursor: pointer;
}

:deep(.word-prose ol) {
  list-style-type: decimal;
}

:deep(.word-prose ol ol) {
  list-style-type: lower-alpha;
}

:deep(.word-prose ol ol ol) {
  list-style-type: lower-roman;
}

:deep(.word-prose [data-tab]) {
  display: inline-block;
  white-space: pre;
}

:deep(.word-prose [style*="text-align:center"]),
:deep(.word-prose [style*="text-align: center"]) {
  text-align: center;
}

:deep(.word-prose [style*="text-align:right"]),
:deep(.word-prose [style*="text-align: right"]) {
  text-align: right;
}

:deep(.word-prose [style*="text-align:justify"]),
:deep(.word-prose [style*="text-align: justify"]) {
  text-align: justify;
}

.paper.marks :deep(.word-prose p)::after,
.paper.marks :deep(.word-prose h1)::after,
.paper.marks :deep(.word-prose h2)::after,
.paper.marks :deep(.word-prose li)::after {
  content: '¶';
  margin-left: 2px;
  color: #a19f9d;
}

:deep(.word-prose p) {
  margin-top: 0;
  margin-bottom: 8pt;
  font-size: 11pt;
  line-height: 1.08;
  text-align: left;
  orphans: 2;
  widows: 2;
}

:deep(.word-prose p.no-spacing) {
  margin-top: 0;
  margin-bottom: 0;
  line-height: 1;
}

:deep(.word-prose p.title) {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 28pt;
  font-weight: 300;
  line-height: 1.08;
  margin-top: 0;
  margin-bottom: 4pt;
}

:deep(.word-prose p.subtitle) {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 14pt;
  font-weight: 300;
  color: #5a5a5a;
  margin-top: 0;
  margin-bottom: 8pt;
}

:deep(.word-prose p.quote) {
  font-size: 11pt;
  font-style: italic;
  color: #404040;
  margin-top: 0;
  margin-bottom: 8pt;
  padding-left: 0.5in;
}

:deep(.word-prose p.reference) {
  margin-left: 0.5in;
  text-indent: -0.5in;
  margin-bottom: 8pt;
  line-height: 1.08;
}

:deep(.word-prose h1) {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 16pt;
  font-weight: 300;
  line-height: 1.08;
  color: #2f5496;
  margin-top: 12pt;
  margin-bottom: 0;
  break-after: avoid;
  page-break-after: avoid;
  orphans: 2;
  widows: 2;
}

:deep(.word-prose h2) {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 13pt;
  font-weight: 300;
  line-height: 1.08;
  color: #2f5496;
  margin-top: 2pt;
  margin-bottom: 0;
  break-after: avoid;
  page-break-after: avoid;
}

:deep(.word-prose h3) {
  font-family: 'Calibri Light', Calibri, Carlito, sans-serif;
  font-size: 12pt;
  font-weight: 300;
  line-height: 1.08;
  color: #1f3763;
  margin-top: 2pt;
  margin-bottom: 0;
  break-after: avoid;
  page-break-after: avoid;
}

:deep(.word-prose ul),
:deep(.word-prose ol) {
  margin: 0 0 8pt;
  padding-left: 36pt;
  font-size: 11pt;
  line-height: 1.08;
}

:deep(.word-prose li) {
  font-size: 11pt;
  margin: 0 0 2pt;
}

:deep(.word-prose img) {
  max-width: none;
}

:deep(.word-image),
:deep(.ProseMirror-selectednode) {
  outline: none;
}

:deep(.word-prose table) {
  border-collapse: collapse;
  width: 100%;
  margin: 8pt 0;
}

:deep(.word-prose td),
:deep(.word-prose th) {
  border: 1px solid #000;
  padding: 4px 8px;
  min-width: 48px;
  vertical-align: top;
}

:deep(.word-prose th) {
  background: #f2f2f2;
  font-weight: 600;
}

:deep(.word-prose table.table-grid td),
:deep(.word-prose table.table-grid th) {
  border: 1px solid #5b9bd5;
}

:deep(.word-prose table.table-grid th) {
  background: #5b9bd5;
  color: #fff;
}

:deep(.word-prose table.table-list td),
:deep(.word-prose table.table-list th) {
  border: none;
  border-bottom: 1px solid #c8c6c4;
}

:deep(.word-prose table.table-list th) {
  background: transparent;
  border-bottom: 2px solid #2b579a;
  color: #2b579a;
}

:deep(.word-prose table.table-banded tbody tr:nth-child(even) td) {
  background: #deecf9;
}

:deep(.word-prose table.table-banded th) {
  background: #2b579a;
  color: #fff;
}

:deep(.selectedCell) {
  background: #b4d7ff;
}

:deep(.page-break) {
  position: relative;
  box-sizing: border-box;
  display: block;
  height: 14px;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  user-select: none;
}

/* Word shows the "Page Break" marker only with formatting marks on */
.paper:not(.marks) :deep(.page-break) {
  height: 0;
  overflow: hidden;
}

.paper.marks :deep(.page-break)::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  border-top: 1px dotted #7a7a7a;
}

:deep(.page-break-label) {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 1;
  transform: translate(-50%, -50%);
  padding: 0 6px;
  background: #fff;
  font: 10px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #a19f9d;
  white-space: nowrap;
  pointer-events: none;
}

:deep(.fn-ref) {
  font-size: 8pt;
  color: #185abd;
  font-weight: 600;
  cursor: pointer;
}

:deep(.citation-ref) {
  background: #deecf9;
  border-radius: 2px;
  padding: 0 3px;
  color: #000;
  white-space: nowrap;
}

:deep(.word-caption) {
  margin: 4pt 0 12pt;
  text-align: center;
  font-size: 10pt;
  color: #595959;
}

:deep(.word-toc),
:deep(.word-tof),
:deep(.word-index),
:deep(.word-toa),
:deep(.word-bib) {
  margin: 12pt 0 18pt;
}

:deep(.word-toc a),
:deep(.word-tof a),
:deep(.word-index a),
/* Insert › Drop Cap (Word: Dropped / In margin, 3 lines by default) */
:deep(p[class*='dropcap-']::first-letter) {
  float: left;
  font-size: 3.9em;
  line-height: 0.82;
  margin: 0.06em 0.08em 0 0;
}

:deep(p.dc-lines-1::first-letter) { font-size: 1.3em; }
:deep(p.dc-lines-2::first-letter) { font-size: 2.6em; }
:deep(p.dc-lines-4::first-letter) { font-size: 5.1em; }
:deep(p.dc-lines-5::first-letter) { font-size: 6.4em; }

:deep(p.dropcap-margin::first-letter) {
  margin-left: -0.75em;
}

:deep(.word-video) {
  margin: 6px 0;
  line-height: 0;
}

:deep(.word-video iframe) {
  max-width: 100%;
  border: 0;
}

:deep(.word-video.ProseMirror-selectednode) {
  outline: 2px solid #185abd;
}

:deep(.cross-ref) {
  color: #0563c1;
  text-decoration: none;
}

:deep(.word-toc a:hover),
:deep(.word-tof a:hover),
:deep(.cross-ref:hover) {
  text-decoration: underline;
}

:deep(.toc-title) {
  text-align: left;
  font-size: 16pt;
  font-weight: 300;
  color: #2f5496;
  margin: 0 0 12pt;
}

:deep(.bib-title) {
  text-align: center;
  font-size: 16pt;
  font-weight: 400;
  margin: 0 0 12pt;
}

:deep(.toc-empty) {
  color: #616161;
  font-style: italic;
}

:deep(.toc-l1),
:deep(.toc-l2),
:deep(.toc-l3) {
  margin: 0 0 2pt;
  font-size: 11pt;
  font-family: Calibri, Carlito, 'Segoe UI', sans-serif;
}

:deep(.toc-l2) {
  padding-left: 18pt;
}

:deep(.toc-l3) {
  padding-left: 36pt;
}

:deep(.word-bib .bib-item),
:deep(p.bib-item) {
  margin: 0 0 8pt;
  margin-left: 0.5in;
  text-indent: -0.5in;
  font-size: 11pt;
  line-height: 1.15;
}

@media print {
  .paper {
    box-shadow: none;
    width: auto !important;
    min-height: auto !important;
    background: #fff !important;
  }

  .page-chrome {
    display: none !important;
  }

  :deep(.word-page-spacer) {
    display: none !important;
    height: 0 !important;
  }

  :deep(.page-break) {
    break-after: page;
    page-break-after: always;
    height: 0 !important;
  }

  .page-num {
    color: #000 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style>
