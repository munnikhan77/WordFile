<script setup>
const props = defineProps({
  editor: { type: Object, default: null }
})

const designMode = ref(false)

function run(command) {
  if (!props.editor) return
  command(props.editor.chain().focus())
}

function toggleDesign() {
  designMode.value = !designMode.value
  window.alert(
    designMode.value
      ? 'Design Mode on — click controls to edit properties.'
      : 'Design Mode off — form controls behave for filling.'
  )
}

function restrictForm() {
  if (!props.editor) return
  const editable = props.editor.isEditable
  props.editor.setEditable(!editable)
  window.alert(
    editable
      ? 'Form protected — document locked except content controls (click controls to fill).'
      : 'Protection removed — full editing restored.'
  )
}
</script>

<template>
  <div class="dev">
    <RibbonGroup label="Controls">
      <RibbonButton icon="textbox" label="Rich Text" large title="Plain Text Content Control" @click="run((c) => c.insertFormField().run())" />
      <RibbonButton icon="checkbox" label="Check Box" large @click="run((c) => c.insertCheckbox(false).run())" />
      <RibbonButton icon="chevron" label="Drop-Down List" large @click="run((c) => c.insertDropDownField().run())" />
      <RibbonButton icon="date" label="Date Picker" large @click="run((c) => c.insertContent(new Date().toLocaleDateString()).run())" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Protect">
      <RibbonButton icon="pen" label="Design Mode" large :active="designMode" @click="toggleDesign" />
      <RibbonButton icon="options" label="Restrict Editing" large @click="restrictForm" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.dev {
  display: flex;
  align-items: stretch;
  height: 100%;
}
</style>
