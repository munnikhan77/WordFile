<script setup>
import { ADDIN_CATALOG } from '~/composables/useAddins'

/** Office Add-ins dialog: STORE and MY ADD-INS tabs. */
const props = defineProps({
  tab: { type: String, default: 'store' }
})
const emit = defineEmits(['close'])
const { installed, install, remove } = useAddins()

const current = ref(props.tab)
const search = ref('')

const list = computed(() => {
  const q = search.value.trim().toLowerCase()
  const pool = current.value === 'mine' ? ADDIN_CATALOG.filter((a) => installed.value.includes(a.id)) : ADDIN_CATALOG
  return q ? pool.filter((a) => `${a.name} ${a.description}`.toLowerCase().includes(q)) : pool
})

function add(id) {
  install(id)
  emit('close')
}
</script>

<template>
  <WordDialog title="Office Add-ins" :width="640" hide-footer @cancel="emit('close')">
    <div class="tabs">
      <button type="button" :class="{ on: current === 'mine' }" @click="current = 'mine'">MY ADD-INS</button>
      <button type="button" :class="{ on: current === 'store' }" @click="current = 'store'">STORE</button>
      <input v-model="search" type="text" class="search" placeholder="Search" />
    </div>
    <div class="list">
      <article v-for="a in list" :key="a.id" class="addin">
        <span class="logo"><FluentIcon :name="a.icon" :size="32" /></span>
        <div class="meta">
          <p class="name">{{ a.name }}</p>
          <p class="pub">{{ a.publisher }}</p>
          <p class="desc">{{ a.description }}</p>
        </div>
        <template v-if="installed.includes(a.id)">
          <button type="button" class="wd-btn" @click="add(a.id)">Open</button>
          <button v-if="current === 'mine'" type="button" class="wd-btn" @click="remove(a.id)">Remove</button>
        </template>
        <button v-else type="button" class="wd-btn primary add" @click="add(a.id)">Add</button>
      </article>
      <p v-if="!list.length" class="empty">{{ current === 'mine' ? 'You have no add-ins yet. Go to STORE to add some.' : 'No add-ins found.' }}</p>
    </div>
  </WordDialog>
</template>

<style scoped>
.tabs {
  display: flex;
  align-items: center;
  gap: 16px;
  border-bottom: 1px solid #e1e1e1;
  padding-bottom: 6px;
  margin-bottom: 8px;
}

.tabs button {
  padding: 4px 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  font: 600 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
  color: #616161;
}

.tabs button.on {
  color: #185abd;
  border-color: #185abd;
}

.search {
  margin-left: auto;
  width: 200px;
}

.list {
  height: 320px;
  overflow: auto;
}

.addin {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid #f3f2f1;
}

.logo {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  background: #eff6fc;
  color: #185abd;
}

.meta {
  flex: 1;
}

.meta p {
  margin: 0;
}

.name {
  font-weight: 600;
  font-size: 13px;
}

.pub {
  color: #616161;
}

.desc {
  margin-top: 4px !important;
}

.add {
  background: #185abd;
  color: #fff;
}

.empty {
  color: #616161;
}
</style>
