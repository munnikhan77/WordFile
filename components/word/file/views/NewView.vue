<script setup>
import { TEMPLATES } from '~/composables/useWordFiles'

const emit = defineEmits(['create'])
</script>

<template>
  <section class="new">
    <h2>New</h2>
    <div class="grid">
      <button
        v-for="template in TEMPLATES"
        :key="template.id"
        type="button"
        class="card"
        @click="emit('create', template)"
      >
        <span class="preview">{{ template.name[0] }}</span>
        <strong>{{ template.name }}</strong>
        <small>{{ template.description }}</small>
      </button>
    </div>
  </section>
</template>

<style scoped>
.new h2 {
  margin: 0 0 24px;
  font: 28px 'Segoe UI', 'Source Sans 3', sans-serif;
  font-weight: 300;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border: 1px solid #c8c6c4;
  background: #fff;
  text-align: left;
  cursor: pointer;
}

.card:hover {
  border-color: #185abd;
}

.preview {
  height: 120px;
  display: grid;
  place-items: center;
  background: #f3f2f1;
  color: #185abd;
  font: 48px Calibri, Carlito, sans-serif;
}

strong,
small {
  font-family: 'Segoe UI', 'Source Sans 3', sans-serif;
}

small {
  color: #616161;
}
</style>
