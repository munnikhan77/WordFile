<script setup>
import { EditorContent } from '@tiptap/vue-3'
import { createHeaderFooterEditor } from '~/composables/useHeaderFooterEditor'
import {
  emptyHfHtml,
  hfHasContent,
  substituteFields
} from '~/utils/headerFooter'

const props = defineProps({
  kind: { type: String, required: true },
  html: { type: String, default: '' },
  active: { type: Boolean, default: false },
  page: { type: Number, default: 1 },
  totalPages: { type: Number, default: 1 },
  title: { type: String, default: 'Document' },
  author: { type: String, default: 'Author' },
  fileName: { type: String, default: 'Document1' },
  pageFormat: { type: String, default: 'arabic' },
  label: { type: String, default: '' },
  /** OOXML: header = from page top to header top; footer = from page bottom to footer bottom. */
  fromEdgePx: { type: Number, default: 48 },
  sidePadPx: { type: Number, default: 96 },
  pageTopPx: { type: Number, default: 0 },
  pageHeightPx: { type: Number, default: 1056 },
  showDocumentText: { type: Boolean, default: true },
  readOnly: { type: Boolean, default: false },
  /** Header/footer mode is on (Word shows every band's boundary, not just the active one). */
  editing: { type: Boolean, default: false },
  /** Top margin (header) / bottom margin (footer) — where Word draws the dashed boundary. */
  marginPx: { type: Number, default: 96 },
  rightPadPx: { type: Number, default: null }
})

const emit = defineEmits(['update:html', 'activate', 'deactivate', 'ready', 'transaction'])

const root = ref(null)
const editor = shallowRef(null)
const localHtml = ref(props.html || emptyHfHtml())

const isHeader = computed(() => props.kind === 'header')
const bandLabel = computed(() => props.label || (isHeader.value ? 'Header' : 'Footer'))

const previewHtml = computed(() =>
  substituteFields(props.html || emptyHfHtml(), {
    page: props.page,
    total: props.totalPages,
    title: props.title,
    author: props.author,
    fileName: props.fileName,
    format: props.pageFormat
  })
)

const visible = computed(() => props.active || props.editing || hfHasContent(props.html))

/** In header/footer mode the band fills the margin area, so clicking anywhere there edits it. */
const bandMinHeight = computed(() =>
  props.editing ? Math.max(24, props.marginPx - props.fromEdgePx) : 0
)
const rightPad = computed(() => props.rightPadPx ?? props.sidePadPx)

/**
 * Word Page Setup geometry (no pixel fudge):
 * - Header band top = pageTop + headerFromTop
 * - Footer band bottom = pageTop + pageHeight − footerFromBottom
 *   (OOXML: distance from page bottom edge to bottom of footer)
 */
const bandStyle = computed(() => {
  const common = {
    left: `${props.sidePadPx}px`,
    right: `${rightPad.value}px`,
    minHeight: bandMinHeight.value ? `${bandMinHeight.value}px` : undefined,
    '--bleed-l': `${props.sidePadPx}px`,
    '--bleed-r': `${rightPad.value}px`
  }
  if (isHeader.value) {
    return {
      ...common,
      top: `${props.pageTopPx + props.fromEdgePx}px`,
      bottom: 'auto',
      transform: 'none'
    }
  }
  return {
    ...common,
    top: `${props.pageTopPx + props.pageHeightPx - props.fromEdgePx}px`,
    bottom: 'auto',
    transform: 'translateY(-100%)'
  }
})

function mountEditor() {
  if (editor.value) return
  editor.value = createHeaderFooterEditor({
    content: props.html || emptyHfHtml(),
    editable: !props.readOnly,
    placeholder: '',
    onUpdate: (html) => {
      localHtml.value = html
      emit('update:html', html)
    },
    onTransaction: () => emit('transaction'),
    onFocus: () => emit('activate', props.kind)
  })
  emit('ready', editor.value)
}

function destroyEditor() {
  editor.value?.destroy()
  editor.value = null
}

function onDblClick(event) {
  if (props.readOnly) return
  event.preventDefault()
  event.stopPropagation()
  emit('activate', props.kind)
}

function onBandClick(event) {
  if (props.active) {
    event.stopPropagation()
    return
  }
  // In header/footer mode a single click moves into any header or footer
  if (props.editing && !props.readOnly) {
    event.preventDefault()
    event.stopPropagation()
    emit('activate', props.kind)
  }
}

watch(
  () => props.active,
  (active) => {
    if (active) {
      mountEditor()
      nextTick(() => {
        editor.value?.commands.setContent(props.html || emptyHfHtml(), false)
        focusEditor()
      })
    } else {
      destroyEditor()
    }
  },
  { immediate: true }
)

watch(
  () => props.html,
  (html) => {
    if (!props.active || !editor.value) return
    const current = editor.value.getHTML()
    if (html && html !== current && html !== localHtml.value) {
      editor.value.commands.setContent(html, false)
    }
  }
)

/**
 * Word puts the caret in the header/footer as soon as it opens. The editor view is attached by
 * <EditorContent> a render later, so retry for a few frames until the caret is really there.
 */
function focusEditor(tries = 20) {
  const ed = editor.value
  if (!ed || ed.isDestroyed || !props.active) return
  if (ed.view.dom.isConnected) {
    ed.commands.focus('end', { scrollIntoView: false })
    if (ed.view.hasFocus()) return
  }
  if (tries > 0) requestAnimationFrame(() => focusEditor(tries - 1))
}

/** "Edit Header", "Go to Footer" etc. while this band is already open still move the caret here. */
function onFocusRequest(event) {
  if (event.detail?.kind === props.kind) nextTick(() => focusEditor())
}

onMounted(() => window.addEventListener('word-hf-focus', onFocusRequest))
onBeforeUnmount(() => window.removeEventListener('word-hf-focus', onFocusRequest))
onBeforeUnmount(destroyEditor)

defineExpose({
  editor: computed(() => editor.value),
  focus: () => focusEditor()
})
</script>

<template>
  <div
    v-show="visible"
    ref="root"
    class="hf-band"
    :class="[kind, { active, editing, dim: !showDocumentText && active }]"
    :style="bandStyle"
    @dblclick="onDblClick"
    @mousedown="onBandClick"
  >
    <!-- Word: blue dashed boundary across the page + "Header"/"Footer" tab at the left margin -->
    <div v-if="editing" class="hf-boundary" aria-hidden="true">
      <span class="hf-tag">{{ bandLabel }}</span>
    </div>

    <div class="hf-body">
      <EditorContent v-if="active && editor" :editor="editor" class="hf-editor" />
      <div
        v-else
        class="hf-preview"
        :class="{ empty: !hfHasContent(html) }"
        v-html="previewHtml"
      />
    </div>
  </div>
</template>

<style scoped>
.hf-band {
  position: absolute;
  z-index: 6;
  display: flex;
  flex-direction: column;
  min-height: 28px;
  pointer-events: auto;
  cursor: default;
}

.hf-band.editing {
  z-index: 12;
  cursor: text;
}

/* Footer text sits on the footer-from-bottom line; extra band space goes above it */
.hf-band.footer {
  justify-content: flex-end;
}

.hf-boundary {
  position: absolute;
  left: calc(-1 * var(--bleed-l, 96px));
  right: calc(-1 * var(--bleed-r, 96px));
  height: 0;
  border-top: 1px dashed #4a73b8;
  pointer-events: none;
  user-select: none;
}

.hf-band.header .hf-boundary {
  top: 100%;
}

.hf-band.footer .hf-boundary {
  top: 0;
}

.hf-tag {
  position: absolute;
  left: var(--bleed-l, 96px);
  padding: 1px 6px 2px;
  font: 11px/1.2 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #1f3864;
  white-space: nowrap;
  background: #dde6f4;
  border: 1px solid #a3b8da;
}

.hf-band.header .hf-tag {
  top: 0;
  border-top: 0;
}

.hf-band.footer .hf-tag {
  bottom: 0;
  border-bottom: 0;
}

.hf-body {
  min-height: 20px;
}

.hf-preview,
.hf-editor :deep(.hf-prose) {
  min-height: 20px;
  /* Word built-in Header/Footer styles: Calibri 11, single spacing */
  font: 11pt Calibri, Carlito, 'Segoe UI', sans-serif;
  color: #000;
  line-height: 1;
  outline: none;
}

.hf-preview.empty {
  color: transparent;
  min-height: 20px;
}

.hf-preview :deep(p),
.hf-editor :deep(.hf-prose p) {
  margin: 0;
  line-height: 1;
}

/*
 * Blank lines are stored as <p></p>. ProseMirror gives them a trailing <br>
 * while editing, but the static preview would collapse them to zero height —
 * so text pushed down with Enter jumped back up after closing the header.
 */
.hf-preview :deep(p:empty)::before {
  content: '\200b';
}

.hf-preview :deep([style*='text-align: center']),
.hf-preview :deep([style*='text-align:center']),
.hf-editor :deep(.hf-prose [style*='text-align: center']),
.hf-editor :deep(.hf-prose [style*='text-align:center']) {
  text-align: center;
}

.hf-preview :deep([style*='text-align: right']),
.hf-preview :deep([style*='text-align:right']),
.hf-editor :deep(.hf-prose [style*='text-align: right']),
.hf-editor :deep(.hf-prose [style*='text-align:right']) {
  text-align: right;
}

.hf-preview :deep([style*='text-align: left']),
.hf-preview :deep([style*='text-align:left']),
.hf-editor :deep(.hf-prose [style*='text-align: left']),
.hf-editor :deep(.hf-prose [style*='text-align:left']) {
  text-align: left;
}

.hf-preview :deep(.doc-field),
.hf-editor :deep(.doc-field) {
  display: inline;
  padding: 0 1px;
  background: rgba(43, 87, 154, 0.08);
  border-radius: 1px;
}

.hf-band:not(.active) .hf-preview {
  pointer-events: none;
}

/* Word fades header/footer content while the body is being edited */
.hf-band:not(.editing) .hf-preview {
  opacity: 0.5;
}

@media print {
  .hf-band:not(.editing) .hf-preview {
    opacity: 1;
  }
}

/* Invisible hit target when empty so double-click still works near margins */
.hf-band:not(.active):not(:has(.hf-preview:not(.empty))) {
  min-height: 32px;
}
</style>
