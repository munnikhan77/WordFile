import { mergeAttributes, Node } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pageBreak: {
      setPageBreak: () => ReturnType
    }
  }
}

/**
 * Hard page break (Ctrl+Enter) — GFG / Word Insert → Pages → Page Break.
 * Following content starts at the top of the next page (below the top margin).
 * @see https://www.geeksforgeeks.org/ms-word/how-to-insert-page-breaks-in-microsoft-word/
 */
export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-page-break': '',
        class: 'page-break'
      })
    ]
  },

  addNodeView() {
    // Pagination (pageGaps) pushes the following content to the next page;
    // the break itself is just the dotted "Page Break" marker line.
    return () => {
      const dom = document.createElement('div')
      dom.className = 'page-break'
      dom.setAttribute('data-page-break', '')
      dom.contentEditable = 'false'
      dom.setAttribute('aria-label', 'Page break')
      const label = document.createElement('span')
      label.className = 'page-break-label'
      label.textContent = 'Page Break'
      dom.appendChild(label)
      return { dom, ignoreMutation: () => true }
    }
  },

  addCommands() {
    return {
      // Word: split the paragraph at the caret; the rest starts the next page
      setPageBreak:
        () =>
        ({ tr, state, dispatch, commands }) => {
          const type = state.schema.nodes[this.name]
          const $from = state.selection.$from
          if (!$from.parent.isTextblock || $from.depth !== 1) {
            return commands.insertContent([{ type: this.name }, { type: 'paragraph' }])
          }
          if (!dispatch) return true
          tr.deleteSelection()
          const $pos = tr.selection.$from
          if ($pos.parentOffset === 0) {
            tr.insert($pos.before(), type.create())
          } else {
            const at = $pos.pos
            const atEnd = $pos.parentOffset === $pos.parent.content.size
            tr.split(at, 1, atEnd ? [{ type: state.schema.nodes.paragraph }] : undefined)
            tr.insert(at + 1, type.create())
          }
          tr.scrollIntoView()
          return true
        }
    }
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Enter': () => this.editor.commands.setPageBreak()
    }
  }
})
