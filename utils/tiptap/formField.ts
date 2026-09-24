import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    formField: {
      insertFormField: (attrs?: { placeholder?: string; value?: string }) => ReturnType
    }
  }
}

/** Fillable plain-text content control (GFG fillable form). */
export const FormField = Node.create({
  name: 'formField',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      placeholder: {
        default: 'Click or tap here to enter text.',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-placeholder') || 'Click or tap here to enter text.',
        renderHTML: (attrs) => ({ 'data-placeholder': attrs.placeholder })
      },
      value: {
        default: '',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-value') || '',
        renderHTML: (attrs) => ({ 'data-value': attrs.value || '' })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-form-field]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const value = HTMLAttributes['data-value'] || ''
    const placeholder = HTMLAttributes['data-placeholder'] || ''
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-form-field': '',
        class: 'word-form-field'
      }),
      value || placeholder
    ]
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      let current = node
      const dom = document.createElement('span')
      dom.className = 'word-form-field'
      dom.setAttribute('data-form-field', '')
      dom.contentEditable = 'false'

      const paint = () => {
        const value = String(current.attrs.value || '')
        const placeholder = String(current.attrs.placeholder || '')
        dom.textContent = value || placeholder
        dom.classList.toggle('empty', !value)
        dom.setAttribute('data-value', value)
        dom.title = 'Form field — click to edit'
      }
      paint()

      dom.addEventListener('mousedown', (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (typeof getPos !== 'function') return
        const pos = getPos()
        if (typeof pos !== 'number') return
        const next = window.prompt('Form field text:', String(current.attrs.value || ''))
        if (next == null) return
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, {
              ...current.attrs,
              value: next
            })
            return true
          })
          .run()
      })

      return {
        dom,
        update: (updated) => {
          if (updated.type.name !== 'formField') return false
          current = updated
          paint()
          return true
        }
      }
    }
  },

  addCommands() {
    return {
      insertFormField:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              placeholder: attrs.placeholder || 'Click or tap here to enter text.',
              value: attrs.value || ''
            }
          })
    }
  }
})
