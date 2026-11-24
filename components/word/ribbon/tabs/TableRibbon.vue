<script setup>
const props = defineProps({
  editor: { type: Object, default: null }
})

function run(command) {
  if (!props.editor) return
  command(props.editor.chain().focus())
}

/** Sort table rows by first column A→Z (GFG Sort Table). */
function sortTableRows(descending = false) {
  if (!props.editor) return
  const { state } = props.editor
  const { $from } = state.selection
  let tablePos = null
  let tableNode = null
  for (let d = $from.depth; d > 0; d -= 1) {
    const n = $from.node(d)
    if (n.type.name === 'table') {
      tableNode = n
      tablePos = $from.before(d)
      break
    }
  }
  if (!tableNode || tablePos == null) return

  const rows = []
  tableNode.forEach((row) => {
    if (row.type.name !== 'tableRow') return
    const first = row.firstChild
    const text = first ? first.textContent.trim() : ''
    rows.push({ row, text })
  })
  if (rows.length < 2) return

  const header = rows[0]
  const body = rows.slice(1)
  body.sort((a, b) => {
    const cmp = a.text.localeCompare(b.text, undefined, { sensitivity: 'base', numeric: true })
    return descending ? -cmp : cmp
  })
  const ordered = [header, ...body]

  const newTable = tableNode.type.create(
    tableNode.attrs,
    ordered.map((r) => r.row)
  )
  const tr = state.tr.replaceWith(tablePos, tablePos + tableNode.nodeSize, newTable)
  props.editor.view.dispatch(tr)
  props.editor.commands.focus()
}

function applyTableStyle(styleClass) {
  if (!props.editor) return
  props.editor.chain().focus().updateAttributes('table', { class: styleClass || null }).run()
}
</script>

<template>
  <div class="table">
    <RibbonGroup label="Rows & Columns">
      <RibbonButton icon="row" label="Insert Row" large @click="run((c) => c.addRowAfter().run())" />
      <RibbonButton icon="column" label="Insert Column" large @click="run((c) => c.addColumnAfter().run())" />
      <RibbonButton icon="close" label="Delete Row" large @click="run((c) => c.deleteRow().run())" />
      <RibbonButton icon="close" label="Delete Column" large @click="run((c) => c.deleteColumn().run())" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Merge">
      <RibbonButton icon="merge" label="Merge Cells" large @click="run((c) => c.mergeCells().run())" />
      <RibbonButton icon="split" label="Split Cell" large @click="run((c) => c.splitCell().run())" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Data">
      <RibbonButton icon="sort" label="Sort A to Z" large title="Sort" @click="sortTableRows(false)" />
      <RibbonButton icon="sort" label="Sort Z to A" large title="Sort Descending" @click="sortTableRows(true)" />
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Table Styles">
      <RibbonMenu icon="theme" label="Styles" large>
        <RibbonMenuItem text="Grid Table" @click="applyTableStyle('table-grid')" />
        <RibbonMenuItem text="List Table" @click="applyTableStyle('table-list')" />
        <RibbonMenuItem text="Banded Rows" @click="applyTableStyle('table-banded')" />
        <RibbonMenuItem text="Plain Table" @click="applyTableStyle('')" />
      </RibbonMenu>
    </RibbonGroup>

    <RibbonDivider />

    <RibbonGroup label="Table">
      <RibbonButton icon="close" label="Delete Table" large @click="run((c) => c.deleteTable().run())" />
    </RibbonGroup>
  </div>
</template>

<style scoped>
.table {
  display: flex;
  align-items: stretch;
  height: 100%;
}
</style>
