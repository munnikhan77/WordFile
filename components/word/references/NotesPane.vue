<script setup>
function toRoman(value) {
  const numerals = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii']
  return numerals[Math.max(0, Number(value) - 1)] || String(value)
}

const props = defineProps({
  footnotes: { type: Array, default: () => [] },
  endnotes: { type: Array, default: () => [] }
})

const emit = defineEmits(['update-note', 'jump', 'close'])
const tab = ref('footnotes')
const lastField = ref(null)

function save(item, event) {
  emit('update-note', { pos: item.pos, text: event.target.value, kind: item.kind })
}

watch(
  () => [props.footnotes.length, props.endnotes.length],
  () => {
    nextTick(() => lastField.value?.focus?.())
  }
)

function onShow(event) {
  tab.value = event.detail === 'endnote' ? 'endnotes' : 'footnotes'
  nextTick(() => lastField.value?.focus?.())
}

function bindLast(el) {
  if (el) lastField.value = el
}

onMounted(() => window.addEventListener('word-show-notes', onShow))
onBeforeUnmount(() => window.removeEventListener('word-show-notes', onShow))
</script>

<template>
  <aside class="notes">
    <header>
      <button type="button" :class="{ on: tab === 'footnotes' }" @click="tab = 'footnotes'">Footnotes</button>
      <button type="button" :class="{ on: tab === 'endnotes' }" @click="tab = 'endnotes'">Endnotes</button>
      <RibbonButton icon="close" title="Close" @click="emit('close')" />
    </header>
    <div v-if="tab === 'footnotes'" class="list">
      <p v-if="!footnotes.length" class="empty">No footnotes in this document. Click Insert Footnote on the References tab.</p>
      <label v-for="(item, index) in footnotes" :key="item.id" class="note">
        <button type="button" class="num" @click="emit('jump', item.pos)">{{ item.number }}</button>
        <textarea :value="item.text" :ref="index === footnotes.length - 1 ? bindLast : undefined" @input="save(item, $event)" />
      </label>
    </div>
    <div v-else class="list">
      <p v-if="!endnotes.length" class="empty">No endnotes in this document. Click Insert Endnote on the References tab.</p>
      <label v-for="(item, index) in endnotes" :key="item.id" class="note">
        <button type="button" class="num" @click="emit('jump', item.pos)">{{ toRoman(item.number) }}</button>
        <textarea :value="item.text" :ref="index === endnotes.length - 1 ? bindLast : undefined" @input="save(item, $event)" />
      </label>
    </div>
  </aside>
</template>

<style scoped>
.notes {
  height: 160px;
  border-top: 1px solid #8a8886;
  background: #fff;
  display: flex;
  flex-direction: column;
}

header {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: #f3f2f1;
  border-bottom: 1px solid #e1dfdd;
}

header button {
  height: 24px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

header button.on {
  background: #fff;
  box-shadow: inset 0 -2px 0 #185abd;
}

.list {
  flex: 1;
  overflow: auto;
  padding: 8px 12px;
}

.empty {
  color: #616161;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.note {
  display: grid;
  grid-template-columns: 28px 1fr;
  gap: 8px;
  margin-bottom: 8px;
}

.num {
  border: 0;
  background: transparent;
  color: #185abd;
  font: 12px Calibri, Carlito, sans-serif;
  text-decoration: underline;
  cursor: pointer;
}

textarea {
  min-height: 42px;
  border: 1px solid #c8c6c4;
  font: 11pt Calibri, Carlito, sans-serif;
  resize: vertical;
}
</style>
