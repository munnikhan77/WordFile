<script setup>
defineProps({
  title: { type: String, default: 'Document1' }
})

const emit = defineEmits(['browse', 'computer'])
</script>

<template>
  <section class="saveas">
    <h2>Save As</h2>
    <p class="lead">Save a copy of this document to this computer. After the first save, Ctrl+S updates the same file — like Word. The .docx format keeps page layout, tables and images when someone else opens it.</p>
    <div class="places">
      <button type="button" class="place" @click="emit('computer')">
        <FluentIcon name="computer" :size="28" />
        <span>
          <strong>This PC</strong>
          <small>Save {{ title }} as a Word .docx file</small>
        </span>
      </button>
      <button type="button" class="place" @click="emit('browse')">
        <FluentIcon name="folder" :size="28" />
        <span>
          <strong>Browse</strong>
          <small>Choose a folder and file name</small>
        </span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.saveas h2 {
  margin: 0 0 8px;
  font: 28px 'Segoe UI', 'Source Sans 3', sans-serif;
  font-weight: 300;
}

.lead {
  max-width: 520px;
  margin: 0 0 24px;
  color: #616161;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.places {
  display: grid;
  gap: 10px;
  max-width: 480px;
}

.place {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border: 1px solid #c8c6c4;
  background: #fff;
  text-align: left;
  cursor: pointer;
}

.place:hover {
  border-color: #185abd;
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
