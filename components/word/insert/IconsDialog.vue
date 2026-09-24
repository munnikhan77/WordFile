<script setup>
import { Icon, buildIcon, loadIcon } from '@iconify/vue'
import { svgDataUrl } from '~/utils/insertGraphics'

/** Word Insert › Icons: categorized, searchable, multi-select, "Insert (n)". */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const CATEGORIES = {
  People: ['person', 'people', 'people-team', 'person-running', 'person-walking', 'accessibility', 'hand-wave', 'emoji', 'emoji-laugh', 'emoji-sad', 'person-heart', 'people-community'],
  Technology: ['laptop', 'phone', 'desktop', 'keyboard', 'wifi-1', 'cloud', 'database', 'server', 'bot', 'headphones', 'camera', 'print', 'battery-full', 'plug-connected'],
  Business: ['briefcase', 'money', 'wallet', 'chart-multiple', 'data-trending', 'calendar-ltr', 'clipboard-task', 'building', 'handshake', 'target', 'trophy', 'lightbulb', 'receipt', 'cart'],
  Communication: ['mail', 'chat', 'call', 'comment', 'megaphone', 'send', 'share', 'alert', 'globe', 'video', 'mic', 'news'],
  Nature: ['leaf-one', 'leaf-two', 'weather-sunny', 'weather-moon', 'weather-rainy', 'weather-snowflake', 'drop', 'fire', 'earth', 'animal-cat', 'animal-dog', 'animal-rabbit'],
  Arrows: ['arrow-right', 'arrow-left', 'arrow-up', 'arrow-down', 'arrow-sync', 'arrow-repeat-all', 'arrow-trending', 'arrow-circle-right', 'arrow-undo', 'arrow-redo'],
  Travel: ['airplane', 'vehicle-car', 'vehicle-bus', 'vehicle-bicycle', 'location', 'map', 'home', 'food', 'drink-coffee', 'bed', 'luggage', 'compass-northwest'],
  Education: ['book', 'hat-graduation', 'backpack', 'pen', 'ruler', 'calculator', 'notebook', 'beaker', 'library', 'book-open'],
  Symbols: ['heart', 'star', 'checkmark-circle', 'dismiss-circle', 'warning', 'info', 'question-circle', 'shield', 'lock-closed', 'key', 'flag', 'sparkle']
}

const category = ref('People')
const search = ref('')
const chosen = ref([])
const missing = reactive(new Set())
const busy = ref(false)

const shown = computed(() => {
  const q = search.value.trim().toLowerCase().replace(/\s+/g, '-')
  const pool = q ? [...new Set(Object.values(CATEGORIES).flat())].filter((n) => n.includes(q)) : CATEGORIES[category.value]
  return pool.filter((n) => !missing.has(n))
})

function full(name) {
  return `fluent:${name}-24-filled`
}

function toggle(name) {
  const i = chosen.value.indexOf(name)
  if (i >= 0) chosen.value.splice(i, 1)
  else chosen.value.push(name)
}

async function insert() {
  const ed = props.editor
  if (!ed || !chosen.value.length) return
  busy.value = true
  const nodes = []
  for (const name of chosen.value) {
    try {
      const data = await loadIcon(full(name))
      const built = buildIcon(data, { width: 96, height: 96 })
      const attrs = Object.entries(built.attributes).map(([k, v]) => `${k}="${v}"`).join(' ')
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${attrs} fill="#000">${built.body}</svg>`
      nodes.push({ type: 'image', attrs: { src: svgDataUrl(svg), width: 96, height: 96, alt: name.replace(/-/g, ' ') } })
    } catch {
      missing.add(name)
    }
  }
  if (nodes.length) ed.chain().focus().insertContent(nodes).run()
  busy.value = false
  emit('close')
}
</script>

<template>
  <WordDialog title="Insert Icons" :width="720" hide-footer @cancel="emit('close')" @ok="insert">
    <input v-model="search" type="text" class="search" placeholder="Search icons" autofocus />
    <div class="cats">
      <button v-for="(_, name) in CATEGORIES" :key="name" type="button" :class="{ on: !search && category === name }" @click="category = name; search = ''">
        {{ name }}
      </button>
    </div>
    <p class="section">{{ search ? `Results for "${search}"` : category }}</p>
    <div class="grid">
      <button
        v-for="name in shown"
        :key="name"
        type="button"
        class="icon"
        :class="{ on: chosen.includes(name) }"
        :title="name.replace(/-/g, ' ')"
        @click="toggle(name)"
      >
        <Icon :icon="full(name)" width="48" height="48" @error="missing.add(name)" />
        <span v-if="chosen.includes(name)" class="tick">✓</span>
      </button>
      <p v-if="!shown.length" class="empty">No icons found.</p>
    </div>
    <div class="foot">
      <span class="spacer" />
      <button type="button" class="wd-btn primary" :disabled="!chosen.length || busy" @click="insert">
        Insert{{ chosen.length ? ` (${chosen.length})` : '' }}
      </button>
      <button type="button" class="wd-btn" @click="emit('close')">Cancel</button>
    </div>
  </WordDialog>
</template>

<style scoped>
.search {
  width: 100%;
  height: 30px !important;
  margin-bottom: 8px;
}

.cats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.cats button {
  padding: 3px 10px;
  border: 1px solid #c8c6c4;
  border-radius: 12px;
  background: #fff;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.cats button.on {
  background: #185abd;
  border-color: #185abd;
  color: #fff;
}

.section {
  margin: 10px 0 4px;
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, 76px);
  gap: 8px;
  height: 300px;
  overflow: auto;
  align-content: start;
}

.icon {
  position: relative;
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.icon:hover {
  background: #f3f2f1;
}

.icon.on {
  border-color: #185abd;
  background: #eff6fc;
}

.tick {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 16px;
  height: 16px;
  border-radius: 2px;
  background: #185abd;
  color: #fff;
  font-size: 11px;
  line-height: 16px;
}

.empty {
  color: #616161;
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
