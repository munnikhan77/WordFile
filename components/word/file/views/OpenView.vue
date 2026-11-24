<script setup>
defineProps({
  documents: { type: Array, default: () => [] }
})

const emit = defineEmits(['open', 'remove', 'browse'])
</script>

<template>
  <section class="open">
    <h2>Open</h2>
    <button type="button" class="browse" @click="emit('browse')">
      <FluentIcon name="folder" :size="18" />
      Browse this PC
    </button>
    <p v-if="!documents.length" class="empty">No recent documents on this computer yet.</p>
    <ul>
      <li v-for="doc in documents" :key="doc.id">
        <button type="button" class="row" @click="emit('open', doc)">
          <FluentIcon name="file" :size="18" />
          <span>
            <strong>{{ doc.title }}</strong>
            <small>{{ new Date(doc.updatedAt).toLocaleString() }}</small>
          </span>
        </button>
        <RibbonButton icon="close" title="Delete" @click="emit('remove', doc.id)" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.open h2 {
  margin: 0 0 24px;
  font: 28px 'Segoe UI', 'Source Sans 3', sans-serif;
  font-weight: 300;
}

.empty {
  color: #616161;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.browse {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px;
  padding: 8px 12px;
  border: 1px solid #c8c6c4;
  background: #fff;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.browse:hover {
  border-color: #185abd;
  background: #deecf9;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
}

li {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #edebe9;
}

.row {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 4px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.row:hover {
  background: #deecf9;
}

span {
  display: flex;
  flex-direction: column;
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
}

small {
  color: #616161;
}
</style>
