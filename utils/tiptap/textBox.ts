import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textBox: {
      insertTextBox: (attrs?: { fill?: string; borderColor?: string }) => ReturnType
      setTextBoxFill: (fill: string | null) => ReturnType
    }
  }
}

/** Word Text Box with border + fill (GFG text box background). */
export const TextBox = Node.create({
  name: 'textBox',
  group: 'block',
  content: 'block+',
  defining: true,
  isolating: true,

  addAttributes() {
    return {
      fill: {
        default: '#ffffff',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-fill') || '#ffffff',
        renderHTML: (attrs) => ({ 'data-fill': attrs.fill || '#ffffff' })
      },
      borderColor: {
        default: '#000000',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-border-color') || '#000000',
        renderHTML: (attrs) => ({ 'data-border-color': attrs.borderColor || '#000000' })
      },
      borderWidth: {
        default: 1,
        parseHTML: (el) => Number((el as HTMLElement).getAttribute('data-border-width') || 1),
        renderHTML: (attrs) => ({ 'data-border-width': String(attrs.borderWidth ?? 1) })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-textbox]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const fill = HTMLAttributes['data-fill'] || '#ffffff'
    const borderColor = HTMLAttributes['data-border-color'] || '#000000'
    const borderWidth = HTMLAttributes['data-border-width'] || '1'
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-textbox': '',
        class: 'word-textbox',
        style: `background:${fill};border:${borderWidth}px solid ${borderColor};padding:12px;margin:8px 0;`
      }),
      0
    ]
  },

  addCommands() {
    return {
      insertTextBox:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              fill: attrs.fill ?? '#ffffff',
              borderColor: attrs.borderColor ?? '#000000',
              borderWidth: 1
            },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Text box' }] }]
          }),
      setTextBoxFill:
        (fill) =>
        ({ commands }) =>
          commands.updateAttributes(this.name, { fill: fill || '#ffffff' })
    }
  }
})
