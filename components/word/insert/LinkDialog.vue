<script setup>
import { listBookmarks } from '~/utils/tiptap'

/** Word "Insert Hyperlink" dialog (Ctrl+K). */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const mode = ref('web')
const text = ref('')
const address = ref('')
const screenTip = ref('')
const email = ref('')
const subject = ref('')
const place = ref('')
const editing = ref(false)
const textLocked = ref(false)

const places = computed(() => {
  const ed = props.editor
  if (!ed) return { headings: [], bookmarks: [] }
  const headings = []
  ed.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading') headings.push({ text: node.textContent || 'Heading', pos, level: node.attrs.level })
  })
  return { headings, bookmarks: listBookmarks(ed.state.doc) }
})

onMounted(() => {
  const ed = props.editor
  if (!ed) return
  if (ed.isActive('link')) {
    ed.chain().extendMarkRange('link').run()
    const attrs = ed.getAttributes('link')
    editing.value = true
    address.value = attrs.href || ''
    screenTip.value = attrs.title || ''
    if (address.value.startsWith('mailto:')) {
      mode.value = 'email'
      const [addr, query] = address.value.slice(7).split('?')
      email.value = addr
      subject.value = new URLSearchParams(query || '').get('subject') || ''
    } else if (address.value.startsWith('#')) {
      mode.value = 'place'
      place.value = address.value
    }
  }
  const { from, to, empty } = ed.state.selection
  if (!empty) {
    text.value = ed.state.doc.textBetween(from, to, ' ')
    // Word greys out "Text to display" when the selection is not plain text
    let complex = false
    ed.state.doc.nodesBetween(from, to, (node) => {
      if (node.isAtom && !node.isText) complex = true
    })
    textLocked.value = complex
  }
})

const href = computed(() => {
  if (mode.value === 'email') {
    if (!email.value.trim()) return ''
    const q = subject.value.trim() ? `?subject=${encodeURIComponent(subject.value.trim())}` : ''
    return `mailto:${email.value.trim().replace(/^mailto:/i, '')}${q}`
  }
  if (mode.value === 'place') return place.value
  const raw = address.value.trim()
  if (!raw) return ''
  if (/^(https?:|ftp:|mailto:|file:|#|\/)/i.test(raw)) return raw
  if (/^[\w.-]+@[\w.-]+\.\w+$/.test(raw)) return `mailto:${raw}`
  return `http://${raw}`
})

const showTip = ref(false)

function ok() {
  const ed = props.editor
  if (!ed || !href.value) {
    emit('close')
    return
  }
  const display = text.value || (mode.value === 'email' ? email.value : mode.value === 'place' ? placeLabel(place.value) : address.value)
  const attrs = { href: href.value, title: screenTip.value || null, target: /^https?:/i.test(href.value) ? '_blank' : null }
  const { from, to, empty } = ed.state.selection
  const chain = ed.chain().focus()
  if (empty || (!textLocked.value && display !== ed.state.doc.textBetween(from, to, ' '))) {
    chain.insertContentAt({ from, to }, { type: 'text', text: display, marks: [{ type: 'link', attrs }] }).run()
  } else {
    chain.setLink(attrs).run()
  }
  emit('close')
}

function removeLink() {
  props.editor?.chain().focus().extendMarkRange('link').unsetLink().run()
  emit('close')
}

function placeLabel(value) {
  const bm = places.value.bookmarks.find((b) => `#${b.name}` === value)
  if (bm) return bm.name
  const h = places.value.headings.find((item) => `#jump-${item.pos}` === value)
  return h?.text || value
}

function pickPlace(value) {
  place.value = value
  if (!text.value) text.value = placeLabel(value)
}
</script>

<template>
  <WordDialog :title="editing ? 'Edit Hyperlink' : 'Insert Hyperlink'" :width="620" :ok-disabled="!href" @ok="ok" @cancel="emit('close')">
    <div class="row">
      <label class="lbl">Text to display:</label>
      <input v-model="text" type="text" class="grow" :disabled="textLocked" :placeholder="textLocked ? '<<Selection in Document>>' : ''" />
      <button type="button" class="wd-btn" :class="{ primary: showTip }" @click="showTip = !showTip">ScreenTip...</button>
    </div>
    <div v-if="showTip" class="row">
      <label class="lbl">ScreenTip text:</label>
      <input v-model="screenTip" type="text" class="grow" />
    </div>
    <div class="main">
      <nav class="linkto">
        <p>Link to:</p>
        <button type="button" :class="{ on: mode === 'web' }" @click="mode = 'web'">
          <FluentIcon name="webLayout" :size="24" />Existing File or Web Page
        </button>
        <button type="button" :class="{ on: mode === 'place' }" @click="mode = 'place'">
          <FluentIcon name="bookmark" :size="24" />Place in This Document
        </button>
        <button type="button" :class="{ on: mode === 'email' }" @click="mode = 'email'">
          <FluentIcon name="envelope" :size="24" />E-mail Address
        </button>
      </nav>

      <div class="pane">
        <template v-if="mode === 'web'">
          <label class="lbl">Address:</label>
          <input v-model="address" type="text" class="full" placeholder="https://" autofocus />
          <p class="hint">Type a web address, e.g. https://www.microsoft.com. Ctrl+Click a link in the document to follow it.</p>
        </template>

        <template v-else-if="mode === 'place'">
          <label class="lbl">Select a place in this document:</label>
          <div class="wd-list places">
            <button type="button" :class="{ on: place === '#jump-0' }" @click="pickPlace('#jump-0')">Top of the Document</button>
            <p class="grp">Headings</p>
            <p v-if="!places.headings.length" class="empty">(none)</p>
            <button
              v-for="h in places.headings"
              :key="h.pos"
              type="button"
              :class="{ on: place === `#jump-${h.pos}` }"
              :style="{ paddingLeft: `${h.level * 12}px` }"
              @click="pickPlace(`#jump-${h.pos}`)"
            >
              {{ h.text }}
            </button>
            <p class="grp">Bookmarks</p>
            <p v-if="!places.bookmarks.length" class="empty">(none)</p>
            <button
              v-for="b in places.bookmarks"
              :key="b.name"
              type="button"
              :class="{ on: place === `#${b.name}` }"
              style="padding-left: 12px"
              @click="pickPlace(`#${b.name}`)"
            >
              {{ b.name }}
            </button>
          </div>
        </template>

        <template v-else>
          <label class="lbl">E-mail address:</label>
          <input v-model="email" type="text" class="full" placeholder="name@example.com" />
          <label class="lbl">Subject:</label>
          <input v-model="subject" type="text" class="full" />
        </template>
      </div>
    </div>
    <template #footer-left>
      <button v-if="editing" type="button" class="wd-btn" @click="removeLink">Remove Link</button>
    </template>
  </WordDialog>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.grow {
  flex: 1;
}

.main {
  display: flex;
  gap: 10px;
  min-height: 250px;
}

.linkto {
  display: flex;
  flex-direction: column;
  width: 110px;
  border: 1px solid #7a7a7a;
  background: #fafafa;
}

.linkto p {
  margin: 4px 6px;
}

.linkto button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border: 1px solid transparent;
  background: transparent;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  text-align: center;
  cursor: pointer;
}

.linkto button:hover {
  background: #e5f1fb;
}

.linkto button.on {
  background: #cce8ff;
  border-color: #99d1ff;
}

.pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.full {
  width: 100%;
}

.places {
  flex: 1;
  min-height: 200px;
  max-height: 260px;
}

.grp {
  margin: 6px 4px 2px;
  font-weight: 600;
}

.empty {
  margin: 0 16px;
  color: #8a8886;
}

.hint {
  margin: 4px 0 0;
  color: #616161;
}

.lbl {
  white-space: nowrap;
}
</style>
