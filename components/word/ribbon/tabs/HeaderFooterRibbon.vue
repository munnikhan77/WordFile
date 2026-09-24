<script setup>
import {
  FOOTER_GALLERY,
  HEADER_GALLERY,
  createSectionHF,
  isLinkedToPrevious
} from '~/utils/headerFooter'
import {
  WORD_FOOTER_FROM_BOTTOM_IN,
  WORD_HEADER_FROM_TOP_IN
} from '~/constants/wordBehavior'

const props = defineProps({
  kind: { type: String, default: 'header' },
  section: { type: Object, default: () => createSectionHF() },
  slot: { type: String, default: 'primary' },
  pageCount: { type: Number, default: 1 },
  title: { type: String, default: 'Document1' },
  hfEditor: { type: Object, default: null },
  tick: { type: Number, default: 0 }
})

const emit = defineEmits([
  'close',
  'go-header',
  'go-footer',
  'update:section',
  'insert-header',
  'insert-footer',
  'remove-header',
  'remove-footer',
  'page-numbers',
  'remove-page-numbers',
  'insert-field',
  'prev-section',
  'next-section'
])

function patch(partial) {
  emit('update:section', { ...props.section, ...partial })
}

function editor() {
  const ed = props.hfEditor
  if (!ed || ed.isDestroyed) return null
  return ed
}

function insertField(type) {
  const ed = editor()
  if (ed?.commands?.insertDocField) {
    ed.chain().focus().insertDocField(type).run()
    return
  }
  emit('insert-field', type)
}

function currentAlign() {
  props.tick
  const ed = editor()
  if (!ed) return 'left'
  if (ed.isActive({ textAlign: 'center' })) return 'center'
  if (ed.isActive({ textAlign: 'right' })) return 'right'
  if (ed.isActive({ textAlign: 'justify' })) return 'justify'
  return ed.getAttributes('paragraph')?.textAlign || 'left'
}

/** mousedown.prevent keeps the header selection when clicking ribbon buttons. */
function setAlign(align) {
  const ed = editor()
  if (!ed) return
  ed.chain().focus().setTextAlign(align).run()
}

function setHeaderFromTop(raw) {
  const n = Number(String(raw).replace(/"/g, ''))
  if (!Number.isFinite(n)) return
  patch({ headerFromTop: Math.max(0, Math.min(2, n)) })
}

function setFooterFromBottom(raw) {
  const n = Number(String(raw).replace(/"/g, ''))
  if (!Number.isFinite(n)) return
  patch({ footerFromBottom: Math.max(0, Math.min(2, n)) })
}

function bump(which, dir) {
  const step = 0.1
  if (which === 'top') {
    const cur = Number(props.section.headerFromTop ?? WORD_HEADER_FROM_TOP_IN)
    patch({ headerFromTop: Math.max(0, Math.min(2, Number((cur + dir * step).toFixed(2)))) })
  } else {
    const cur = Number(props.section.footerFromBottom ?? WORD_FOOTER_FROM_BOTTOM_IN)
    patch({ footerFromBottom: Math.max(0, Math.min(2, Number((cur + dir * step).toFixed(2)))) })
  }
}

const headerFromTopLabel = computed(
  () => `${Number(props.section.headerFromTop ?? WORD_HEADER_FROM_TOP_IN).toFixed(2)}"`
)
const footerFromBottomLabel = computed(
  () => `${Number(props.section.footerFromBottom ?? WORD_FOOTER_FROM_BOTTOM_IN).toFixed(2)}"`
)

/** Active for the current HeaderFooter object only (Word Navigation group). */
const linkToPreviousActive = computed(() =>
  isLinkedToPrevious(props.section, props.kind === 'footer' ? 'footer' : 'header', props.slot || 'primary')
)

function toggleLinkToPrevious() {
  const kind = props.kind === 'footer' ? 'footer' : 'header'
  const slot = props.slot || 'primary'
  const next = !linkToPreviousActive.value
  const linkMap = {
    header: { ...(props.section.linkMap?.header || { primary: true, first: true, even: true }) },
    footer: { ...(props.section.linkMap?.footer || { primary: true, first: true, even: true }) }
  }
  linkMap[kind] = { ...linkMap[kind], [slot]: next }
  patch({
    linkMap,
    linkToPrevious:
      linkMap.header.primary &&
      linkMap.header.first &&
      linkMap.header.even &&
      linkMap.footer.primary &&
      linkMap.footer.first &&
      linkMap.footer.even
  })
}
</script>

<template>
  <div class="hf-ribbon">
    <RibbonGroup label="Header & Footer">
      <RibbonMenu icon="header" label="Header" large>
        <p class="menu-label">Built-In</p>
        <RibbonMenuItem
          v-for="item in HEADER_GALLERY"
          :key="item.id"
          :text="item.label"
          @click="emit('insert-header', item.html)"
        />
        <RibbonMenuItem text="Edit Header" @click="emit('go-header')" />
        <RibbonMenuItem text="Remove Header" @click="emit('remove-header')" />
      </RibbonMenu>
      <RibbonMenu icon="footer" label="Footer" large>
        <p class="menu-label">Built-In</p>
        <RibbonMenuItem
          v-for="item in FOOTER_GALLERY"
          :key="item.id"
          :text="item.label"
          @click="emit('insert-footer', item.html)"
        />
        <RibbonMenuItem text="Edit Footer" @click="emit('go-footer')" />
        <RibbonMenuItem text="Remove Footer" @click="emit('remove-footer')" />
      </RibbonMenu>
      <RibbonMenu icon="pageNumber" label="Page Number" large>
        <template #default="{ close }">
          <PageNumberMenu
            @pick="(opts) => { emit('page-numbers', opts); close() }"
            @remove="() => { emit('remove-page-numbers'); close() }"
          />
        </template>
      </RibbonMenu>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Insert">
      <div class="stack">
        <RibbonMenu icon="date" label="Date & Time">
          <RibbonMenuItem text="Date" @click="insertField('date')" />
          <RibbonMenuItem text="Time" @click="insertField('time')" />
        </RibbonMenu>
        <RibbonMenu icon="quickParts" label="Document Info">
          <RibbonMenuItem text="Document Title" @click="insertField('title')" />
          <RibbonMenuItem text="Author" @click="insertField('author')" />
          <RibbonMenuItem text="File Name" @click="insertField('filename')" />
          <RibbonMenuItem text="File Path" @click="insertField('filepath')" />
        </RibbonMenu>
        <RibbonMenu icon="quickParts" label="Quick Parts">
          <RibbonMenuItem text="Page" @click="insertField('page')" />
          <RibbonMenuItem text="Number of Pages" @click="insertField('numpages')" />
          <RibbonMenuItem text="Section" @click="insertField('section')" />
        </RibbonMenu>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Navigation">
      <div class="stack">
        <RibbonButton icon="header" label="Go to Header" :active="kind === 'header'" @click="emit('go-header')" />
        <RibbonButton icon="footer" label="Go to Footer" :active="kind === 'footer'" @click="emit('go-footer')" />
      </div>
      <div class="stack">
        <RibbonButton icon="back" label="Previous Section" @click="emit('prev-section')" />
        <RibbonButton icon="last" label="Next Section" @click="emit('next-section')" />
        <RibbonButton
          icon="link"
          label="Link to Previous"
          title="Link this header or footer to the previous section (same type)"
          :active="linkToPreviousActive"
          @click="toggleLinkToPrevious"
        />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Options">
      <div class="checks">
        <label class="check">
          <input
            type="checkbox"
            :checked="section.differentFirstPage"
            @change="patch({ differentFirstPage: $event.target.checked })"
          />
          Different First Page
        </label>
        <label class="check">
          <input
            type="checkbox"
            :checked="section.differentOddEven"
            @change="patch({ differentOddEven: $event.target.checked })"
          />
          Different Odd &amp; Even Pages
        </label>
        <label class="check">
          <input
            type="checkbox"
            :checked="section.showDocumentText"
            @change="patch({ showDocumentText: $event.target.checked })"
          />
          Show Document Text
        </label>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Position">
      <div class="pos">
        <label class="spin">
          <span>Header from Top:</span>
          <input
            :value="headerFromTopLabel"
            @change="setHeaderFromTop($event.target.value)"
          />
          <span class="spinners">
            <button type="button" @click="bump('top', 1)">▴</button>
            <button type="button" @click="bump('top', -1)">▾</button>
          </span>
        </label>
        <label class="spin">
          <span>Footer from Bottom:</span>
          <input
            :value="footerFromBottomLabel"
            @change="setFooterFromBottom($event.target.value)"
          />
          <span class="spinners">
            <button type="button" @click="bump('bottom', 1)">▴</button>
            <button type="button" @click="bump('bottom', -1)">▾</button>
          </span>
        </label>
        <div class="align-row" title="Align selected header/footer text">
          <RibbonButton
            icon="alignLeft"
            title="Align Left"
            :active="currentAlign() === 'left'"
            @mousedown.prevent
            @click="setAlign('left')"
          />
          <RibbonButton
            icon="alignCenter"
            title="Align Center"
            :active="currentAlign() === 'center'"
            @mousedown.prevent
            @click="setAlign('center')"
          />
          <RibbonButton
            icon="alignRight"
            title="Align Right"
            :active="currentAlign() === 'right'"
            @mousedown.prevent
            @click="setAlign('right')"
          />
        </div>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Close">
      <RibbonButton icon="close" label="Close Header and Footer" large @click="emit('close')" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.hf-ribbon {
  display: flex;
  align-items: stretch;
  height: 100%;
  min-width: max-content;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.menu-label {
  margin: 4px 12px 2px;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
}

.checks {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 4px 0;
  min-width: 180px;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
  cursor: pointer;
}

.pos {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 2px 0;
  min-width: 200px;
}

.spin {
  display: grid;
  grid-template-columns: 118px 1fr 16px;
  align-items: stretch;
  gap: 0 4px;
  height: 22px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.spin > span:first-child {
  display: flex;
  align-items: center;
}

.spin input {
  height: 22px;
  border: 1px solid #8a8886;
  border-right: 0;
  padding: 0 6px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.spinners {
  display: flex;
  flex-direction: column;
  border: 1px solid #8a8886;
}

.spinners button {
  flex: 1;
  padding: 0;
  border: 0;
  background: #fff;
  font-size: 8px;
  cursor: pointer;
}

.spinners button:hover {
  background: #deecf9;
}

.align-row {
  display: flex;
  gap: 2px;
  margin-top: 6px;
  padding-top: 2px;
}
</style>
