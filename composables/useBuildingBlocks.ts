import { DOMSerializer } from '@tiptap/pm/model'

const KEY = 'wordfile.building-blocks.v1'

export type BuildingBlock = {
  id: string
  name: string
  html: string
  createdAt: number
}

function load(): BuildingBlock[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function save(blocks: BuildingBlock[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(KEY, JSON.stringify(blocks))
}

const BUILTINS: BuildingBlock[] = [
  {
    id: 'builtin-date',
    name: 'Current Date',
    html: '',
    createdAt: 0
  },
  {
    id: 'builtin-closing',
    name: 'Closing',
    html: '<p>Sincerely,</p><p></p><p>Your Name</p>',
    createdAt: 0
  },
  {
    id: 'builtin-confidential',
    name: 'Confidential banner',
    html: '<p style="text-align:center;color:#a4262c;font-weight:700">CONFIDENTIAL</p>',
    createdAt: 0
  }
]

/** Quick Parts / AutoText building blocks (GFG). */
export function useBuildingBlocks() {
  const blocks = ref<BuildingBlock[]>([])

  function refresh() {
    blocks.value = [...BUILTINS, ...load()]
  }

  function saveSelection(editor: any, givenName?: string) {
    if (!editor) return null
    const { from, to, empty } = editor.state.selection
    if (empty) {
      window.alert('Select text to save as a Quick Part.')
      return null
    }
    const name = givenName ?? window.prompt('Quick Part name', 'My Quick Part')
    if (!name?.trim()) return null
    // Keep formatting: serialize the selected slice to HTML
    const slice = editor.state.doc.slice(from, to)
    const fragment = DOMSerializer.fromSchema(editor.schema).serializeFragment(slice.content)
    const box = document.createElement('div')
    box.appendChild(fragment)
    const html = box.innerHTML || `<p>${editor.state.doc.textBetween(from, to, '\n')}</p>`
    const item: BuildingBlock = {
      id: `bb-${Date.now()}`,
      name: name.trim(),
      html,
      createdAt: Date.now()
    }
    const next = [...load(), item]
    save(next)
    refresh()
    return item
  }

  function insert(editor: any, block: BuildingBlock) {
    if (!editor) return
    if (block.id === 'builtin-date') {
      const date = new Date().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
      editor.chain().focus().insertContent(date).run()
      return
    }
    editor.chain().focus().insertContent(block.html).run()
  }

  function remove(id: string) {
    if (id.startsWith('builtin-')) return
    save(load().filter((b) => b.id !== id))
    refresh()
  }

  if (import.meta.client) refresh()

  return { blocks, refresh, saveSelection, insert, remove }
}
