<script setup>
import { findSpellIssues } from '~/utils/spellCheck'

const props = defineProps({
  editor: { type: Object, default: null },
  wordCount: { type: Number, default: 0 },
  charCount: { type: Number, default: 0 }
})

const emit = defineEmits(['find', 'comment'])

const { speaking, speakFromEditor, stop: stopRead } = useReadAloud()
const { listening, start: startDictate, stop: stopDictate } = useDictation()
const tracking = ref(false)
const restricted = ref(false)
const spellOpen = ref(false)
const spellIssues = ref([])
const spellIndex = ref(0)

function showCount() {
  window.alert(`Words: ${props.wordCount}\nCharacters: ${props.charCount}`)
}

function openSpelling() {
  if (!props.editor) return
  spellIssues.value = findSpellIssues(props.editor.state.doc)
  spellIndex.value = 0
  spellOpen.value = true
  props.editor.commands.focus()
  jumpSpell()
}

function jumpSpell() {
  const issue = spellIssues.value[spellIndex.value]
  if (!issue || !props.editor) return
  props.editor.chain().focus().setTextSelection({ from: issue.from, to: issue.to }).run()
}

function changeSpell() {
  const issue = spellIssues.value[spellIndex.value]
  if (!issue || !props.editor) return
  props.editor.chain().focus().insertContentAt({ from: issue.from, to: issue.to }, issue.suggestion).run()
  spellIssues.value = findSpellIssues(props.editor.state.doc)
  if (spellIndex.value >= spellIssues.value.length) spellIndex.value = Math.max(0, spellIssues.value.length - 1)
  jumpSpell()
}

function ignoreSpell() {
  spellIndex.value += 1
  if (spellIndex.value >= spellIssues.value.length) {
    spellOpen.value = false
    return
  }
  jumpSpell()
}

function toggleTrack() {
  if (!props.editor) return
  props.editor.chain().focus().toggleTrackChanges().run()
  tracking.value = Boolean(props.editor.storage?.trackChanges?.enabled)
}

function accept() {
  props.editor?.chain().focus().acceptTrackedChange().run()
}

function reject() {
  props.editor?.chain().focus().rejectTrackedChange().run()
}

function toggleDictate() {
  if (listening.value) stopDictate()
  else startDictate(props.editor)
}

function toggleRestrict() {
  if (!props.editor) return
  restricted.value = !restricted.value
  props.editor.setEditable(!restricted.value)
}

function compareDocs() {
  const other = window.prompt('Paste the other document plain text to compare:')
  if (other == null) return
  const current = props.editor?.getText?.() || ''
  const a = current.split(/\s+/).filter(Boolean)
  const b = other.split(/\s+/).filter(Boolean)
  const setB = new Set(b)
  const setA = new Set(a)
  const onlyA = a.filter((w) => !setB.has(w)).slice(0, 40)
  const onlyB = b.filter((w) => !setA.has(w)).slice(0, 40)
  window.alert(
    `Compare (word-level sample)\n\nOnly in this doc (${onlyA.length} shown):\n${onlyA.join(' ') || '(none)'}\n\nOnly in other (${onlyB.length} shown):\n${onlyB.join(' ') || '(none)'}`
  )
}

async function translateSelection() {
  if (!props.editor) return
  const { from, to, empty } = props.editor.state.selection
  const text = empty
    ? props.editor.state.doc.textContent.slice(0, 500)
    : props.editor.state.doc.textBetween(from, to, ' ')
  if (!text.trim()) {
    window.alert('Select text to translate.')
    return
  }
  const target = window.prompt('Translate to language code (e.g. ne, hi, es, fr)', 'ne')
  if (!target) return
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=en|${encodeURIComponent(target)}`
    const res = await fetch(url)
    const data = await res.json()
    const out = data?.responseData?.translatedText
    if (!out) throw new Error('empty')
    if (empty) {
      window.alert(out)
      return
    }
    props.editor.chain().focus().insertContentAt({ from, to }, out).run()
  } catch {
    window.alert('Translation failed. Check network or try again.')
  }
}
</script>

<template>
  <div class="review">
    <RibbonGroup label="Proofing">
      <RibbonButton icon="spell" label="Spelling" large title="Spelling & Grammar" @click="openSpelling" />
      <RibbonButton icon="wordCount" label="Word Count" large title="Word Count" @click="showCount" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Speech">
      <RibbonButton
        icon="immersive"
        label="Read Aloud"
        large
        :active="speaking"
        title="Read Aloud"
        @click="speaking ? stopRead() : speakFromEditor(props.editor)"
      />
      <RibbonButton
        icon="microphone"
        label="Dictate"
        large
        :active="listening"
        title="Dictate"
        @click="toggleDictate"
      />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Tracking">
      <RibbonButton icon="pen" label="Track Changes" large :active="tracking" @click="toggleTrack" />
      <div class="stack">
        <RibbonButton icon="finish" label="Accept" @click="accept" />
        <RibbonButton icon="close" label="Reject" @click="reject" />
      </div>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Protect">
      <RibbonButton icon="options" label="Restrict Editing" large :active="restricted" @click="toggleRestrict" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Language">
      <RibbonButton icon="wikipedia" label="Translate" large title="Translate" @click="translateSelection" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Compare">
      <RibbonButton icon="side" label="Compare" large title="Compare Documents" @click="compareDocs" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Comments">
      <RibbonButton icon="comment" label="New Comment" large title="New Comment" @click="emit('comment')" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Editing">
      <RibbonButton icon="find" label="Find" large title="Find (Ctrl+F)" @click="emit('find')" />
    </RibbonGroup>

    <div v-if="spellOpen" class="spell-pane">
      <header>
        Spelling
        <button type="button" class="x" @click="spellOpen = false">×</button>
      </header>
      <p v-if="!spellIssues.length" class="ok">No common typos found. Red underlines still use the browser dictionary — right-click a word for suggestions.</p>
      <template v-else>
        <p class="issue">
          <strong>{{ spellIssues[spellIndex]?.word }}</strong>
          → {{ spellIssues[spellIndex]?.suggestion }}
          <span class="meta">({{ spellIndex + 1 }} / {{ spellIssues.length }})</span>
        </p>
        <div class="spell-actions">
          <button type="button" class="primary" @click="changeSpell">Change</button>
          <button type="button" @click="ignoreSpell">Ignore</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.review {
  position: relative;
  display: flex;
  align-items: stretch;
  height: 100%;
}

.stack {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.spell-pane {
  position: absolute;
  right: 8px;
  top: 100%;
  z-index: 40;
  width: 280px;
  margin-top: 4px;
  padding: 10px 12px;
  border: 1px solid #8a8886;
  background: #fff;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.spell-pane header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-weight: 600;
}

.spell-pane .x {
  border: none;
  background: transparent;
  font-size: 16px;
  cursor: pointer;
}

.spell-pane .ok,
.spell-pane .issue {
  margin: 0 0 10px;
  line-height: 1.4;
}

.spell-pane .meta {
  color: #605e5c;
}

.spell-actions {
  display: flex;
  gap: 8px;
}

.spell-actions button {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #8a8886;
  background: #fff;
  cursor: pointer;
}

.spell-actions .primary {
  background: #185abd;
  border-color: #185abd;
  color: #fff;
}
</style>
