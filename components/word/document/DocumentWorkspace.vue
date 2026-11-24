<script setup>
import { inchesToPx } from '~/utils/pageMetrics'
import { pageAtPos } from '~/utils/tiptap/pageGaps'
import {
  WORD_CANVAS_PAD_BOTTOM_PX,
  WORD_CANVAS_PAD_TOP_PX,
  WORD_CANVAS_PAD_X_PX,
  WORD_PAGE_GAP_IN,
  WORD_WORKSPACE_GRAY
} from '~/constants/wordBehavior'

const TAB_CYCLE = ['left', 'center', 'right', 'decimal', 'bar']
const TAB_TITLE = {
  left: 'Left Tab',
  center: 'Center Tab',
  right: 'Right Tab',
  decimal: 'Decimal Tab',
  bar: 'Bar Tab'
}

const props = defineProps({
  editor: { type: Object, default: null },
  metrics: { type: Object, required: true },
  zoom: { type: Number, required: true },
  viewMode: { type: String, required: true },
  showRuler: { type: Boolean, default: true },
  showNav: { type: Boolean, default: false },
  showMarks: { type: Boolean, default: false },
  headings: { type: Array, default: () => [] },
  header: { type: String, default: '' },
  footer: { type: String, default: '' },
  showHeader: { type: Boolean, default: false },
  showFooter: { type: Boolean, default: false },
  pageNumbers: { type: Boolean, default: false },
  pageNumberPosition: { type: String, default: 'bottom' },
  pageNumberAlign: { type: String, default: 'center' },
  pageNumberStyle: { type: String, default: 'plain' },
  readOnly: { type: Boolean, default: false },
  pageColor: { type: String, default: '#ffffff' },
  watermark: { type: String, default: '' },
  pageBorder: { type: String, default: 'none' },
  headerFooter: { type: Object, default: null },
  hfMode: { type: String, default: null },
  hfEditPage: { type: Number, default: 1 },
  sectionIndex: { type: Number, default: 0 },
  title: { type: String, default: 'Document1' },
  author: { type: String, default: 'Author' },
  columns: { type: [Number, String], default: 1 },
  lineNumbers: { type: String, default: 'none' },
  hyphenation: { type: Boolean, default: false },
  showGrid: { type: Boolean, default: false },
  pageMovement: { type: String, default: 'vertical' },
  scrollTop: { type: Number, default: 0 },
  scrollRestore: { type: Number, default: 0 },
  tick: { type: Number, default: 0 }
})

const emit = defineEmits([
  'update:header',
  'update:footer',
  'update:showNav',
  'update:margin',
  'update:hf-html',
  'activate-hf',
  'deactivate-hf',
  'hf-editor-ready',
  'hf-transaction',
  'pages',
  'page',
  'scroll',
  'jump',
  'contextmenu'
])

const canvasEl = ref(null)
const tabType = ref('left')
const pageHeight = computed(() => inchesToPx(props.metrics.heightIn, props.zoom))
/** Word DisplayPageBoundaries gray strip (scales with zoom like page height). */
const PAGE_GAP = computed(() => inchesToPx(WORD_PAGE_GAP_IN, props.zoom))
const pageStride = computed(() => pageHeight.value + PAGE_GAP.value)

/** Space between the ruler bar and the first sheet. */
const STAGE_TOP_GAP = 12

/** Word draws the vertical ruler beside the page holding the insertion point. */
const vRulerOffset = computed(() => {
  props.tick
  const page = props.editor ? pageAtPos(props.editor, props.editor.state.selection.head) : 1
  return STAGE_TOP_GAP + (page - 1) * inchesToPx(props.metrics.heightIn + WORD_PAGE_GAP_IN, 100)
})

let applyingScroll = false
let scrollLock = false

function clampScroll(top) {
  const el = canvasEl.value
  if (!el) return 0
  const max = Math.max(0, el.scrollHeight - el.clientHeight)
  return Math.max(0, Math.min(Number(top) || 0, max))
}

function restoreScroll() {
  if (!canvasEl.value) return
  applyingScroll = true
  scrollLock = true
  canvasEl.value.scrollTop = clampScroll(props.scrollTop)
  requestAnimationFrame(() => {
    applyingScroll = false
    requestAnimationFrame(() => {
      scrollLock = false
    })
  })
}

function onCanvasScroll() {
  if (applyingScroll || scrollLock) return
  const el = canvasEl.value
  if (!el) return
  emit('scroll', el.scrollTop)
  const stride = (props.viewMode === 'print' ? pageStride.value : pageHeight.value) || 1
  const page = Math.max(1, Math.floor((el.scrollTop + stride * 0.2) / stride) + 1)
  emit('page', page)
}

function cycleTab() {
  const index = TAB_CYCLE.indexOf(tabType.value)
  tabType.value = TAB_CYCLE[(index + 1) % TAB_CYCLE.length]
}

function applyMargin(partial) {
  emit('update:margin', {
    t: props.metrics.margin.t,
    r: props.metrics.margin.r,
    b: props.metrics.margin.b,
    l: props.metrics.margin.l,
    ...partial
  })
}

let indentOrigin = null

function applyIndent(attrs, preview = false) {
  if (!props.editor) return
  if (preview) {
    if (!indentOrigin) {
      const type = props.editor.isActive('heading') ? 'heading' : 'paragraph'
      const current = props.editor.getAttributes(type) || {}
      indentOrigin = {
        indent: Number(current.indent) || 0,
        firstLine: Number(current.firstLine) || 0,
        rightIndent: Number(current.rightIndent) || 0
      }
    }
    props.editor.commands.setIndentation(attrs, { history: false })
    return
  }
  if (indentOrigin) {
    props.editor.commands.setIndentation(indentOrigin, { history: false })
    indentOrigin = null
  }
  props.editor.commands.setIndentation(attrs)
}

function applyTabs(stops) {
  props.editor?.commands.setIndentation({ tabStops: stops })
}

function focusSurface() {
  if (props.readOnly || !props.editor?.view?.dom) return
  try {
    props.editor.commands.focus(undefined, { scrollIntoView: false })
    props.editor.view.dom.focus({ preventScroll: true })
  } catch {
    // ignore
  }
}

function onCanvasMouseDown(event) {
  const target = event.target
  if (!(target instanceof Element)) return
  if (target.closest('button, input, textarea, select, .ruler, .hf-band, .nav-pane')) return
  focusSurface()
}

watch(() => props.scrollRestore, () => {
  nextTick(restoreScroll)
})

onMounted(() => {
  nextTick(() => {
    restoreScroll()
  })
})
</script>

<template>
  <div class="workspace">
    <NavPane
      v-if="showNav"
      :headings="headings"
      @jump="emit('jump', $event)"
      @close="emit('update:showNav', false)"
    />

    <div
      ref="canvasEl"
      class="canvas"
      :class="[viewMode, { grid: showGrid, side: pageMovement === 'side', ruled: showRuler && viewMode === 'print' }]"
      @scroll.passive="onCanvasScroll"
      @mousedown="onCanvasMouseDown"
    >
      <div
        v-if="viewMode === 'print'"
        class="stage"
        :class="{ ruled: showRuler }"
        :style="{ zoom: zoom / 100 }"
      >
        <template v-if="showRuler">
          <div class="corner sticky-top sticky-left">
            <button type="button" class="tab-sel" :title="TAB_TITLE[tabType]" @click="cycleTab">
              <span :class="['glyph', tabType]" />
            </button>
          </div>
          <DocumentRuler
            class="h-ruler sticky-top"
            :length-in="metrics.widthIn"
            :start-margin="metrics.margin.l"
            :end-margin="metrics.margin.r"
            :zoom="100"
            :editor="editor"
            :tick="tick"
            :tab-type="tabType"
            @update:margin="applyMargin"
            @indent="(attrs, preview) => applyIndent(attrs, preview)"
            @tabs="applyTabs"
          />
          <div class="rail top west sticky-top" />
          <div class="rail top east sticky-top" />
          <DocumentRuler
            class="v-ruler sticky-left"
            :style="{ marginTop: vRulerOffset + 'px' }"
            vertical
            :length-in="metrics.heightIn"
            :start-margin="metrics.margin.t"
            :end-margin="metrics.margin.b"
            :zoom="100"
            @update:margin="applyMargin"
          />
        </template>
        <DocumentPage
          :editor="editor"
          :metrics="metrics"
          :zoom="100"
          :view-mode="viewMode"
          :header="header"
          :footer="footer"
          :show-header="showHeader"
          :show-footer="showFooter"
          :header-footer="headerFooter"
          :hf-mode="hfMode"
          :hf-edit-page="hfEditPage"
          :section-index="sectionIndex"
          :title="title"
          :author="author"
          :page-numbers="pageNumbers"
          :page-number-position="pageNumberPosition"
          :page-number-align="pageNumberAlign"
          :page-number-style="pageNumberStyle"
          :read-only="readOnly"
          :show-marks="showMarks"
          :page-height="pageHeight"
          :page-color="pageColor"
          :watermark="watermark"
          :page-border="pageBorder"
          :columns="columns"
          :line-numbers="lineNumbers"
          :hyphenation="hyphenation"
          :tick="tick"
          @update:header="emit('update:header', $event)"
          @update:footer="emit('update:footer', $event)"
          @update:hf-html="emit('update:hf-html', $event)"
          @activate-hf="emit('activate-hf', $event)"
          @deactivate-hf="emit('deactivate-hf')"
          @hf-editor-ready="emit('hf-editor-ready', $event)"
          @hf-transaction="emit('hf-transaction')"
          @contextmenu="emit('contextmenu', $event)"
          @pages="emit('pages', $event)"
        />
      </div>

      <DocumentPage
        v-else
        :editor="editor"
        :metrics="metrics"
        :zoom="zoom"
        :view-mode="viewMode"
        :header="header"
        :footer="footer"
        :show-header="showHeader"
        :show-footer="showFooter"
        :header-footer="headerFooter"
        :hf-mode="hfMode"
        :hf-edit-page="hfEditPage"
        :section-index="sectionIndex"
        :title="title"
        :author="author"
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
        :tick="tick"
        @update:header="emit('update:header', $event)"
        @update:footer="emit('update:footer', $event)"
        @update:hf-html="emit('update:hf-html', $event)"
        @activate-hf="emit('activate-hf', $event)"
        @deactivate-hf="emit('deactivate-hf')"
        @hf-editor-ready="emit('hf-editor-ready', $event)"
        @hf-transaction="emit('hf-transaction')"
        @contextmenu="emit('contextmenu', $event)"
        @pages="emit('pages', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
.workspace {
  display: flex;
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
}

.canvas {
  flex: 1;
  width: 100%;
  min-width: 0;
  overflow: auto;
  /* Word Print Layout stage — flat gray workspace, not a patterned web canvas */
  background: v-bind(WORD_WORKSPACE_GRAY);
  padding: v-bind(WORD_CANVAS_PAD_TOP_PX + 'px') v-bind(WORD_CANVAS_PAD_X_PX + 'px')
    v-bind(WORD_CANVAS_PAD_BOTTOM_PX + 'px');
}

.canvas.ruled {
  padding: 0 0 v-bind(WORD_CANVAS_PAD_BOTTOM_PX + 'px');
}

.canvas.grid {
  background-image:
    linear-gradient(to right, rgba(0, 0, 0, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(0, 0, 0, 0.06) 1px, transparent 1px);
  background-size: 24px 24px;
  background-color: v-bind(WORD_WORKSPACE_GRAY);
}

.canvas.side .stage {
  display: flex;
}

.canvas.outline,
.canvas.draft {
  background: #fff;
  padding: 24px 48px;
}

.canvas.web,
.canvas.read {
  background: #fff;
  padding: 0;
}

.stage {
  display: grid;
  width: max-content;
  margin: 0 auto;
  align-items: start;
  transform-origin: top center;
}

.stage.ruled {
  /* Word: vertical ruler hugs the window's left edge; the ruler bar spans the top */
  width: 100%;
  min-width: max-content;
  grid-template-columns: 22px minmax(24px, 1fr) auto minmax(24px, 1fr);
  grid-template-rows: 22px auto;
  align-items: stretch;
}

.stage.ruled :deep(.paper) {
  grid-column: 3;
  grid-row: 2;
  margin-top: 12px;
}

.rail {
  background: v-bind(WORD_WORKSPACE_GRAY);
}

.rail.top {
  height: 22px;
  z-index: 11;
  background: #e6e6e6;
  border-bottom: 1px solid #c8c6c4;
}

.rail.top.west {
  grid-column: 2;
  grid-row: 1;
}

.rail.top.east {
  grid-column: 4;
  grid-row: 1;
}

.corner {
  grid-column: 1;
  grid-row: 1;
  width: 22px;
  height: 22px;
  background: #edeeef;
  border-right: 1px solid #c8c6c4;
  border-bottom: 1px solid #c8c6c4;
  z-index: 12;
}

.h-ruler {
  grid-column: 3;
  grid-row: 1;
  z-index: 11;
}

.v-ruler {
  grid-column: 1;
  grid-row: 2;
  z-index: 10;
  align-self: start;
}

.sticky-top {
  position: sticky;
  top: 0;
}

.sticky-left {
  position: sticky;
  left: 0;
}

.tab-sel {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: #f3f2f1;
  cursor: pointer;
}

.tab-sel:hover {
  background: #deecf9;
}

.glyph {
  display: block;
  width: 10px;
  height: 10px;
}

.glyph.left {
  background:
    linear-gradient(#44546a, #44546a) 1px 1px / 2px 8px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 7px / 7px 2px no-repeat;
}

.glyph.center {
  background:
    linear-gradient(#44546a, #44546a) 4px 1px / 2px 8px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 7px / 8px 2px no-repeat;
}

.glyph.right {
  background:
    linear-gradient(#44546a, #44546a) 7px 1px / 2px 8px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 7px / 8px 2px no-repeat;
}

.glyph.decimal {
  background:
    linear-gradient(#44546a, #44546a) 4px 0 / 2px 7px no-repeat,
    linear-gradient(#44546a, #44546a) 1px 6px / 8px 2px no-repeat,
    radial-gradient(circle at 8px 9px, #44546a 1.2px, transparent 1.3px);
}

.glyph.bar {
  background: linear-gradient(#44546a, #44546a) 4px 0 / 2px 10px no-repeat;
}

@media print {
  .stage {
    zoom: 1 !important;
    width: max-content !important;
    grid-template-columns: auto !important;
    grid-template-rows: auto !important;
  }

  .canvas {
    background: #fff;
    overflow: visible;
    padding: 0;
  }

  .corner,
  .rail,
  .h-ruler,
  .v-ruler {
    display: none !important;
  }

  .stage.ruled :deep(.paper) {
    grid-column: auto;
    grid-row: auto;
  }
}
</style>
