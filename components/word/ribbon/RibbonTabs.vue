<script setup>
const props = defineProps({
  current: { type: String, required: true },
  inTable: { type: Boolean, default: false },
  inPicture: { type: Boolean, default: false },
  inHeaderFooter: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false }
})

const emit = defineEmits(['update:current', 'file', 'share', 'collapse'])

const tabs = ['Home', 'Insert', 'Design', 'Layout', 'References', 'Mailings', 'Review', 'View', 'Developer', 'Help']
</script>

<template>
  <div class="tabs">
    <button type="button" class="tab file" @click="emit('file')">File</button>
    <button
      v-for="tab in tabs"
      :key="tab"
      type="button"
      class="tab"
      :class="{ active: current === tab }"
      @click="emit('update:current', tab)"
    >
      {{ tab }}
    </button>
    <button
      v-if="inHeaderFooter"
      type="button"
      class="tab contextual"
      :class="{ active: current === 'HeaderFooter' }"
      @click="emit('update:current', 'HeaderFooter')"
    >
      Header &amp; Footer
    </button>
    <button
      v-if="inTable"
      type="button"
      class="tab contextual"
      :class="{ active: current === 'Table' }"
      @click="emit('update:current', 'Table')"
    >
      Table Design
    </button>
    <button
      v-if="inPicture"
      type="button"
      class="tab contextual picture"
      :class="{ active: current === 'Picture' }"
      @click="emit('update:current', 'Picture')"
    >
      Picture Format
    </button>
    <span class="spacer" />
    <button type="button" class="share" @click="emit('share')">
      <FluentIcon name="share" :size="14" />
      Share
    </button>
    <button
      type="button"
      class="collapse"
      :title="collapsed ? 'Always show Ribbon' : 'Collapse the Ribbon (Ctrl+F1)'"
      @click="emit('collapse')"
    >{{ collapsed ? '⌄' : '⌃' }}</button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  align-items: stretch;
  flex-shrink: 0;
  width: 100%;
  height: 29px;
  padding-left: 4px;
  background: #2b579a;
  color: #fff;
}

.tab {
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: #fff;
  font: 14.67px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.tab:hover {
  background: #3a6db5;
}

.tab.file {
  font-weight: 400;
}

.tab.active {
  box-shadow: inset 0 -3px 0 #fff;
  font-weight: 400;
}

.tab.contextual.picture.active {
  box-shadow: inset 0 -3px 0 #c239b3;
}

.spacer {
  flex: 1;
}

.share,
.collapse {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 3px 6px 3px 0;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: #3a6db5;
  color: #fff;
  font: 600 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.collapse {
  min-width: 28px;
  padding: 0;
  justify-content: center;
}
</style>
