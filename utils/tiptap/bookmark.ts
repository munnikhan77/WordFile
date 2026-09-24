import { Mark, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    bookmark: {
      setBookmark: (name: string) => ReturnType
      removeBookmark: (name: string) => ReturnType
    }
  }
}

/** Word bookmark: a named anchor that Links / Cross-references can jump to. */
export const Bookmark = Mark.create({
  name: 'bookmark',
  inclusive: false,
  excludes: '',

  addAttributes() {
    return {
      name: {
        default: '',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-bookmark') || (el as HTMLElement).id || '',
        renderHTML: (attrs) => ({ 'data-bookmark': attrs.name, id: attrs.name })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-bookmark]' }, { tag: 'a[id]:not([href])' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'word-bookmark' }), 0]
  },

  addCommands() {
    return {
      setBookmark:
        (name) =>
        ({ state, tr, dispatch }) => {
          const { from, to, empty } = state.selection
          const type = state.schema.marks.bookmark
          if (empty) {
            // Word allows a point bookmark; store it on a zero-width space so it survives
            tr.insertText('​', from)
            tr.addMark(from, from + 1, type.create({ name }))
          } else {
            tr.addMark(from, to, type.create({ name }))
          }
          dispatch?.(tr)
          return true
        },
      removeBookmark:
        (name) =>
        ({ state, tr, dispatch }) => {
          const type = state.schema.marks.bookmark
          state.doc.descendants((node, pos) => {
            node.marks.forEach((mark) => {
              if (mark.type === type && mark.attrs.name === name) tr.removeMark(pos, pos + node.nodeSize, mark)
            })
          })
          dispatch?.(tr)
          return true
        }
    }
  }
})

/** All bookmarks in the document, first position of each. */
export function listBookmarks(doc: any): { name: string; pos: number }[] {
  const seen = new Map<string, number>()
  doc.descendants((node: any, pos: number) => {
    node.marks?.forEach((mark: any) => {
      if (mark.type.name === 'bookmark' && mark.attrs.name && !seen.has(mark.attrs.name)) seen.set(mark.attrs.name, pos)
    })
  })
  return [...seen.entries()].map(([name, pos]) => ({ name, pos }))
}
