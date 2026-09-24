<script setup>
/** Word Signature Setup dialog (Insert › Signature Line › Microsoft Office Signature Line). */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const signer = ref('')
const title = ref('')
const email = ref('')
const instructions = ref('Before signing this document, verify that the content you are signing is correct.')
const allowComments = ref(false)
const showDate = ref(true)

function ok() {
  props.editor
    ?.chain()
    .focus()
    .insertSignatureLine({
      signer: signer.value || ' ',
      title: [title.value, email.value].filter(Boolean).join(' · ') || ' ',
      showDate: showDate.value
    })
    .run()
  emit('close')
}
</script>

<template>
  <WordDialog title="Signature Setup" :width="400" @ok="ok" @cancel="emit('close')">
    <div class="form">
      <label>Suggested signer (for example, John Doe):</label>
      <input v-model="signer" type="text" autofocus />
      <label>Suggested signer's title (for example, Manager):</label>
      <input v-model="title" type="text" />
      <label>Suggested signer's e-mail address:</label>
      <input v-model="email" type="text" />
      <label>Instructions to the signer:</label>
      <textarea v-model="instructions" rows="3" />
      <label class="check"><input v-model="allowComments" type="checkbox" /> Allow the signer to add comments in the Sign dialog</label>
      <label class="check"><input v-model="showDate" type="checkbox" /> Show sign date in signature line</label>
    </div>
  </WordDialog>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form input[type='text'],
.form textarea {
  width: 100%;
  margin-bottom: 6px;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
