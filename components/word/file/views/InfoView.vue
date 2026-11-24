<script setup>
const props = defineProps({
  title: { type: String, required: true },
  wordCount: { type: Number, default: 0 },
  pageCount: { type: Number, default: 1 },
  author: { type: String, default: 'Author' },
  lastSaved: { type: Number, default: null },
  pageSize: { type: String, required: true },
  savedOnce: { type: Boolean, default: false },
  fileName: { type: String, default: 'Document1.docx' },
  autoRecoverAt: { type: Number, default: null },
  readOnly: { type: Boolean, default: false }
})

const emit = defineEmits(['recover', 'share', 'mark-final'])

const openMenu = ref('')
const inspected = ref(false)

const initials = computed(() =>
  (props.author || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
)

/** Word's relative stamp: "Today, 8:56 AM" / "Yesterday, …" / full date. */
function stamp(ms) {
  if (!ms) return ''
  const date = new Date(ms)
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return `Today, ${time}`
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`
  return `${date.toLocaleDateString()} ${time}`
}

function toggle(name) {
  openMenu.value = openMenu.value === name ? '' : name
}

function run(action) {
  openMenu.value = ''
  if (action === 'final') emit('mark-final')
  else if (action === 'inspect') inspected.value = true
  else if (action === 'recover') emit('recover')
}

function onDocClick(event) {
  if (!event.target.closest?.('.tile-wrap')) openMenu.value = ''
}

onMounted(() => document.addEventListener('mousedown', onDocClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocClick))
</script>

<template>
  <section class="info">
    <div class="primary">
      <h1>Info</h1>
      <p class="doc-name">{{ title }}</p>
      <p v-if="savedOnce" class="doc-path">This PC » {{ fileName }}</p>
      <div v-if="savedOnce" class="doc-actions">
        <button type="button" class="doc-action" @click="emit('share')">
          <FluentIcon name="share" :size="16" />
          Share
        </button>
      </div>

      <div class="block">
        <div class="tile-wrap">
          <button type="button" class="tile" :class="{ open: openMenu === 'protect' }" @click="toggle('protect')">
            <FluentIcon name="protect" :size="32" />
            <span>Protect<br />Document <FluentIcon name="chevron" :size="10" /></span>
          </button>
          <div v-if="openMenu === 'protect'" class="tile-menu">
            <button type="button" @click="run('final')">
              <FluentIcon name="markFinal" :size="24" />
              <span><b>Mark as Final</b>Let readers know the document is final and make it read-only.</span>
            </button>
          </div>
        </div>
        <div class="text">
          <h2>Protect Document</h2>
          <p v-if="readOnly">This document has been marked as final to discourage editing.</p>
          <p v-else>Control what types of changes people can make to this document.</p>
        </div>
      </div>

      <div class="block">
        <div class="tile-wrap">
          <button type="button" class="tile" :class="{ open: openMenu === 'issues' }" @click="toggle('issues')">
            <FluentIcon name="inspect" :size="32" />
            <span>Check for<br />Issues <FluentIcon name="chevron" :size="10" /></span>
          </button>
          <div v-if="openMenu === 'issues'" class="tile-menu">
            <button type="button" @click="run('inspect')">
              <FluentIcon name="inspect" :size="24" />
              <span><b>Inspect Document</b>Check the document for hidden properties or personal information.</span>
            </button>
          </div>
        </div>
        <div class="text">
          <h2>Inspect Document</h2>
          <p>Before publishing this file, be aware that it contains:</p>
          <ul>
            <li>Document properties and author's name</li>
          </ul>
          <p v-if="inspected" class="note">Inspection complete. No other hidden content was found.</p>
        </div>
      </div>

      <div class="block">
        <div class="tile-wrap">
          <button type="button" class="tile" :class="{ open: openMenu === 'manage' }" @click="toggle('manage')">
            <FluentIcon name="manageDoc" :size="32" />
            <span>Manage<br />Document <FluentIcon name="chevron" :size="10" /></span>
          </button>
          <div v-if="openMenu === 'manage'" class="tile-menu">
            <button type="button" :disabled="!autoRecoverAt" @click="run('recover')">
              <FluentIcon name="recover" :size="24" />
              <span><b>Recover Unsaved Documents</b>Restore the most recent AutoRecover version.</span>
            </button>
          </div>
        </div>
        <div class="text">
          <h2>Manage Document</h2>
          <template v-if="autoRecoverAt">
            <button type="button" class="version" @click="emit('recover')">
              <FluentIcon name="file" :size="16" />
              {{ stamp(autoRecoverAt) }} (autosave)
            </button>
          </template>
          <p v-else>There are no unsaved changes.</p>
        </div>
      </div>
    </div>

    <aside class="props">
      <h2 class="props-head">Properties <FluentIcon name="chevron" :size="10" /></h2>
      <dl>
        <div v-if="!savedOnce"><dt>Size</dt><dd>Not saved yet</dd></div>
        <div><dt>Pages</dt><dd>{{ pageCount }}</dd></div>
        <div><dt>Words</dt><dd>{{ wordCount }}</dd></div>
        <div><dt>Title</dt><dd class="hint">Add a title</dd></div>
        <div><dt>Tags</dt><dd class="hint">Add a tag</dd></div>
        <div><dt>Comments</dt><dd class="hint">Add comments</dd></div>
        <div><dt>Template</dt><dd>Normal</dd></div>
        <div><dt>Page Size</dt><dd>{{ pageSize.toUpperCase() }}</dd></div>
      </dl>

      <h3>Related Dates</h3>
      <dl>
        <div><dt>Last Modified</dt><dd>{{ stamp(lastSaved) }}</dd></div>
      </dl>

      <h3>Related People</h3>
      <dl>
        <div>
          <dt>Author</dt>
          <dd>
            <span class="person">
              <span class="avatar">{{ initials }}</span>
              {{ author }}
            </span>
          </dd>
        </div>
        <div><dt>Last Modified By</dt><dd>{{ savedOnce ? author : 'Not saved yet' }}</dd></div>
      </dl>
    </aside>
  </section>
</template>

<style scoped>
.info {
  display: flex;
  gap: 0;
  min-height: 100%;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #262626;
}

.primary {
  flex: 0 1 640px;
  min-width: 0;
  padding-right: 32px;
}

h1 {
  margin: 0 0 20px;
  font: 300 38px/1.2 'Segoe UI', 'Source Sans 3', sans-serif;
}

.doc-name {
  margin: 0;
  font: 400 20px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.doc-path {
  margin: 4px 0 0;
  color: #616161;
}

.doc-actions {
  display: flex;
  gap: 4px;
  margin-top: 12px;
}

.doc-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid transparent;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.doc-action:hover {
  background: #e1dfdd;
}

.block {
  display: flex;
  gap: 24px;
  padding: 16px 0;
  border-bottom: 1px solid #e1dfdd;
}

.block:first-of-type {
  margin-top: 24px;
  border-top: 1px solid #e1dfdd;
}

.tile-wrap {
  position: relative;
  flex: 0 0 auto;
}

.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 90px;
  height: 90px;
  padding: 6px 4px;
  border: 1px solid #c8c6c4;
  background: #fff;
  color: #262626;
  font: 13px/1.2 'Segoe UI', 'Source Sans 3', sans-serif;
  text-align: center;
  cursor: pointer;
}

.tile:hover {
  background: #f3f2f1;
}

.tile.open {
  background: #e1dfdd;
  border-color: #a19f9d;
}

.tile :deep(svg:first-child) {
  color: #2b579a;
}

.tile-menu {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 5;
  width: 360px;
  padding: 4px 0;
  border: 1px solid #c8c6c4;
  background: #fff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}

.tile-menu button {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 8px 12px;
  border: 0;
  background: transparent;
  color: #262626;
  font: 13px/1.35 'Segoe UI', 'Source Sans 3', sans-serif;
  text-align: left;
  cursor: pointer;
}

.tile-menu button:hover:not(:disabled) {
  background: #e1dfdd;
}

.tile-menu button:disabled {
  opacity: 0.45;
  cursor: default;
}

.tile-menu b {
  display: block;
  font-weight: 600;
}

.text {
  min-width: 0;
  padding-top: 2px;
}

.text h2 {
  margin: 0 0 6px;
  font: 400 20px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.text p {
  margin: 0;
  line-height: 1.45;
}

.text ul {
  margin: 4px 0 0;
  padding-left: 18px;
  list-style: square;
  line-height: 1.6;
}

.text .note {
  margin-top: 6px;
  color: #107c10;
}

.version {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 4px;
  border: 0;
  background: transparent;
  color: #262626;
  font: inherit;
  cursor: pointer;
}

.version:hover {
  background: #e1dfdd;
}

.props {
  flex: 0 0 360px;
  padding-left: 32px;
  border-left: 1px solid #e1dfdd;
}

.props-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 58px 0 10px;
  font: 400 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.props h3 {
  margin: 20px 0 8px;
  font: 400 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

dl {
  margin: 0;
}

dl div {
  display: grid;
  grid-template-columns: 130px 1fr;
  align-items: center;
  min-height: 26px;
}

dt {
  color: #616161;
}

dd {
  margin: 0;
  color: #262626;
}

dd.hint {
  color: #8a8886;
}

.person {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.avatar {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #107c10;
  color: #fff;
  font: 600 11px 'Segoe UI', 'Source Sans 3', sans-serif;
}

@media (max-width: 1100px) {
  .info {
    flex-direction: column;
  }

  .props {
    flex-basis: auto;
    padding: 0;
    border-left: 0;
  }

  .props-head {
    margin-top: 28px;
  }
}
</style>
