import { Node, mergeAttributes } from '@tiptap/core'

export const TabStop = Node.create({
  name: 'tab',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: false,

  addAttributes() {
    return {
      width: {
        default: 0.5,
        parseHTML: (element) => Number(element.getAttribute('data-width')) || 0.5
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-tab]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const width = Number(HTMLAttributes.width) || 0.5
    return [
      'span',
      mergeAttributes({
        'data-tab': '',
        'data-width': String(width),
        style: `display:inline-block;width:${width}in`
      })
    ]
  }
})
