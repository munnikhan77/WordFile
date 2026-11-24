<script setup>
const props = defineProps({
  tab: { type: String, required: true },
  editor: { type: Object, default: null },
  tick: { type: Number, default: 0 },
  inTable: { type: Boolean, default: false },
  inPicture: { type: Boolean, default: false },
  inHeaderFooter: { type: Boolean, default: false },
  hfKind: { type: String, default: 'header' },
  hfSection: { type: Object, default: null },
  hfSlot: { type: String, default: 'primary' },
  hfEditor: { type: Object, default: null },
  title: { type: String, default: 'Document1' },
  pageSize: { type: String, required: true },
  orientation: { type: String, required: true },
  margins: { type: String, required: true },
  viewMode: { type: String, required: true },
  showRuler: { type: Boolean, required: true },
  showNav: { type: Boolean, required: true },
  zoom: { type: Number, required: true },
  wordCount: { type: Number, default: 0 },
  charCount: { type: Number, default: 0 },
  headings: { type: Array, default: () => [] },
  showMarks: { type: Boolean, default: false },
  pageCount: { type: Number, default: 1 },
  collapsed: { type: Boolean, default: false },
  theme: { type: String, default: 'office' },
  pageColor: { type: String, default: '#ffffff' },
  watermark: { type: String, default: '' },
  showGrid: { type: Boolean, default: false },
  pageMovement: { type: String, default: 'vertical' },
  mergePreview: { type: Boolean, default: false },
  columns: { type: [Number, String], default: 1 },
  lineNumbers: { type: String, default: 'none' },
  hyphenation: { type: Boolean, default: false }
})

const emit = defineEmits([
  'update:tab',
  'file',
  'share',
  'collapse',
  'find',
  'replace',
  'toggle-header',
  'toggle-footer',
  'page-numbers',
  'remove-page-numbers',
  'comment',
  'cross-ref',
  'update:pageSize',
  'update:orientation',
  'update:margins',
  'update:viewMode',
  'update:showRuler',
  'update:showNav',
  'update:zoom',
  'update:showMarks',
  'update:theme',
  'update:pageColor',
  'update:watermark',
  'page-border',
  'spacing',
  'update:showGrid',
  'update:pageMovement',
  'focus',
  'new-window',
  'update:mergePreview',
  'finish-merge',
  'update:columns',
  'update:lineNumbers',
  'update:hyphenation',
  'section-break',
  'close-header-footer',
  'go-header',
  'go-footer',
  'update:hf-section',
  'insert-header',
  'insert-footer',
  'remove-header',
  'remove-footer',
  'insert-hf-field',
  'prev-section',
  'next-section'
])

/**
 * Word scales the ribbon down as the window narrows instead of scrolling:
 * 1 = hide small-button labels, 2 = compact large buttons, 3 = icons only.
 */
/**
 * In header/footer mode, Home formats the header/footer — never the body. If the header editor
 * isn't mounted yet, Home is disabled rather than silently falling back to the body.
 */
const activeHfEditor = computed(() => {
  const ed = props.hfEditor
  return ed && !ed.isDestroyed ? ed : null
})

const bodyEl = ref(null)
const rootEl = ref(null)

/** Collapsed ribbon: clicking a tab shows it temporarily (Word flyout). */
const peek = ref(false)

function onTabClick(tab) {
  emit('update:tab', tab)
  if (props.collapsed) peek.value = !(peek.value && tab === props.tab)
}

function onDocMouseDown(event) {
  if (!peek.value) return
  if (rootEl.value?.contains(event.target)) return
  // Menus teleported out of the ribbon count as inside
  if (event.target instanceof Element && event.target.closest('[class*="flyout"], [class*="popover"], [class*="menu"], [role="dialog"]')) return
  peek.value = false
}

function onDocKey(event) {
  if (event.key === 'Escape') peek.value = false
}

watch(() => props.collapsed, () => {
  peek.value = false
})
const fitLevel = ref(0)
let fitting = false

async function fitRibbon() {
  const el = bodyEl.value
  if (!el || fitting) return
  fitting = true
  try {
    fitLevel.value = 0
    await nextTick()
    while (el.scrollWidth > el.clientWidth + 1 && fitLevel.value < 3) {
      fitLevel.value += 1
      await nextTick()
    }
  } finally {
    fitting = false
  }
}

let fitObserver = null
let lastWidth = 0
onMounted(() => {
  document.addEventListener('mousedown', onDocMouseDown, true)
  document.addEventListener('keydown', onDocKey)
  fitObserver = new ResizeObserver((entries) => {
    const w = Math.round(entries[0]?.contentRect.width || 0)
    if (w === lastWidth) return
    lastWidth = w
    fitRibbon()
  })
  watch(bodyEl, (el, old) => {
    if (old) fitObserver.unobserve(old)
    if (el) fitObserver.observe(el)
  }, { immediate: true })
})
onBeforeUnmount(() => {
  fitObserver?.disconnect()
  document.removeEventListener('mousedown', onDocMouseDown, true)
  document.removeEventListener('keydown', onDocKey)
})
watch(
  () => [props.tab, props.inTable, props.inPicture, props.inHeaderFooter, props.collapsed, peek.value],
  () => nextTick(fitRibbon)
)
</script>

<template>
  <section ref="rootEl" class="ribbon">
    <RibbonTabs
      :current="tab"
      :in-table="inTable"
      :in-picture="inPicture"
      :in-header-footer="inHeaderFooter"
      :collapsed="collapsed"
      @update:current="onTabClick"
      @file="emit('file')"
      @share="emit('share')"
      @collapse="emit('collapse')"
    />

    <div
      v-if="!collapsed || peek"
      ref="bodyEl"
      class="body"
      :class="[fitLevel ? 'fit-' + fitLevel : '', { peek: collapsed && peek }]"
    >
      <HeaderFooterRibbon
        v-if="tab === 'HeaderFooter'"
        :kind="hfKind"
        :section="hfSection || undefined"
        :slot="hfSlot"
        :page-count="pageCount"
        :title="title"
        :hf-editor="hfEditor"
        :tick="tick"
        @close="emit('close-header-footer')"
        @go-header="emit('go-header')"
        @go-footer="emit('go-footer')"
        @update:section="emit('update:hf-section', $event)"
        @insert-header="emit('insert-header', $event)"
        @insert-footer="emit('insert-footer', $event)"
        @remove-header="emit('remove-header')"
        @remove-footer="emit('remove-footer')"
        @page-numbers="emit('page-numbers', $event)"
        @remove-page-numbers="emit('remove-page-numbers')"
        @insert-field="emit('insert-hf-field', $event)"
        @prev-section="emit('prev-section')"
        @next-section="emit('next-section')"
      />
      <HomeRibbon
        v-else-if="tab === 'Home'"
        :editor="inHeaderFooter ? activeHfEditor : editor"
        :tick="tick"
        :show-marks="showMarks"
        @find="emit('find')"
        @replace="emit('replace')"
        @update:show-marks="emit('update:showMarks', $event)"
      />
      <InsertRibbon
        v-else-if="tab === 'Insert'"
        :editor="editor"
        @toggle-header="emit('toggle-header')"
        @toggle-footer="emit('toggle-footer')"
        @page-numbers="emit('page-numbers', $event)"
        @remove-page-numbers="emit('remove-page-numbers')"
        @comment="emit('comment')"
        @cross-ref="emit('cross-ref')"
        @insert-header="emit('insert-header', $event)"
        @insert-footer="emit('insert-footer', $event)"
        @remove-header="emit('remove-header')"
        @remove-footer="emit('remove-footer')"
      />
      <DesignRibbon
        v-else-if="tab === 'Design'"
        :editor="editor"
        :theme="theme"
        :page-color="pageColor"
        :watermark="watermark"
        @update:theme="emit('update:theme', $event)"
        @update:page-color="emit('update:pageColor', $event)"
        @update:watermark="emit('update:watermark', $event)"
        @page-border="emit('page-border', $event)"
        @spacing="emit('spacing', $event)"
      />
      <LayoutRibbon
        v-else-if="tab === 'Layout'"
        :editor="editor"
        :tick="tick"
        :page-size="pageSize"
        :orientation="orientation"
        :margins="margins"
        :columns="columns"
        :line-numbers="lineNumbers"
        :hyphenation="hyphenation"
        @update:page-size="emit('update:pageSize', $event)"
        @update:orientation="emit('update:orientation', $event)"
        @update:margins="emit('update:margins', $event)"
        @update:columns="emit('update:columns', $event)"
        @update:line-numbers="emit('update:lineNumbers', $event)"
        @update:hyphenation="emit('update:hyphenation', $event)"
        @section-break="emit('section-break', $event)"
      />
      <ReferencesRibbon
        v-else-if="tab === 'References'"
        :editor="editor"
        :headings="headings"
        :tick="tick"
        :page-count="pageCount"
        @find="emit('find')"
      />
      <DeveloperRibbon
        v-else-if="tab === 'Developer'"
        :editor="editor"
      />
      <MailingsRibbon
        v-else-if="tab === 'Mailings'"
        :editor="editor"
        :merge-preview="mergePreview"
        @update:merge-preview="emit('update:mergePreview', $event)"
        @finish-merge="emit('finish-merge')"
      />
      <ReviewRibbon
        v-else-if="tab === 'Review'"
        :editor="editor"
        :word-count="wordCount"
        :char-count="charCount"
        @find="emit('find')"
        @comment="emit('comment')"
      />
      <ViewRibbon
        v-else-if="tab === 'View'"
        :view-mode="viewMode"
        :show-ruler="showRuler"
        :show-nav="showNav"
        :zoom="zoom"
        :show-grid="showGrid"
        :page-movement="pageMovement"
        @update:view-mode="emit('update:viewMode', $event)"
        @update:show-ruler="emit('update:showRuler', $event)"
        @update:show-nav="emit('update:showNav', $event)"
        @update:zoom="emit('update:zoom', $event)"
        @update:show-grid="emit('update:showGrid', $event)"
        @update:page-movement="emit('update:pageMovement', $event)"
        @focus="emit('focus')"
        @new-window="emit('new-window')"
      />
      <TableRibbon v-else-if="tab === 'Table'" :editor="editor" />
      <PictureRibbon v-else-if="tab === 'Picture'" :editor="editor" :tick="tick" />
      <HelpRibbon
        v-else-if="tab === 'Help'"
        @find="emit('find')"
        @file="emit('file')"
      />
    </div>
  </section>
</template>

<style scoped>
.ribbon {
  position: relative;
  z-index: 40;
  width: 100%;
  background: #f3f2f1;
  border-bottom: 1px solid #c8c6c4;
}

.body {
  display: flex;
  width: 100%;
  height: 110px;
  padding: 0 4px;
  background: #fff;
  overflow-x: auto;
  overflow-y: hidden;
}

.body > * {
  display: flex;
  width: 100%;
  min-width: max-content;
  height: 100%;
}

.body.fit-1 :deep(.ribbon-btn:not(.large) .label),
.body.fit-2 :deep(.ribbon-btn:not(.large) .label),
.body.fit-3 :deep(.ribbon-btn:not(.large) .label) {
  display: none;
}

.body.fit-2 :deep(.ribbon-btn.large),
.body.fit-3 :deep(.ribbon-btn.large) {
  min-width: 40px;
  padding: 6px 3px 4px;
  gap: 4px;
}

.body.fit-2 :deep(.ribbon-btn.large .label) {
  max-width: 54px;
  font-size: 11px;
}

.body.fit-2 :deep(.ribbon-btn.large svg),
.body.fit-3 :deep(.ribbon-btn.large svg) {
  width: 24px;
  height: 24px;
}

.body.fit-3 :deep(.ribbon-btn.large .label) {
  display: none;
}

.body.peek {
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  border-bottom: 1px solid #c8c6c4;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
}

/* Home shrinks its Styles gallery instead of overflowing (Word behavior) */
.body > .home {
  min-width: 0;
}

.body {
  scrollbar-width: thin;
}
</style>
