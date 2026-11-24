<script setup>
import {
  authoritiesHtml,
  bibliographyHtml,
  CITE_STYLES,
  collectCaptions,
  collectFootnotes,
  convertNotes,
  emptySource,
  figuresHtml,
  formatInText,
  hasRefBlock,
  indexHtml,
  manualTocHtml,
  pageForPos,
  refreshCitationLabels,
  replaceRefBlock,
  tocHtml
} from '~/utils/citations'

const props = defineProps({
  editor: { type: Object, default: null },
  headings: { type: Array, default: () => [] },
  tick: { type: Number, default: 0 },
  pageCount: { type: Number, default: 1 }
})

const emit = defineEmits(['find'])

const { sources, style, showNotes, indexEntries, authorities, upsertSource, removeSource, markIndex, markAuthority, insertNote } =
  useReferences()

const sourceOpen = ref(false)
const citeOnSave = ref(false)
const startNewSource = ref(false)
const captionOpen = ref(false)
const crossOpen = ref(false)
const indexOpen = ref(false)
const selectedText = ref('')

const footnotes = computed(() => {
  props.tick
  return collectFootnotes(props.editor, 'footnote')
})
const endnotes = computed(() => {
  props.tick
  return collectFootnotes(props.editor, 'endnote')
})
const captions = computed(() => {
  props.tick
  return collectCaptions(props.editor)
})
const styleOptions = CITE_STYLES.map((item) => ({ value: item.id, label: item.label }))
const hasNotes = computed(() => footnotes.value.length > 0 || endnotes.value.length > 0)
const hasFigures = computed(() => {
  props.tick
  return hasRefBlock(props.editor, 'tof')
})
const hasIndex = computed(() => {
  props.tick
  return hasRefBlock(props.editor, 'index')
})
const hasAuthorities = computed(() => {
  props.tick
  return hasRefBlock(props.editor, 'toa')
})

function tocHeadings() {
  return props.headings.map((item) => ({
    ...item,
    page: pageForPos(props.editor, item.pos, props.pageCount)
  }))
}

function insertToc(title = 'Table of Contents') {
  replaceRefBlock(props.editor, 'toc', tocHtml(tocHeadings(), props.pageCount, title))
}

function addText(level) {
  if (!props.editor) return
  if (level === 0) {
    props.editor.chain().focus().setParagraph().run()
    return
  }
  props.editor.chain().focus().toggleHeading({ level }).run()
}

function addNote(kind) {
  insertNote(props.editor, kind)
}

function goNote(kind, backwards = false) {
  const list = kind === 'endnote' ? endnotes.value : footnotes.value
  if (!list.length || !props.editor) return
  const caret = props.editor.state.selection.from
  const next = backwards
    ? [...list].reverse().find((item) => item.pos < caret) || list[list.length - 1]
    : list.find((item) => item.pos > caret) || list[0]
  props.editor.chain().focus().setTextSelection(next.pos).scrollIntoView().run()
}

function citeSource(source) {
  if (!props.editor || !source) return
  const index = sources.value.findIndex((item) => item.id === source.id)
  props.editor.commands.insertCitation({
    sourceId: source.id,
    label: formatInText(source, style.value, Math.max(index, 0))
  })
  sourceOpen.value = false
  if (hasRefBlock(props.editor, 'bib')) refreshBibliography()
}

function addPlaceholder() {
  const source = emptySource()
  source.author = 'Placeholder'
  source.title = 'Placeholder'
  source.placeholder = true
  upsertSource(source)
  citeSource(source)
}

function openSources(create = false, cite = false) {
  startNewSource.value = create
  citeOnSave.value = cite
  sourceOpen.value = true
}

function saveSource(source) {
  upsertSource(source)
  refreshCitationLabels(props.editor, sources.value, style.value)
  if (citeOnSave.value) citeSource(source)
  else refreshBibliography()
}

function insertBibliography(title = 'Bibliography') {
  replaceRefBlock(props.editor, 'bib', bibliographyHtml(sources.value, style.value, title))
}

function refreshBibliography() {
  if (!hasRefBlock(props.editor, 'bib')) return
  insertBibliography('Bibliography')
}

function setStyle(id) {
  style.value = id
  refreshCitationLabels(props.editor, sources.value, style.value)
  if (hasRefBlock(props.editor, 'bib')) insertBibliography('Bibliography')
}

function insertCaption(payload) {
  if (!props.editor) return
  const number = captions.value.filter((item) => item.kind === payload.kind).length + 1
  props.editor.commands.insertCaption({
    kind: payload.kind,
    number,
    text: payload.text || 'Caption'
  })
  captionOpen.value = false
}

function insertTableOfFigures() {
  replaceRefBlock(
    props.editor,
    'tof',
    figuresHtml(
      captions.value.map((item) => ({ ...item, page: pageForPos(props.editor, item.pos, props.pageCount) })),
      props.pageCount
    )
  )
}

function insertCrossRef(payload) {
  if (!props.editor || !payload?.text) return
  props.editor.chain().focus().insertContent(`<a href="#jump-${payload.pos}" class="cross-ref">${payload.text}</a>`).run()
}

function selectedDocText() {
  if (!props.editor) return ''
  const { from, to, empty } = props.editor.state.selection
  return empty ? '' : props.editor.state.doc.textBetween(from, to, ' ').trim()
}

function openIndexMark() {
  selectedText.value = selectedDocText()
  indexOpen.value = true
}

function saveIndex(entry) {
  markIndex(entry)
  indexOpen.value = false
  if (hasRefBlock(props.editor, 'index')) insertIndex()
}

function markAuthorityEntry() {
  const text = selectedDocText() || window.prompt('Long citation', '') || ''
  markAuthority(text)
  if (hasRefBlock(props.editor, 'toa')) insertAuthorities()
}

function insertIndex() {
  replaceRefBlock(props.editor, 'index', indexHtml(indexEntries.value))
}

function insertAuthorities() {
  replaceRefBlock(props.editor, 'toa', authoritiesHtml(authorities.value))
}
</script>

<template>
  <div class="refs">
    <RibbonGroup label="Table of Contents" :launcher="false">
      <RibbonMenu icon="toc" :label="'Table of\nContents'" title="Table of Contents" large caret>
        <RibbonMenuItem text="Automatic Table 1" @click="insertToc('Table of Contents')" />
        <RibbonMenuItem text="Automatic Table 2" @click="insertToc('Contents')" />
        <RibbonMenuItem text="Manual Table" @click="replaceRefBlock(editor, 'toc', manualTocHtml())" />
        <RibbonMenuItem text="Remove Table of Contents" @click="replaceRefBlock(editor, 'toc', '')" />
      </RibbonMenu>
      <div class="stack">
        <RibbonMenu icon="addText" label="Add Text" caret>
          <RibbonMenuItem text="Do Not Show in Table of Contents" @click="addText(0)" />
          <RibbonMenuItem text="Level 1" @click="addText(1)" />
          <RibbonMenuItem text="Level 2" @click="addText(2)" />
          <RibbonMenuItem text="Level 3" @click="addText(3)" />
        </RibbonMenu>
        <RibbonButton icon="updateTable" label="Update Table" title="Update Table of Contents" @click="insertToc()" />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Footnotes">
      <RibbonButton :label="'Insert\nFootnote'" large title="Insert Footnote (Ctrl+Alt+F)" @click="addNote('footnote')">
        <span class="ab-icon">ab<sup>1</sup></span>
      </RibbonButton>
      <div class="stack">
        <RibbonButton icon="endnote" label="Insert Endnote" title="Insert Endnote (Ctrl+Alt+D)" @click="addNote('endnote')" />
        <RibbonMenu icon="footnoteNext" label="Next Footnote" caret>
          <RibbonMenuItem text="Next Footnote" @click="goNote('footnote')" />
          <RibbonMenuItem text="Previous Footnote" @click="goNote('footnote', true)" />
          <RibbonMenuItem text="Next Endnote" @click="goNote('endnote')" />
          <RibbonMenuItem text="Previous Endnote" @click="goNote('endnote', true)" />
          <RibbonMenuItem text="Convert to Endnotes" @click="convertNotes(editor, 'footnote', 'endnote')" />
          <RibbonMenuItem text="Convert to Footnotes" @click="convertNotes(editor, 'endnote', 'footnote')" />
        </RibbonMenu>
        <RibbonButton
          icon="notes"
          label="Show Notes"
          :active="showNotes"
          :disabled="!hasNotes && !showNotes"
          @click="showNotes = !showNotes"
        />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Research" :launcher="false">
      <RibbonButton icon="research" label="Search" large @click="emit('find')" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Citations & Bibliography" :launcher="false">
      <RibbonMenu icon="insertCitation" :label="'Insert\nCitation'" title="Insert Citation" large caret>
        <RibbonMenuItem v-for="item in sources" :key="item.id" :text="`${item.author || 'Source'} (${item.year || 'n.d.'})`" @click="citeSource(item)" />
        <RibbonMenuItem text="Add New Source..." @click="openSources(true, true)" />
        <RibbonMenuItem text="Add New Placeholder" @click="addPlaceholder" />
        <RibbonMenuItem text="Search Libraries..." @click="openSources(false, true)" />
      </RibbonMenu>
      <div class="stack">
        <RibbonButton icon="manageSources" label="Manage Sources" @click="openSources(false, false)" />
        <div class="style-row" title="Citation Style">
          <FluentIcon name="citeStyle" :size="16" />
          <span class="style-label">Style:</span>
          <RibbonSelect :model-value="style" :options="styleOptions" :width="70" title="Style" @update:model-value="setStyle" />
        </div>
        <RibbonMenu icon="citation" label="Bibliography" caret>
          <RibbonMenuItem text="Bibliography" @click="insertBibliography('Bibliography')" />
          <RibbonMenuItem text="References" @click="insertBibliography('References')" />
          <RibbonMenuItem text="Works Cited" @click="insertBibliography('Works Cited')" />
        </RibbonMenu>
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Captions" :launcher="false">
      <RibbonButton icon="caption" :label="'Insert\nCaption'" title="Insert Caption" large @click="captionOpen = true" />
      <div class="stack">
        <RibbonButton icon="tableOfFigures" label="Insert Table of Figures" @click="insertTableOfFigures" />
        <RibbonButton icon="updateTable" label="Update Table" :disabled="!hasFigures" @click="insertTableOfFigures" />
        <RibbonButton icon="crossRefDoc" label="Cross-reference" @click="crossOpen = true" />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Index" :launcher="false">
      <RibbonButton icon="markEntry" :label="'Mark\nEntry'" large title="Mark selected text for the index" @click="openIndexMark" />
      <div class="stack">
        <RibbonButton icon="insertIndex" label="Insert Index" @click="insertIndex" />
        <RibbonButton icon="updateTable" label="Update Index" :disabled="!hasIndex" @click="insertIndex" />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Table of Authorities" :launcher="false">
      <RibbonButton icon="markEntry" :label="'Mark\nCitation'" large title="Mark Citation" @click="markAuthorityEntry" />
      <div class="stack">
        <RibbonButton icon="authorities" label="Insert Table of Authorities" @click="insertAuthorities" />
        <RibbonButton icon="updateTable" label="Update Table" :disabled="!hasAuthorities" @click="insertAuthorities" />
      </div>
    </RibbonGroup>
  </div>

  <SourceManagerDialog
    :open="sourceOpen"
    :sources="sources"
    :start-new="startNewSource"
    @close="sourceOpen = false"
    @save="saveSource"
    @remove="removeSource"
    @cite="citeSource"
  />
  <CaptionDialog :open="captionOpen" :captions="captions" @close="captionOpen = false" @insert="insertCaption" />
  <CrossRefDialog
    :open="crossOpen"
    :headings="tocHeadings()"
    :captions="captions"
    :footnotes="footnotes"
    @close="crossOpen = false"
    @insert="insertCrossRef"
  />
  <MarkEntryDialog :open="indexOpen" :selected="selectedText" @close="indexOpen = false" @mark="saveIndex" />
</template>

<style scoped>
.refs {
  display: flex;
  align-items: stretch;
  height: 100%;
  overflow-x: auto;
}

.refs :deep(.group) {
  padding: 4px 6px 0;
}

.refs :deep(.body) {
  gap: 4px;
}

/* Large buttons: icon over a two-line label, like Word's References tab */
.refs :deep(.ribbon-btn.large) {
  min-width: 44px;
  height: 78px;
  padding: 4px 4px 2px;
  gap: 4px;
}

.refs :deep(.ribbon-btn.large .label) {
  max-width: none;
  white-space: pre-line;
  line-height: 1.3;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-top: 2px;
}

.stack :deep(.ribbon-btn) {
  justify-content: flex-start;
  height: 24px;
  padding: 0 4px;
  gap: 4px;
}

.stack :deep(.ribbon-btn svg) {
  width: 16px;
  height: 16px;
}

.stack :deep(.ribbon-btn .caret) {
  width: 10px;
  height: 10px;
}

.ab-icon {
  display: block;
  height: 32px;
  font: 26px/32px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #444;
}

.ab-icon sup {
  font-size: 12px;
  color: #c43e1c;
  vertical-align: 14px;
}

.style-row {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 4px;
  color: #242424;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}
</style>
