<script setup>
/** Classic Word modal dialog frame: title bar with ?/×, body, OK/Cancel footer. */
const props = defineProps({
  title: { type: String, required: true },
  width: { type: [Number, String], default: 420 },
  okText: { type: String, default: 'OK' },
  cancelText: { type: String, default: 'Cancel' },
  okDisabled: { type: Boolean, default: false },
  hideFooter: { type: Boolean, default: false }
})

const emit = defineEmits(['ok', 'cancel'])

function onKey(event) {
  if (event.key === 'Escape') emit('cancel')
  if (event.key === 'Enter' && !props.okDisabled && event.target?.tagName !== 'TEXTAREA') {
    event.preventDefault()
    emit('ok')
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="wd-overlay" @mousedown.self="emit('cancel')" @keydown="onKey">
      <section class="wd" role="dialog" :aria-label="title" :style="{ width: typeof width === 'number' ? `${width}px` : width }">
        <header class="wd-title">
          <span>{{ title }}</span>
          <span class="wd-actions">
            <button type="button" class="wd-x" title="Help">?</button>
            <button type="button" class="wd-x" title="Close" @click="emit('cancel')">✕</button>
          </span>
        </header>
        <div class="wd-body">
          <slot />
        </div>
        <footer v-if="!hideFooter" class="wd-footer">
          <slot name="footer-left" />
          <span class="wd-spacer" />
          <slot name="footer">
            <button type="button" class="wd-btn primary" :disabled="okDisabled" @click="emit('ok')">{{ okText }}</button>
            <button type="button" class="wd-btn" @click="emit('cancel')">{{ cancelText }}</button>
          </slot>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style>
.wd-overlay {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.18);
}

.wd {
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 24px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #8a8886;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #242424;
}

.wd-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  padding: 0 4px 0 12px;
  font-size: 12px;
  border-bottom: 1px solid #edebe9;
}

.wd-actions {
  display: flex;
}

.wd-x {
  width: 30px;
  height: 28px;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-size: 12px;
  color: #424242;
}

.wd-x:hover {
  background: #e81123;
  color: #fff;
}

.wd-x:first-child:hover {
  background: #edebe9;
  color: #242424;
}

.wd-body {
  padding: 12px 14px;
  overflow: auto;
}

.wd-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px 12px;
}

.wd-spacer {
  flex: 1;
}

.wd-btn {
  min-width: 76px;
  height: 24px;
  padding: 0 10px;
  border: 1px solid #adadad;
  background: #e1e1e1;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.wd-btn:hover:not(:disabled) {
  background: #e5f1fb;
  border-color: #0078d7;
}

.wd-btn.primary {
  border-color: #0078d7;
}

.wd-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.wd label {
  font-size: 12px;
}

.wd input[type='text'],
.wd input[type='number'],
.wd input[type='url'],
.wd input[type='email'],
.wd input:not([type]),
.wd select,
.wd textarea {
  height: 24px;
  padding: 0 6px;
  border: 1px solid #7a7a7a;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  background: #fff;
}

.wd textarea {
  height: auto;
  padding: 4px 6px;
  resize: vertical;
}

.wd input:focus,
.wd select:focus,
.wd textarea:focus {
  outline: none;
  border-color: #0078d7;
}

.wd .wd-list {
  border: 1px solid #7a7a7a;
  overflow: auto;
  background: #fff;
}

.wd .wd-list > button {
  display: block;
  width: 100%;
  padding: 2px 6px;
  border: 0;
  background: transparent;
  text-align: left;
  font: 12px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.wd .wd-list > button:hover {
  background: #e5f1fb;
}

.wd .wd-list > button.on {
  background: #0078d7;
  color: #fff;
}

.wd fieldset {
  margin: 0;
  padding: 6px 10px 10px;
  border: 1px solid #d6d6d6;
}

.wd legend {
  padding: 0 4px;
}
</style>
