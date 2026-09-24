import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    signatureLine: {
      insertSignatureLine: (attrs?: { signer?: string; title?: string; showDate?: boolean }) => ReturnType
    }
  }
}

/** Signature line content control (GFG insert signature — not digital cert). */
export const SignatureLine = Node.create({
  name: 'signatureLine',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      signer: {
        default: 'Signer name',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-signer') || 'Signer name',
        renderHTML: (attrs) => ({ 'data-signer': attrs.signer })
      },
      title: {
        default: 'Title',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-title') || 'Title',
        renderHTML: (attrs) => ({ 'data-title': attrs.title })
      },
      showDate: {
        default: true,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-show-date') !== 'false',
        renderHTML: (attrs) => ({ 'data-show-date': attrs.showDate ? 'true' : 'false' })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-signature-line]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const kids: any[] = [
      ['div', { class: 'sig-rule' }, ''],
      ['div', { class: 'sig-name' }, node.attrs.signer || 'Signer name'],
      ['div', { class: 'sig-title' }, node.attrs.title || 'Title']
    ]
    if (node.attrs.showDate) kids.push(['div', { class: 'sig-date' }, 'Date'])
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-signature-line': '',
        class: 'word-signature-line',
        contenteditable: 'false'
      }),
      ...kids
    ]
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      let current = node
      const dom = document.createElement('div')
      dom.className = 'word-signature-line'
      dom.setAttribute('data-signature-line', '')
      dom.contentEditable = 'false'
      const paint = () => {
        dom.innerHTML = ''
        const rule = document.createElement('div')
        rule.className = 'sig-rule'
        const name = document.createElement('div')
        name.className = 'sig-name'
        name.textContent = current.attrs.signer || 'Signer name'
        const title = document.createElement('div')
        title.className = 'sig-title'
        title.textContent = current.attrs.title || 'Title'
        dom.append(rule, name, title)
        if (current.attrs.showDate) {
          const date = document.createElement('div')
          date.className = 'sig-date'
          date.textContent = 'Date'
          dom.append(date)
        }
      }
      paint()
      dom.addEventListener('dblclick', (e) => {
        e.preventDefault()
        if (typeof getPos !== 'function') return
        const pos = getPos()
        if (typeof pos !== 'number') return
        const signer = window.prompt('Signer name', String(current.attrs.signer || ''))
        if (signer == null) return
        const title = window.prompt('Title', String(current.attrs.title || ''))
        if (title == null) return
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, { ...current.attrs, signer, title })
            return true
          })
          .run()
      })
      return {
        dom,
        update: (updated) => {
          if (updated.type.name !== 'signatureLine') return false
          current = updated
          paint()
          return true
        }
      }
    }
  },

  addCommands() {
    return {
      insertSignatureLine:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              signer: attrs.signer || 'Signer name',
              title: attrs.title || 'Title',
              showDate: attrs.showDate !== false
            }
          })
    }
  }
})
