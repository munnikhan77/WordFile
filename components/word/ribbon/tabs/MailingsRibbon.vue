<script setup>
const props = defineProps({
  editor: { type: Object, default: null },
  mergePreview: { type: Boolean, default: false }
})

const emit = defineEmits(['update:mergePreview', 'finish-merge'])

const mail = useMailMerge()
const { recipients, index, current, editList, importCsv, next, prev, applyFields } = mail

function insertField(name) {
  if (!props.editor) return
  const rec = current.value
  const value = props.mergePreview ? rec[name] || name : `«${name}»`
  props.editor.chain().focus().insertContent(String(value).replace(/\n/g, '<br>')).run()
}

function envelopes() {
  const delivery = window.prompt('Delivery address', current.value.Address_Block)
  if (delivery == null) return
  const ret = window.prompt('Return address (optional)', '')
  const html = `<p style="font-size:10pt">${(ret || '').replace(/\n/g, '<br>')}</p>
<p style="margin-top:2in;margin-left:3in">${delivery.replace(/\n/g, '<br>')}</p>`
  props.editor?.chain().focus().insertContent(html).run()
}

function labels() {
  if (!props.editor) return
  const rows = 5
  const cols = 2
  let html = '<table class="table-list">'
  for (let r = 0; r < rows; r += 1) {
    html += '<tr>'
    for (let c = 0; c < cols; c += 1) {
      html += '<td style="height:1.2in;vertical-align:top;padding:8px">«First_Name» «Last_Name»<br>«Address_Block»</td>'
    }
    html += '</tr>'
  }
  html += '</table>'
  props.editor.chain().focus().insertContent(html).run()
}

function finish() {
  emit('finish-merge')
}
</script>

<template>
  <div class="mail">
    <RibbonGroup label="Create">
      <RibbonButton icon="envelope" label="Envelopes" large @click="envelopes" />
      <RibbonButton icon="labels" label="Labels" large @click="labels" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Start Mail Merge">
      <RibbonMenu icon="mailMerge" label="Start Mail Merge" large>
        <RibbonMenuItem text="Letters" @click="insertField('Greeting_Line')" />
        <RibbonMenuItem text="Email Messages" @click="insertField('First_Name')" />
        <RibbonMenuItem text="Envelopes" @click="envelopes" />
        <RibbonMenuItem text="Labels" @click="labels" />
        <RibbonMenuItem text="Directory" @click="insertField('Last_Name')" />
      </RibbonMenu>
      <RibbonMenu icon="recipients" label="Select Recipients" large>
        <RibbonMenuItem :text="`Use existing list (${recipients.length} people)`" @click="editList" />
        <RibbonMenuItem text="Type a New List..." @click="editList" />
        <RibbonMenuItem text="Import CSV..." @click="importCsv" />
      </RibbonMenu>
      <RibbonButton icon="person" label="Edit Recipient List" large @click="editList" />
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Write & Insert Fields">
      <div class="grid">
        <RibbonButton icon="highlight" label="Highlight Merge Fields" @click="emit('update:mergePreview', false)" />
        <RibbonButton icon="person" label="Address Block" @click="insertField('Address_Block')" />
        <RibbonButton icon="comment" label="Greeting Line" @click="insertField('Greeting_Line')" />
        <RibbonMenu icon="addText" label="Insert Merge Field">
          <RibbonMenuItem text="First_Name" @click="insertField('First_Name')" />
          <RibbonMenuItem text="Last_Name" @click="insertField('Last_Name')" />
          <RibbonMenuItem text="Address_Block" @click="insertField('Address_Block')" />
          <RibbonMenuItem text="Greeting_Line" @click="insertField('Greeting_Line')" />
        </RibbonMenu>
        <RibbonButton icon="matchFields" label="Match Fields" @click="window.alert('Fields: First_Name, Last_Name, Address_Block, Greeting_Line')" />
        <RibbonButton icon="labels" label="Update Labels" @click="labels" />
      </div>
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Preview Results">
      <RibbonButton icon="preview" label="Preview Results" large :active="mergePreview" @click="emit('update:mergePreview', !mergePreview)" />
      <div class="nav">
        <RibbonButton icon="back" title="Previous" @click="prev" />
        <span class="rec">{{ index + 1 }} / {{ recipients.length }}</span>
        <RibbonButton icon="chevron" title="Next" @click="next" />
      </div>
    </RibbonGroup>
    <RibbonDivider />
    <RibbonGroup label="Finish">
      <RibbonButton icon="finish" label="Finish & Merge" large @click="finish" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.mail {
  display: flex;
  align-items: stretch;
  height: 100%;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
}

.nav {
  display: flex;
  align-items: center;
  gap: 4px;
}

.rec {
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  min-width: 40px;
  text-align: center;
}
</style>
