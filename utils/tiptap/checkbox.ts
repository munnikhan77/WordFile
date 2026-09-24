import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    checkbox: {
      insertCheckbox: (checked?: boolean) => ReturnType
      toggleCheckbox: () => ReturnType
    }
  }
}

/**
 * Word Developer / GFG checkbox content control (lightweight).
 * Click toggles checked state in the document.
 */
export const Checkbox = Node.create({
  name: 'checkbox',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      checked: {
        default: false,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-checked') === 'true',
        renderHTML: (attrs) => ({ 'data-checked': attrs.checked ? 'true' : 'false' })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-checkbox]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const checked = HTMLAttributes['data-checked'] === 'true'
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-checkbox': '',
        class: `word-checkbox${checked ? ' checked' : ''}`,
        contenteditable: 'false'
      }),
      checked ? '☑' : '☐'
    ]
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      let current = node
      const dom = document.createElement('span')
      dom.className = 'word-checkbox'
      dom.setAttribute('data-checkbox', '')
      dom.contentEditable = 'false'
      const paint = () => {
        const on = Boolean(current.attrs.checked)
        dom.textContent = on ? '☑' : '☐'
        dom.classList.toggle('checked', on)
        dom.setAttribute('data-checked', on ? 'true' : 'false')
        dom.title = on ? 'Checked' : 'Unchecked'
      }
      paint()
      dom.addEventListener('mousedown', (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (typeof getPos !== 'function') return
        const pos = getPos()
        if (typeof pos !== 'number') return
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, { checked: !current.attrs.checked })
            return true
          })
          .run()
      })
      return {
        dom,
        update: (updated) => {
          if (updated.type.name !== 'checkbox') return false
          current = updated
          paint()
          return true
        }
      }
    }
  },

  addCommands() {
    return {
      insertCheckbox:
        (checked = false) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { checked } }),
      toggleCheckbox:
        () =>
        ({ state, dispatch }) => {
          const { from, to } = state.selection
          let found: number | null = null
          state.doc.nodesBetween(from, to, (n, pos) => {
            if (n.type.name === 'checkbox') found = pos
          })
          if (found == null) return false
          if (dispatch) {
            const n = state.doc.nodeAt(found)
            if (!n) return false
            dispatch(state.tr.setNodeMarkup(found, undefined, { checked: !n.attrs.checked }))
          }
          return true
        }
    }
  }
})
