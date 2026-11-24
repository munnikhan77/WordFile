<script setup>
const emit = defineEmits(['word', 'html', 'json', 'pdf', 'rtf', 'odt', 'xlsx', 'txt', 'mhtml', 'xml'])
</script>

<template>
  <section class="export">
    <h2>Export</h2>
    <p class="lead">Choose a format (GFG File Formats in MS Word).</p>
    <div class="actions">
      <button type="button" @click="emit('word')">
        <FluentIcon name="file" :size="20" />
        Word Document (.docx)
      </button>
      <button type="button" @click="emit('pdf')">
        <FluentIcon name="print" :size="20" />
        PDF (.pdf)
      </button>
      <button type="button" @click="emit('rtf')">
        <FluentIcon name="file" :size="20" />
        Rich Text Format (.rtf)
      </button>
      <button type="button" @click="emit('odt')">
        <FluentIcon name="file" :size="20" />
        OpenDocument Text (.odt)
      </button>
      <button type="button" @click="emit('xlsx')">
        <FluentIcon name="file" :size="20" />
        Excel Workbook (.xlsx) — tables
      </button>
      <button type="button" @click="emit('html')">
        <FluentIcon name="download" :size="20" />
        Web Page (.html)
      </button>
      <button type="button" @click="emit('mhtml')">
        <FluentIcon name="download" :size="20" />
        Single File Web Page (.mhtml)
      </button>
      <button type="button" @click="emit('xml')">
        <FluentIcon name="file" :size="20" />
        Word XML (.xml)
      </button>
      <button type="button" @click="emit('txt')">
        <FluentIcon name="file" :size="20" />
        Plain Text (.txt)
      </button>
      <button type="button" @click="emit('json')">
        <FluentIcon name="save" :size="20" />
        WordFile backup (.json)
      </button>
    </div>
  </section>
</template>

<style scoped>
.export h2 {
  margin: 0 0 8px;
  font: 28px 'Segoe UI', 'Source Sans 3', sans-serif;
  font-weight: 300;
}

.lead {
  margin: 0 0 16px;
  color: #605e5c;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 420px;
}

button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #c8c6c4;
  background: #fff;
  text-align: left;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

button:hover {
  border-color: #185abd;
  background: #deecf9;
}
</style>
