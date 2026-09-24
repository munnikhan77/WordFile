<script setup>
/** Word Symbol dialog (Insert › Symbol › More Symbols...). */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])
const { recent, use } = useRecentSymbols()

const SUBSETS = [
  { name: 'Basic Latin', from: 0x21, to: 0x7e },
  { name: 'Latin-1 Supplement', from: 0xa1, to: 0xff },
  { name: 'Latin Extended-A', from: 0x100, to: 0x17f },
  { name: 'Greek and Coptic', from: 0x391, to: 0x3c9 },
  { name: 'Cyrillic', from: 0x410, to: 0x44f },
  { name: 'General Punctuation', from: 0x2010, to: 0x2044 },
  { name: 'Currency Symbols', from: 0x20a0, to: 0x20bf },
  { name: 'Letterlike Symbols', from: 0x2100, to: 0x214f },
  { name: 'Number Forms', from: 0x2150, to: 0x2189 },
  { name: 'Arrows', from: 0x2190, to: 0x21ff },
  { name: 'Mathematical Operators', from: 0x2200, to: 0x22ff },
  { name: 'Miscellaneous Technical', from: 0x2300, to: 0x23ff },
  { name: 'Box Drawing', from: 0x2500, to: 0x257f },
  { name: 'Geometric Shapes', from: 0x25a0, to: 0x25ff },
  { name: 'Miscellaneous Symbols', from: 0x2600, to: 0x26ff },
  { name: 'Dingbats', from: 0x2700, to: 0x27bf }
]

const SPECIAL = [
  { char: '—', name: 'Em Dash', key: 'Alt+Ctrl+Num -' },
  { char: '–', name: 'En Dash', key: 'Ctrl+Num -' },
  { char: '‑', name: 'Nonbreaking Hyphen', key: 'Ctrl+Shift+_' },
  { char: '­', name: 'Optional Hyphen', key: 'Ctrl+-' },
  { char: ' ', name: 'Em Space', key: '' },
  { char: ' ', name: 'En Space', key: '' },
  { char: ' ', name: '1/4 Em Space', key: '' },
  { char: ' ', name: 'Nonbreaking Space', key: 'Ctrl+Shift+Space' },
  { char: '©', name: 'Copyright', key: 'Alt+Ctrl+C' },
  { char: '®', name: 'Registered', key: 'Alt+Ctrl+R' },
  { char: '™', name: 'Trademark', key: 'Alt+Ctrl+T' },
  { char: '§', name: 'Section', key: '' },
  { char: '¶', name: 'Paragraph', key: '' },
  { char: '…', name: 'Ellipsis', key: 'Alt+Ctrl+.' },
  { char: '‘', name: 'Single Opening Quote', key: "Ctrl+`,`" },
  { char: '’', name: 'Single Closing Quote', key: "Ctrl+','" },
  { char: '“', name: 'Double Opening Quote', key: 'Ctrl+`,"' },
  { char: '”', name: 'Double Closing Quote', key: "Ctrl+',\"" },
  { char: '​', name: 'No-Width Optional Break', key: '' },
  { char: '‍', name: 'No-Width Non Break', key: '' }
]

const tab = ref('symbols')
const font = ref('(normal text)')
const subset = ref(SUBSETS[1].name)
const selected = ref('')
const specialPick = ref(SPECIAL[0].char)
const gridEl = ref(null)

const allChars = computed(() => {
  const list = []
  SUBSETS.forEach((s) => {
    for (let code = s.from; code <= s.to; code++) list.push({ code, subset: s.name, char: String.fromCodePoint(code) })
  })
  return list
})

const selectedCode = computed(() => (selected.value ? selected.value.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') : ''))
const charCode = ref('')
watch(selectedCode, (v) => {
  charCode.value = v
})

function pickSubset(name) {
  subset.value = name
  nextTick(() => {
    const el = gridEl.value?.querySelector(`[data-subset="${CSS.escape(name)}"]`)
    if (el) gridEl.value.scrollTop = el.offsetTop - gridEl.value.offsetTop
  })
}

function onCodeInput() {
  const code = parseInt(charCode.value, 16)
  if (!Number.isFinite(code) || code < 0x20 || code > 0x10ffff) return
  selected.value = String.fromCodePoint(code)
}

function select(item) {
  selected.value = item.char
  subset.value = item.subset
}

function insert(char) {
  const value = char || (tab.value === 'special' ? specialPick.value : selected.value)
  if (!value || !props.editor) return
  props.editor.chain().focus().insertContent(value).run()
  if (tab.value === 'symbols') use(value)
}
</script>

<template>
  <WordDialog title="Symbol" :width="560" hide-footer @cancel="emit('close')" @ok="insert()">
    <div class="tabs">
      <button type="button" :class="{ on: tab === 'symbols' }" @click="tab = 'symbols'">Symbols</button>
      <button type="button" :class="{ on: tab === 'special' }" @click="tab = 'special'">Special Characters</button>
    </div>

    <template v-if="tab === 'symbols'">
      <div class="row">
        <label>Font:</label>
        <select v-model="font" class="font">
          <option>(normal text)</option>
          <option>Segoe UI Symbol</option>
          <option>Wingdings</option>
        </select>
        <label>Subset:</label>
        <select :value="subset" class="subset" @change="pickSubset($event.target.value)">
          <option v-for="s in SUBSETS" :key="s.name">{{ s.name }}</option>
        </select>
      </div>
      <div ref="gridEl" class="grid" :style="{ fontFamily: font === '(normal text)' ? 'inherit' : font }">
        <button
          v-for="item in allChars"
          :key="item.code"
          type="button"
          class="cell"
          :class="{ on: item.char === selected }"
          :data-subset="item.code === SUBSETS.find((s) => s.name === item.subset).from ? item.subset : null"
          :title="`U+${item.code.toString(16).toUpperCase().padStart(4, '0')}`"
          @click="select(item)"
          @dblclick="select(item); insert(item.char)"
        >
          {{ item.char }}
        </button>
      </div>
      <p class="sub">Recently used symbols:</p>
      <div class="recent">
        <button v-for="c in recent" :key="c" type="button" class="cell" :class="{ on: c === selected }" @click="selected = c" @dblclick="insert(c)">{{ c }}</button>
      </div>
      <div class="row">
        <span class="name">Unicode name: {{ selected ? `U+${selectedCode}` : '' }}</span>
        <label>Character code:</label>
        <input v-model="charCode" type="text" class="code" maxlength="6" @input="onCodeInput" />
        <label>from:</label>
        <select disabled><option>Unicode (hex)</option></select>
      </div>
    </template>

    <template v-else>
      <div class="special wd-list">
        <div class="shead"><span>Character</span><span>Shortcut key:</span></div>
        <button
          v-for="s in SPECIAL"
          :key="s.name"
          type="button"
          :class="{ on: s.char === specialPick }"
          @click="specialPick = s.char"
          @dblclick="specialPick = s.char; insert()"
        >
          <span class="sc">{{ s.char.trim() ? s.char : '' }}</span>
          <span class="sn">{{ s.name }}</span>
          <span class="sk">{{ s.key }}</span>
        </button>
      </div>
    </template>

    <div class="foot">
      <button type="button" class="wd-btn" disabled>AutoCorrect...</button>
      <button type="button" class="wd-btn" disabled>Shortcut Key...</button>
      <span class="spacer" />
      <button type="button" class="wd-btn primary" :disabled="tab === 'symbols' && !selected" @click="insert()">Insert</button>
      <button type="button" class="wd-btn" @click="emit('close')">Cancel</button>
    </div>
  </WordDialog>
</template>

<style scoped>
.tabs {
  display: flex;
  border-bottom: 1px solid #d6d6d6;
  margin-bottom: 10px;
}

.tabs button {
  padding: 4px 10px;
  border: 1px solid transparent;
  border-bottom: 0;
  background: transparent;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.tabs button.on {
  border-color: #d6d6d6;
  background: #fff;
  margin-bottom: -1px;
}

.row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 6px 0;
}

.font {
  width: 150px;
}

.subset {
  flex: 1;
}

.grid {
  display: grid;
  grid-template-columns: repeat(16, 1fr);
  height: 150px;
  overflow-y: scroll;
  border: 1px solid #7a7a7a;
}

.cell {
  height: 30px;
  border: 0;
  border-right: 1px solid #e1e1e1;
  border-bottom: 1px solid #e1e1e1;
  background: #fff;
  font-size: 16px;
  cursor: pointer;
  padding: 0;
}

.cell:hover {
  outline: 1px solid #0078d7;
  outline-offset: -1px;
}

.cell.on {
  background: #0078d7;
  color: #fff;
}

.recent {
  display: grid;
  grid-template-columns: repeat(20, 1fr);
  border: 1px solid #7a7a7a;
}

.recent .cell {
  height: 24px;
  font-size: 14px;
}

.sub {
  margin: 8px 0 2px;
}

.name {
  flex: 1;
}

.code {
  width: 60px;
}

.special {
  height: 300px;
}

.shead {
  display: flex;
  justify-content: space-between;
  padding: 2px 6px;
  border-bottom: 1px solid #e1e1e1;
  color: #616161;
}

.special button {
  display: grid !important;
  grid-template-columns: 30px 1fr 140px;
}

.sc {
  text-align: center;
}

.foot {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.spacer {
  flex: 1;
}
</style>
