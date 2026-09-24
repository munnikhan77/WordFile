import { Node, mergeAttributes } from '@tiptap/core'

export type DocFieldType =
  | 'page'
  | 'numpages'
  | 'date'
  | 'time'
  | 'title'
  | 'author'
  | 'filename'
  | 'filepath'
  | 'section'

const LABELS: Record<DocFieldType, string> = {
  page: '1',
  numpages: '1',
  date: 'Date',
  time: 'Time',
  title: 'Title',
  author: 'Author',
  filename: 'FileName',
  filepath: 'FilePath',
  section: '1'
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    docField: {
      insertDocField: (type: DocFieldType) => ReturnType
    }
  }
}

export const DocField = Node.create({
  name: 'docField',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      type: {
        default: 'page',
        parseHTML: (el) => el.getAttribute('data-field') || 'page',
        renderHTML: (attrs) => ({ 'data-field': attrs.type })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-field]' }]
  },

  renderHTML({ HTMLAttributes, node }) {
    const type = (node.attrs.type || 'page') as DocFieldType
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        class: 'doc-field',
        'data-field': type,
        contenteditable: 'false'
      }),
      LABELS[type] || type
    ]
  },

  addCommands() {
    return {
      insertDocField:
        (type: DocFieldType) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { type }
          })
    }
  }
})
