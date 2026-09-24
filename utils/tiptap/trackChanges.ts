import { Extension, Mark, mergeAttributes } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    trackChanges: {
      enableTrackChanges: () => ReturnType
      disableTrackChanges: () => ReturnType
      toggleTrackChanges: () => ReturnType
      acceptTrackedChange: () => ReturnType
      rejectTrackedChange: () => ReturnType
    }
  }
}

export const InsertionMark = Mark.create({
  name: 'insertion',
  inclusive: true,
  parseHTML: () => [{ tag: 'ins' }, { tag: 'span[data-insertion]' }],
  renderHTML({ HTMLAttributes }) {
    return ['ins', mergeAttributes(HTMLAttributes, { 'data-insertion': '', class: 'word-tc-ins' }), 0]
  }
})

export const DeletionMark = Mark.create({
  name: 'deletion',
  inclusive: true,
  parseHTML: () => [{ tag: 'del' }, { tag: 'span[data-deletion]' }],
  renderHTML({ HTMLAttributes }) {
    return ['del', mergeAttributes(HTMLAttributes, { 'data-deletion': '', class: 'word-tc-del' }), 0]
  }
})

const key = new PluginKey('trackChanges')

/** Basic Track Changes: mark inserts green, wrap deletes as strike (GFG track changes). */
export const TrackChanges = Extension.create({
  name: 'trackChanges',

  addStorage() {
    return { enabled: false }
  },

  addCommands() {
    return {
      enableTrackChanges:
        () =>
        ({ editor }) => {
          ;(editor.storage as any).trackChanges.enabled = true
          return true
        },
      disableTrackChanges:
        () =>
        ({ editor }) => {
          ;(editor.storage as any).trackChanges.enabled = false
          return true
        },
      toggleTrackChanges:
        () =>
        ({ editor, commands }) => {
          const on = Boolean((editor.storage as any).trackChanges?.enabled)
          return on ? commands.disableTrackChanges() : commands.enableTrackChanges()
        },
      acceptTrackedChange:
        () =>
        ({ state, dispatch, tr }) => {
          const { from, to } = state.selection
          let changed = false
          const next = tr || state.tr
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (!node.isText) return
            if (node.marks.some((m) => m.type.name === 'deletion')) {
              next.delete(pos, pos + node.nodeSize)
              changed = true
            } else if (node.marks.some((m) => m.type.name === 'insertion')) {
              next.removeMark(pos, pos + node.nodeSize, state.schema.marks.insertion)
              changed = true
            }
          })
          if (changed && dispatch) dispatch(next)
          return changed
        },
      rejectTrackedChange:
        () =>
        ({ state, dispatch, tr }) => {
          const { from, to } = state.selection
          let changed = false
          const next = tr || state.tr
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (!node.isText) return
            if (node.marks.some((m) => m.type.name === 'insertion')) {
              next.delete(pos, pos + node.nodeSize)
              changed = true
            } else if (node.marks.some((m) => m.type.name === 'deletion')) {
              next.removeMark(pos, pos + node.nodeSize, state.schema.marks.deletion)
              changed = true
            }
          })
          if (changed && dispatch) dispatch(next)
          return changed
        }
    }
  },

  addProseMirrorPlugins() {
    const extension = this
    return [
      new Plugin({
        key,
        appendTransaction(transactions, _oldState, newState) {
          if (!(extension.editor?.storage as any)?.trackChanges?.enabled) return null
          if (!transactions.some((t) => t.docChanged)) return null
          // Ignore pagination / silent system edits
          if (transactions.every((t) => t.getMeta('addToHistory') === false)) return null
          const tr = newState.tr
          let touched = false
          for (const transaction of transactions) {
            if (transaction.getMeta('addToHistory') === false) continue
            transaction.steps.forEach((step) => {
              const map = step.getMap()
              map.forEach((oldStart, oldEnd, newStart, newEnd) => {
                if (newEnd > newStart) {
                  tr.addMark(newStart, newEnd, newState.schema.marks.insertion.create())
                  touched = true
                }
              })
            })
          }
          return touched ? tr : null
        }
      })
    ]
  }
})
