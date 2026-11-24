<script setup>
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Document1' }
})

const emit = defineEmits(['save', 'discard', 'cancel'])
</script>

<template>
  <div v-if="open" class="overlay">
    <section class="dialog" role="alertdialog">
      <div class="icon">
        <img src="/word-icon.svg" width="32" height="32" alt="" />
      </div>
      <div class="copy">
        <h2>Microsoft Word</h2>
        <p>Want to save your changes to {{ title }}?</p>
      </div>
      <footer>
        <button type="button" class="primary" @click="emit('save')">Save</button>
        <button type="button" @click="emit('discard')">Don't Save</button>
        <button type="button" @click="emit('cancel')">Cancel</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.35);
}

.dialog {
  width: min(420px, 92vw);
  padding: 18px 18px 14px;
  background: #fff;
  border: 1px solid #8a8886;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
}

.icon {
  margin-bottom: 8px;
}

h2 {
  margin: 0 0 8px;
  font: 16px 'Segoe UI', 'Source Sans 3', sans-serif;
}

p {
  margin: 0;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}

footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}

button {
  min-width: 88px;
  height: 28px;
  border: 1px solid #8a8886;
  background: #fff;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.primary {
  background: #185abd;
  border-color: #185abd;
  color: #fff;
}
</style>
