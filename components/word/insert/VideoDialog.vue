<script setup>
import { videoEmbedSrc } from '~/utils/tiptap'

/** Word Insert › Online Videos: paste a link or embed code. */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const value = ref('')
const src = computed(() => videoEmbedSrc(value.value))

function ok() {
  if (!src.value || !props.editor) return
  props.editor.chain().focus().insertOnlineVideo({ src: src.value }).run()
  emit('close')
}
</script>

<template>
  <WordDialog title="Insert a video" :width="520" ok-text="Insert" :ok-disabled="!src" @ok="ok" @cancel="emit('close')">
    <label>Enter the address of the online video or embed code:</label>
    <input v-model="value" type="text" class="full" placeholder="https://www.youtube.com/watch?v=…" autofocus />
    <p class="hint">Supported: YouTube, Vimeo and other sites that provide an embed link.</p>
    <div v-if="src" class="preview">
      <iframe :src="src" width="100%" height="220" frameborder="0" allowfullscreen />
    </div>
    <p v-else-if="value.trim()" class="err">We can't find the video. Check the address and try again.</p>
  </WordDialog>
</template>

<style scoped>
.full {
  width: 100%;
  margin-top: 6px;
  height: 28px !important;
}

.hint {
  color: #616161;
}

.err {
  color: #a4262c;
}

.preview {
  border: 1px solid #e1e1e1;
}
</style>
