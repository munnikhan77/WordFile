<script setup>
const props = defineProps({
  query: { type: String, default: '' },
  replacement: { type: String, default: '' },
  showReplace: { type: Boolean, default: false },
  matchCase: { type: Boolean, default: false },
  wholeWord: { type: Boolean, default: false }
})

const emit = defineEmits([
  'update:query',
  'update:replacement',
  'update:showReplace',
  'update:matchCase',
  'update:wholeWord',
  'next',
  'prev',
  'replace',
  'replace-all',
  'close'
])
</script>

<template>
  <div class="bar">
    <FluentIcon name="find" :size="14" />
    <input
      class="field"
      :value="query"
      placeholder="Find"
      autofocus
      @input="emit('update:query', $event.target.value)"
      @keydown.enter.exact="emit('next')"
      @keydown.enter.shift="emit('prev')"
      @keydown.esc="emit('close')"
    />
    <label class="opt" title="Match case">
      <input type="checkbox" :checked="matchCase" @change="emit('update:matchCase', $event.target.checked)" />
      Aa
    </label>
    <label class="opt" title="Find whole words only">
      <input type="checkbox" :checked="wholeWord" @change="emit('update:wholeWord', $event.target.checked)" />
      Word
    </label>
    <RibbonButton icon="chevron" title="Previous" @click="emit('prev')" />
    <RibbonButton label="Find Next" @click="emit('next')" />
    <RibbonButton
      :label="showReplace ? 'Hide Replace' : 'Replace'"
      @click="emit('update:showReplace', !showReplace)"
    />
    <template v-if="showReplace">
      <input
        class="field"
        :value="replacement"
        placeholder="Replace with"
        @input="emit('update:replacement', $event.target.value)"
        @keydown.enter="emit('replace')"
      />
      <RibbonButton label="Replace" @click="emit('replace')" />
      <RibbonButton label="Replace All" @click="emit('replace-all')" />
    </template>
    <RibbonButton icon="close" title="Close" @click="emit('close')" />
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: #fff;
  border-bottom: 1px solid #c8c6c4;
}

.field {
  height: 24px;
  width: 180px;
  padding: 0 8px;
  border: 1px solid #8a8886;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.opt {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font: 11px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
  user-select: none;
  white-space: nowrap;
}
</style>
