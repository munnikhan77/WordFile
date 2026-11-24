<script setup>
defineProps({
  documents: { type: Array, default: () => [] },
  section: { type: String, default: 'home' }
})

const emit = defineEmits(['select', 'create', 'open', 'remove', 'browse', 'feedback'])

const hour = new Date().getHours()
const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
const listTab = ref('recent')
const pinnedIds = ref([])

const nav = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'new', label: 'New', icon: 'file' },
  { id: 'open', label: 'Open', icon: 'folder' }
]
const bottomNav = [
  { id: 'account', label: 'Account', icon: 'person' },
  { id: 'feedback', label: 'Feedback', icon: 'comment' },
  { id: 'options', label: 'Options', icon: 'options' }
]

const templates = [
  { id: 'blank', name: 'Blank document', preview: 'blank' },
  { id: 'nursing', name: 'Modern nursing resume', preview: 'nursing' },
  { id: 'cfo', name: 'Simple CFO resume', preview: 'cfo' },
  { id: 'cover', name: 'Blue spheres cover letter', preview: 'cover' },
  { id: 'welcome', name: 'Welcome to Word', preview: 'welcome' },
  { id: 'singlespace', name: 'Single spaced (blank)', preview: 'single' }
]

onMounted(() => {
  try {
    pinnedIds.value = JSON.parse(localStorage.getItem('wordfile-pinned') || '[]')
  } catch {
    pinnedIds.value = []
  }
})

function isPinned(id) {
  return pinnedIds.value.includes(id)
}

function togglePin(id) {
  pinnedIds.value = isPinned(id)
    ? pinnedIds.value.filter((item) => item !== id)
    : [...pinnedIds.value, id]
  localStorage.setItem('wordfile-pinned', JSON.stringify(pinnedIds.value))
}

function shownDocs(documents) {
  if (listTab.value === 'pinned') return documents.filter((doc) => isPinned(doc.id))
  return documents
}

function relativeDate(value) {
  const date = new Date(value)
  const diff = Date.now() - date.getTime()
  const hours = diff / 36e5
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${Math.max(1, Math.round(hours))}h ago`
  if (hours < 48) {
    return `Yesterday at ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  }
  return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
}
</script>

<template>
  <div class="start">
    <header class="chrome">
      <span class="brand">Word</span>
      <div class="user">
        <span>WordFile</span>
        <span class="avatar">WF</span>
        <FluentIcon name="help" :size="16" />
        <div class="window">
          <span>—</span>
          <span>□</span>
          <span>×</span>
        </div>
      </div>
    </header>

    <div class="body">
      <nav class="side">
        <p class="logo">Word</p>
        <button
          v-for="item in nav"
          :key="item.id"
          type="button"
          class="nav"
          :class="{ active: section === item.id || (section === 'home' && item.id === 'home') }"
          @click="emit('select', item.id)"
        >
          <FluentIcon :name="item.icon" :size="22" />
          {{ item.label }}
        </button>
        <span class="grow" />
        <button
          v-for="item in bottomNav"
          :key="item.id"
          type="button"
          class="nav small"
          :class="{ active: section === item.id }"
          @click="item.id === 'feedback' ? emit('feedback') : emit('select', item.id)"
        >
          {{ item.label }}
        </button>
      </nav>

      <main class="main">
        <template v-if="section === 'home' || section === 'new'">
          <h1>{{ greeting }}</h1>
          <h2><span class="chevron">▾</span> New</h2>
          <div class="templates">
            <button
              v-for="item in templates"
              :key="item.id"
              type="button"
              class="thumb"
              :class="{ selected: item.id === 'blank' }"
              @click="emit('create', item.id)"
            >
              <span class="page" :class="item.preview">
                <em v-if="item.id === 'blank'">Blank document</em>
                <em v-else-if="item.id === 'welcome'">Take a tour</em>
              </span>
              <small>{{ item.name }}</small>
            </button>
          </div>
          <button type="button" class="more" @click="emit('select', 'new')">More templates →</button>
        </template>

        <section v-if="section === 'home' || section === 'open'" class="recent">
          <div class="tabs">
            <button type="button" :class="{ on: listTab === 'recent' }" @click="listTab = 'recent'">Recent</button>
            <button type="button" :class="{ on: listTab === 'pinned' }" @click="listTab = 'pinned'">Pinned</button>
          </div>
          <div class="recent-head">
            <FluentIcon name="sort" :size="14" />
            <strong>Name</strong>
            <span class="date-label">Date modified</span>
          </div>
          <p v-if="!shownDocs(documents).length" class="empty">
            {{ listTab === 'pinned' ? 'No pinned documents yet.' : 'No recent documents yet. Create a blank document to get started.' }}
          </p>
          <ul>
            <li v-for="doc in shownDocs(documents)" :key="doc.id">
              <button type="button" class="row" @click="emit('open', doc)">
                <img src="/word-icon.svg" width="28" height="28" alt="" />
                <span>
                  <b>{{ doc.title }}</b>
                  <small>This PC</small>
                </span>
                <em>{{ relativeDate(doc.updatedAt) }}</em>
              </button>
              <button type="button" class="pin" :class="{ on: isPinned(doc.id) }" title="Pin" @click="togglePin(doc.id)">
                <FluentIcon name="pin" :size="14" />
              </button>
              <RibbonButton icon="close" title="Remove from list" @click="emit('remove', doc.id)" />
            </li>
          </ul>
          <button v-if="section === 'open'" type="button" class="link browse-pc" @click="emit('browse')">Browse this PC</button>
        </section>

        <section v-else-if="section === 'account'" class="panel">
          <h1>Account</h1>
          <p>Signed in locally as <b>WordFile</b>. Documents save to This PC as .docx files.</p>
        </section>

        <section v-else-if="section === 'options'" class="panel">
          <h1>Word Options</h1>
          <p>General: documents open in Print Layout, Calibri 11 pt, Letter page, Normal margins.</p>
          <p>Save: Ctrl+S writes a real Word .docx file. AutoSave updates the same file after the first save.</p>
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
.start {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #f3f3f3;
}

.chrome {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  height: 48px;
  padding: 0 8px 0 0;
  background:
    radial-gradient(circle at 86% 0, rgba(43, 87, 154, 0.18), transparent 28%),
    linear-gradient(90deg, transparent 58%, rgba(43, 87, 154, 0.08) 78%, transparent 100%),
    repeating-linear-gradient(115deg, transparent 0 18px, rgba(43, 87, 154, 0.05) 18px 19px),
    #fff;
  border-bottom: 1px solid #e6e6e6;
}

.brand {
  text-align: center;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #5a5a5a;
}

.user,
.window {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
}

.avatar {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #107c10;
  color: #fff;
  font-size: 11px;
}

.window {
  gap: 0;
  height: 48px;
}

.window span {
  width: 46px;
  height: 48px;
  display: grid;
  place-items: center;
  color: #605e5c;
}

.body {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
}

.side {
  width: 86px;
  background: #2b579a;
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 18px 0 10px;
}

.logo {
  margin: 0 0 22px;
  text-align: center;
  font: 600 18px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.nav {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 4px;
  border: 0;
  background: transparent;
  color: #fff;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.nav.small {
  padding: 10px 4px;
  font-size: 11px;
}

.nav.active {
  background: #1e3f73;
}

.nav:hover {
  background: #3a6db5;
}

.grow {
  flex: 1;
}

.main {
  flex: 1;
  min-width: 0;
  width: 100%;
  overflow: auto;
  padding: 22px 48px 48px;
  background: #f3f3f3;
}

h1 {
  margin: 0 0 18px;
  font: 300 36px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
}

h2 {
  margin: 0 0 16px;
  font: 16px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
}

.chevron {
  display: inline-block;
  margin-right: 4px;
  color: #605e5c;
}

.templates {
  display: flex;
  gap: 28px;
  width: 100%;
  overflow: hidden;
}

.thumb {
  width: 128px;
  flex: 0 0 128px;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: center;
}

.page {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 118px;
  height: 152px;
  margin: 0 auto 10px;
  background: #fff;
  border: 1px solid #c8c6c4;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}

.page em {
  margin-bottom: 10px;
  font: 11px 'Segoe UI', sans-serif;
  font-style: normal;
  color: #323130;
}

.thumb.selected .page {
  outline: 2px solid #2b579a;
  outline-offset: 3px;
}

.page.nursing {
  background:
    linear-gradient(#c5d4e8 42px, #fff 42px),
    repeating-linear-gradient(#fff 0 9px, #d8d8d8 9px 10px);
  background-size: 100% 100%, 58% 46%;
  background-position: top, 12px 52px;
  background-repeat: no-repeat;
}

.page.cfo {
  background:
    linear-gradient(#e8eef4 100%),
    linear-gradient(#2b579a 8px, transparent 8px);
}

.page.cover {
  background:
    radial-gradient(circle at 80% 30%, #9ec9f0 0 18px, transparent 19px),
    linear-gradient(#d9ebf7 48%, #fff 48%);
}

.page.welcome {
  background: linear-gradient(#fff 52%, #1b4f96 52%);
  color: #fff;
}

.page.welcome em {
  color: #fff;
  margin-bottom: 18px;
}

.page.single,
.page.blank {
  background: #fff;
}

small {
  display: block;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
}

.more {
  display: block;
  width: max-content;
  margin: 8px 0 0 auto;
  border: 0;
  background: transparent;
  color: #185abd;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.recent {
  margin-top: 28px;
  width: 100%;
}

.tabs {
  display: flex;
  gap: 18px;
  margin-bottom: 10px;
}

.tabs button {
  padding: 0 0 6px;
  border: 0;
  background: transparent;
  color: #605e5c;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.tabs button.on {
  color: #185abd;
  box-shadow: inset 0 -2px 0 #185abd;
}

.recent-head {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) 220px 28px 36px;
  align-items: center;
  width: 100%;
  margin-bottom: 4px;
  padding: 0 4px;
  color: #616161;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.date-label {
  font-weight: 400;
}

.link,
.empty,
.browse-pc {
  border: 0;
  background: transparent;
  color: #185abd;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.empty {
  color: #616161;
  cursor: default;
}

.browse-pc {
  margin-top: 16px;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
}

li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 28px 36px;
  align-items: center;
  width: 100%;
  border-bottom: 1px solid #edebe9;
}

.row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 220px;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  padding: 10px 4px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.row:hover,
li:hover {
  background: #deecf9;
}

.row span {
  display: flex;
  flex-direction: column;
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
}

.row b {
  font-size: 13px;
  font-weight: 400;
}

.row small {
  color: #616161;
  text-align: left;
}

.row em {
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #616161;
  font-style: normal;
}

.pin {
  width: 24px;
  height: 24px;
  border: 0;
  background: transparent;
  color: #a19f9d;
  cursor: pointer;
}

.pin.on {
  color: #185abd;
}

.panel p {
  max-width: 560px;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
  line-height: 1.5;
}
</style>
