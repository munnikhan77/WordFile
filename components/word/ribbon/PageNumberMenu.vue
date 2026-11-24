<script setup>
const emit = defineEmits(['pick', 'remove'])

const openPanel = ref(null)
const root = ref(null)

const panels = {
  top: { title: 'Top of Page', position: 'top' },
  bottom: { title: 'Bottom of Page', position: 'bottom' }
}

function show(id) {
  openPanel.value = id
}

function hideSoon(event) {
  const next = event.relatedTarget
  if (root.value?.contains(next)) return
  openPanel.value = null
}

function onPick(opts) {
  emit('pick', opts)
  openPanel.value = null
}
</script>

<template>
  <div ref="root" class="pn-menu" @mouseleave="hideSoon">
    <div class="main">
      <button
        type="button"
        class="row has-sub"
        :class="{ open: openPanel === 'top' }"
        @mouseenter="show('top')"
        @click.stop="show('top')"
      >
        <span>Top of Page</span>
        <span class="chev">›</span>
      </button>
      <button
        type="button"
        class="row has-sub"
        :class="{ open: openPanel === 'bottom' }"
        @mouseenter="show('bottom')"
        @click.stop="show('bottom')"
      >
        <span>Bottom of Page</span>
        <span class="chev">›</span>
      </button>
      <button type="button" class="row muted" disabled title="Coming soon">
        <span>Page Margins</span>
        <span class="chev">›</span>
      </button>
      <button type="button" class="row muted" disabled title="Coming soon">
        Current Position
      </button>
      <div class="sep" />
      <button type="button" class="row muted" disabled title="Coming soon">
        Format Page Numbers...
      </button>
      <button type="button" class="row" @click="emit('remove')">
        Remove Page Numbers
      </button>
    </div>

    <div
      v-if="openPanel && panels[openPanel]"
      class="side"
      @mouseenter="show(openPanel)"
      @click.stop
    >
      <PageNumberGallery
        :position="panels[openPanel].position"
        :title="panels[openPanel].title"
        @pick="onPick"
      />
    </div>
  </div>
</template>

<style scoped>
.pn-menu {
  display: flex;
  align-items: flex-start;
  min-width: 220px;
  margin: -6px 0;
  background: #fff;
}

.main {
  width: 220px;
  padding: 6px 0;
  flex: 0 0 auto;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 14px;
  border: 0;
  background: transparent;
  color: #242424;
  text-align: left;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.row:hover,
.row.open {
  background: #c7e0f4;
}

.row.muted {
  color: #a19f9d;
  cursor: default;
}

.row.muted:hover {
  background: transparent;
}

.chev {
  font-size: 14px;
  color: #616161;
  line-height: 1;
}

.sep {
  height: 1px;
  margin: 4px 0;
  background: #edebe9;
}

.side {
  border-left: 1px solid #edebe9;
  background: #fff;
}
</style>
