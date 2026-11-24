<script setup>
defineProps({
  section: { type: String, required: true },
  title: { type: String, required: true },
  wordCount: { type: Number, default: 0 },
  lastSaved: { type: Number, default: null },
  pageSize: { type: String, required: true },
  documents: { type: Array, default: () => [] },
  savedOnce: { type: Boolean, default: false },
  fileName: { type: String, default: 'Document1.docx' },
  autoRecoverAt: { type: Number, default: null },
  pageCount: { type: Number, default: 1 },
  author: { type: String, default: 'Author' },
  readOnly: { type: Boolean, default: false }
})

const emit = defineEmits([
  'close',
  'select',
  'save',
  'save-as',
  'browse',
  'close-doc',
  'create',
  'open',
  'remove',
  'print',
  'export-word',
  'export-html',
  'export-json',
  'export-pdf',
  'export-rtf',
  'export-odt',
  'export-xlsx',
  'export-txt',
  'export-mhtml',
  'export-xml',
  'open-file',
  'home',
  'share',
  'recover',
  'mark-final'
])
</script>

<template>
  <div class="backstage">
    <FileSidebar
      :current="section"
      @select="emit('select', $event)"
      @save="emit('save')"
      @close="emit('close')"
      @close-doc="emit('close-doc')"
      @home="emit('home')"
      @share="emit('share')"
    />
    <main class="main">
      <InfoView
        v-if="section === 'info'"
        :title="title"
        :word-count="wordCount"
        :last-saved="lastSaved"
        :page-size="pageSize"
        :saved-once="savedOnce"
        :file-name="fileName"
        :auto-recover-at="autoRecoverAt"
        :page-count="pageCount"
        :author="author"
        :read-only="readOnly"
        @recover="emit('recover')"
        @share="emit('share')"
        @mark-final="emit('mark-final')"
      />
      <NewView v-else-if="section === 'new'" @create="emit('create', $event)" />
      <OpenView
        v-else-if="section === 'open'"
        :documents="documents"
        @open="emit('open', $event)"
        @remove="emit('remove', $event)"
        @browse="emit('open-file')"
      />
      <SaveAsView
        v-else-if="section === 'saveas'"
        :title="title"
        @computer="emit('save-as')"
        @browse="emit('browse')"
      />
      <PrintView v-else-if="section === 'print'" :title="title" @print="emit('print')" />
      <ExportView
        v-else-if="section === 'export'"
        @word="emit('export-word')"
        @html="emit('export-html')"
        @json="emit('export-json')"
        @pdf="emit('export-pdf')"
        @rtf="emit('export-rtf')"
        @odt="emit('export-odt')"
        @xlsx="emit('export-xlsx')"
        @txt="emit('export-txt')"
        @mhtml="emit('export-mhtml')"
        @xml="emit('export-xml')"
      />
      <section v-else-if="section === 'account'" class="extra">
        <h2>Account</h2>
        <p>WordFile is running on this computer. Files save as .docx to This PC.</p>
      </section>
      <section v-else-if="section === 'options'" class="extra">
        <h2>Word Options</h2>
        <p>Print Layout, Calibri 11 pt, Letter, and Normal margins are the defaults — the same starting point as Microsoft Word.</p>
      </section>
    </main>
  </div>
</template>

<style scoped>
.backstage {
  position: absolute;
  inset: 0;
  z-index: 50; /* above the ribbon (40), below Save As / prompts (70+) */
  display: flex;
  width: 100%;
  background: #fff;
}

.main {
  flex: 1;
  min-width: 0;
  width: 100%;
  padding: 36px 48px;
  overflow: auto;
}

.extra h2 {
  margin: 0 0 12px;
  font: 28px 'Segoe UI', 'Source Sans 3', sans-serif;
  font-weight: 300;
}

.extra p {
  max-width: 520px;
  font: 14px 'Segoe UI', 'Source Sans 3', sans-serif;
  color: #323130;
  line-height: 1.5;
}
</style>
