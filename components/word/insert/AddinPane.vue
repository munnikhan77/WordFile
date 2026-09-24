<script setup>
import { ADDIN_CATALOG } from '~/composables/useAddins'

/** Right-hand task pane that hosts an open add-in (Word opens add-ins beside the document). */
const props = defineProps({
  editor: { type: Object, default: null }
})
const { openPane } = useAddins()

const addin = computed(() => ADDIN_CATALOG.find((a) => a.id === openPane.value))
const top = ref(150)

function close() {
  openPane.value = null
}

watch(openPane, (id) => {
  if (!id) return
  const ribbon = document.querySelector('.ribbon')
  top.value = Math.round(ribbon?.getBoundingClientRect().bottom || 150)
  if (id === 'wikipedia') seedWikipedia()
}, { immediate: true })

// ---------------- Wikipedia
const query = ref('')
const results = ref([])
const article = ref(null)
const status = ref('')
let searchTimer = 0

function seedWikipedia() {
  // Word's Wikipedia add-in searches the current selection
  const ed = props.editor
  if (!ed) return
  const { from, to, empty } = ed.state.selection
  const text = empty ? '' : ed.state.doc.textBetween(from, to, ' ').trim()
  if (text && text.length < 80) {
    query.value = text
    search()
  }
}

async function search() {
  const q = query.value.trim()
  article.value = null
  if (!q) {
    results.value = []
    return
  }
  status.value = 'Searching…'
  try {
    const res = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&format=json&origin=*&limit=10&search=${encodeURIComponent(q)}`)
    const data = await res.json()
    results.value = (data[1] || []).map((title, i) => ({ title, url: data[3][i] }))
    status.value = results.value.length ? '' : 'No results.'
  } catch {
    status.value = 'Wikipedia could not be reached. Check your connection.'
  }
}

function onQuery() {
  clearTimeout(searchTimer)
  searchTimer = window.setTimeout(search, 350)
}

async function openArticle(title) {
  status.value = 'Loading…'
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)
    const data = await res.json()
    article.value = {
      title: data.title,
      extract: data.extract || '',
      image: data.thumbnail?.source || '',
      url: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`
    }
    status.value = ''
  } catch {
    status.value = 'The article could not be loaded.'
  }
}

function citation() {
  const a = article.value
  return `<p><em>Source: <a href="${a.url}">${a.title}</a>, Wikipedia (CC-BY-SA), retrieved ${new Date().toLocaleDateString()}.</em></p>`
}

function escapeHtml(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function addText() {
  const a = article.value
  if (!a || !props.editor) return
  props.editor.chain().focus().insertContent(`<p>${escapeHtml(a.extract)}</p>${citation()}`).run()
}

function addImage() {
  const a = article.value
  if (!a?.image || !props.editor) return
  props.editor.chain().focus().setImage({ src: a.image, alt: a.title, width: 240 }).insertContent(citation()).run()
}

// ---------------- Lorem Ipsum
const LOREM = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas porttitor congue massa. Fusce posuere, magna sed pulvinar ultricies, purus lectus malesuada libero, sit amet commodo magna eros quis urna.',
  'Nunc viverra imperdiet enim. Fusce est. Vivamus a tellus. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas.',
  'Proin pharetra nonummy pede. Mauris et orci. Aenean nec lorem. In porttitor. Donec laoreet nonummy augue.',
  'Suspendisse dui purus, scelerisque at, vulputate vitae, pretium mattis, nunc. Mauris eget neque at sem venenatis eleifend. Ut nonummy.',
  'Fusce aliquet pede non pede. Suspendisse dapibus lorem pellentesque magna. Integer nulla. Donec blandit feugiat ligula.'
]
const paragraphs = ref(3)

function addLorem() {
  const n = Math.max(1, Math.min(20, Number(paragraphs.value) || 1))
  const html = Array.from({ length: n }, (_, i) => `<p>${LOREM[i % LOREM.length]}</p>`).join('')
  props.editor?.chain().focus().insertContent(html).run()
}

// ---------------- Emoji
const EMOJI = '😀 😃 😄 😁 😆 😅 😂 🙂 😉 😊 😇 😍 🤩 😘 😎 🤓 🤔 😐 😴 😢 😭 😡 👍 👎 👏 🙌 🙏 💪 👋 ✌️ 👌 ❤️ 💔 ⭐ 🌟 🔥 ✅ ❌ ⚠️ 💡 📌 📎 📅 📈 📉 📊 💼 🏆 🎉 🎁 🚀 ✈️ 🏠 🌍 ☀️ 🌧️ ❄️ 🌈 🍎 ☕ 🎵 📚 ✏️ 📝 💻 📱 🔒 🔑'.split(' ')

function addEmoji(e) {
  props.editor?.chain().focus().insertContent(e).run()
}
</script>

<template>
  <Teleport to="body">
    <aside v-if="addin" class="pane" :style="{ top: `${top}px` }">
      <header>
        <span>{{ addin.name }}</span>
        <button type="button" title="Close" @click="close">✕</button>
      </header>

      <div v-if="addin.id === 'wikipedia'" class="body">
        <input v-model="query" type="text" class="search" placeholder="Search Wikipedia" @input="onQuery" @keydown.enter="search" />
        <p v-if="status" class="status">{{ status }}</p>
        <template v-if="article">
          <button type="button" class="link" @click="article = null">‹ Back to results</button>
          <h3>{{ article.title }}</h3>
          <div v-if="article.image" class="img">
            <img :src="article.image" :alt="article.title" />
            <button type="button" class="add" @click="addImage">+ Add image</button>
          </div>
          <p class="extract">{{ article.extract }}</p>
          <button type="button" class="add" @click="addText">+ Add text</button>
          <p class="lic">Text from Wikipedia is available under CC-BY-SA. A citation is added with every insert.</p>
        </template>
        <ul v-else class="results">
          <li v-for="r in results" :key="r.url">
            <button type="button" @click="openArticle(r.title)">{{ r.title }}</button>
          </li>
        </ul>
      </div>

      <div v-else-if="addin.id === 'lorem'" class="body">
        <label>Number of paragraphs:</label>
        <input v-model.number="paragraphs" type="number" min="1" max="20" class="search" />
        <button type="button" class="add" @click="addLorem">Insert</button>
      </div>

      <div v-else-if="addin.id === 'emoji'" class="body">
        <div class="emoji">
          <button v-for="e in EMOJI" :key="e" type="button" @click="addEmoji(e)">{{ e }}</button>
        </div>
      </div>
    </aside>
  </Teleport>
</template>

<style scoped>
.pane {
  position: fixed;
  right: 0;
  bottom: 24px;
  z-index: 35;
  width: 320px;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-left: 1px solid #c8c6c4;
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.08);
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  font-size: 16px;
}

header button {
  border: 0;
  background: transparent;
  font-size: 14px;
  cursor: pointer;
}

.body {
  flex: 1;
  overflow: auto;
  padding: 0 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.search {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border: 1px solid #8a8886;
  font: inherit;
}

.status,
.lic {
  color: #616161;
  font-size: 12px;
  margin: 0;
}

.results {
  list-style: none;
  margin: 0;
  padding: 0;
}

.results button,
.link {
  width: 100%;
  padding: 6px 4px;
  border: 0;
  background: transparent;
  text-align: left;
  font: inherit;
  color: #185abd;
  cursor: pointer;
}

.results button:hover {
  background: #f3f2f1;
}

h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.img img {
  max-width: 100%;
  display: block;
  margin-bottom: 4px;
}

.extract {
  margin: 0;
  line-height: 1.45;
}

.add {
  align-self: flex-start;
  padding: 4px 12px;
  border: 1px solid #185abd;
  background: #fff;
  color: #185abd;
  font: inherit;
  cursor: pointer;
}

.add:hover {
  background: #eff6fc;
}

.emoji {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 2px;
}

.emoji button {
  height: 34px;
  border: 0;
  background: transparent;
  font-size: 20px;
  cursor: pointer;
}

.emoji button:hover {
  background: #f3f2f1;
}
</style>
