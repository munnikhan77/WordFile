import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    dropDownField: {
      insertDropDownField: (attrs?: { options?: string[]; value?: string }) => ReturnType
    }
  }
}

/** Dropdown content control (GFG Developer / fillable form). */
export const DropDownField = Node.create({
  name: 'dropDownField',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      options: {
        default: ['Choose an item.', 'Option 1', 'Option 2', 'Option 3'],
        parseHTML: (el) => {
          const raw = (el as HTMLElement).getAttribute('data-options')
          if (!raw) return ['Choose an item.', 'Option 1', 'Option 2', 'Option 3']
          try {
            return JSON.parse(raw)
          } catch {
            return raw.split('|')
          }
        },
        renderHTML: (attrs) => ({ 'data-options': JSON.stringify(attrs.options || []) })
      },
      value: {
        default: 'Choose an item.',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-value') || 'Choose an item.',
        renderHTML: (attrs) => ({ 'data-value': attrs.value })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-dropdown-field]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-dropdown-field': '',
        class: 'word-dropdown-field'
      }),
      HTMLAttributes['data-value'] || 'Choose an item.'
    ]
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      let current = node
      const dom = document.createElement('span')
      dom.className = 'word-dropdown-field'
      dom.setAttribute('data-dropdown-field', '')
      dom.contentEditable = 'false'
      const paint = () => {
        dom.textContent = String(current.attrs.value || 'Choose an item.') + ' ▾'
        dom.title = 'Dropdown — click to choose'
      }
      paint()
      dom.addEventListener('mousedown', (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (typeof getPos !== 'function') return
        const pos = getPos()
        if (typeof pos !== 'number') return
        const options: string[] = current.attrs.options || []
        const pick = window.prompt(`Choose:\n${options.map((o, i) => `${i + 1}. ${o}`).join('\n')}\n\nEnter number:`, '1')
        if (pick == null) return
        const idx = Math.max(0, Math.min(options.length - 1, Number(pick) - 1))
        const value = options[idx] || options[0]
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, { ...current.attrs, value })
            return true
          })
          .run()
      })
      return {
        dom,
        update: (updated) => {
          if (updated.type.name !== 'dropDownField') return false
          current = updated
          paint()
          return true
        }
      }
    }
  },

  addCommands() {
    return {
      insertDropDownField:
        (attrs = {}) =>
        ({ commands }) => {
          const options = attrs.options || ['Choose an item.', 'Option 1', 'Option 2', 'Option 3']
          return commands.insertContent({
            type: this.name,
            attrs: { options, value: attrs.value || options[0] }
          })
        }
    }
  }
})
