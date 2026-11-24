import { Extension } from '@tiptap/core'
import type { EditorState, Transaction } from '@tiptap/pm/state'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    indent: {
      indent: () => ReturnType
      outdent: () => ReturnType
      setIndentation: (
        attrs: {
          indent?: number
          firstLine?: number
          rightIndent?: number
          tabStops?: { pos: number; type: string }[]
          spaceBefore?: number
          spaceAfter?: number | null
        },
        options?: { history?: boolean }
      ) => ReturnType
      insertTab: () => ReturnType
    }
  }
}

function parseInches(value: string) {
  if (!value) return 0
  if (value.endsWith('in')) return parseFloat(value) || 0
  if (value.endsWith('pt')) return (parseFloat(value) || 0) / 72
  if (value.endsWith('px')) return (parseFloat(value) || 0) / 96
  return (parseFloat(value) || 0) / 96
}

function roundIn(value: number) {
  return Number(Math.max(-2, Math.min(6, value)).toFixed(4))
}

function nextTabPos(xIn: number, stops: { pos: number; type: string }[], contentWidth: number) {
  const custom = (stops || [])
    .filter((stop) => stop.type !== 'bar' && stop.pos > xIn + 0.02)
    .sort((a, b) => a.pos - b.pos)
  if (custom[0]) return Math.min(custom[0].pos, contentWidth)
  const grid = 0.5
  const next = Math.floor(xIn / grid + 0.001) * grid + grid
  return Math.min(next, contentWidth)
}

function forEachBlock(
  state: EditorState,
  fn: (node: { attrs: Record<string, any>; type: { name: string } }, pos: number) => void
) {
  const { $from, from, to } = state.selection
  const visit = (node: { attrs: Record<string, any>; type: { name: string } }, pos: number) => {
    if (node.type.name === 'paragraph' || node.type.name === 'heading') fn(node, pos)
  }
  if (from === to) {
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth)
      if (node.type.name === 'paragraph' || node.type.name === 'heading') {
        visit(node, $from.before(depth))
        return
      }
    }
    return
  }
  state.doc.nodesBetween(from, to, (node, pos) => {
    visit(node, pos)
  })
}

function patchBlocks(
  state: EditorState,
  tr: Transaction,
  patch: (attrs: Record<string, any>) => Record<string, any>
) {
  let changed = false
  forEachBlock(state, (node, pos) => {
    const next = patch({ ...node.attrs })
    if (
      next.indent === node.attrs.indent &&
      next.firstLine === node.attrs.firstLine &&
      next.rightIndent === node.attrs.rightIndent &&
      next.tabStops === node.attrs.tabStops &&
      next.spaceBefore === node.attrs.spaceBefore &&
      next.spaceAfter === node.attrs.spaceAfter
    ) {
      return
    }
    tr.setNodeMarkup(pos, undefined, next)
    changed = true
  })
  return changed
}

/** TipTap only calls renderHTML when that attr !== default, so each piece must emit its own style. */
function styleChunk(parts: string[]) {
  if (!parts.length) return {}
  return { style: parts.join(';') }
}

function parsePts(value: string) {
  if (!value) return 0
  if (value.endsWith('pt')) return parseFloat(value) || 0
  if (value.endsWith('px')) return ((parseFloat(value) || 0) * 72) / 96
  if (value.endsWith('in')) return (parseFloat(value) || 0) * 72
  return parseFloat(value) || 0
}

export const Indent = Extension.create({
  name: 'indent',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => parseInches(element.style.marginLeft),
            renderHTML: (attributes) => {
              const left = Number(attributes.indent) || 0
              return left ? styleChunk([`margin-left: ${left}in`]) : {}
            }
          },
          firstLine: {
            default: 0,
            parseHTML: (element) => parseInches(element.style.textIndent),
            renderHTML: (attributes) => {
              const first = Number(attributes.firstLine) || 0
              return first ? styleChunk([`text-indent: ${first}in`]) : {}
            }
          },
          rightIndent: {
            default: 0,
            parseHTML: (element) => parseInches(element.style.marginRight),
            renderHTML: (attributes) => {
              const right = Number(attributes.rightIndent) || 0
              return right ? styleChunk([`margin-right: ${right}in`]) : {}
            }
          },
          tabStops: {
            default: [],
            parseHTML: (element) => {
              const raw = element.getAttribute('data-tabs')
              if (!raw) return []
              try {
                return JSON.parse(raw)
              } catch {
                return []
              }
            },
            renderHTML: (attributes) => {
              if (!attributes.tabStops?.length) return {}
              return { 'data-tabs': JSON.stringify(attributes.tabStops) }
            }
          },
          spaceBefore: {
            default: 0,
            parseHTML: (element) => parsePts(element.style.marginTop),
            renderHTML: (attributes) => {
              const before = Number(attributes.spaceBefore) || 0
              return before ? styleChunk([`margin-top: ${before}pt`]) : {}
            }
          },
          spaceAfter: {
            default: null,
            parseHTML: (element) => {
              const raw = element.style.marginBottom
              if (!raw) return null
              return parsePts(raw)
            },
            renderHTML: (attributes) => {
              const afterRaw = attributes.spaceAfter
              if (afterRaw === null || afterRaw === undefined || afterRaw === '') return {}
              const after = Number(afterRaw)
              if (Number.isNaN(after)) return {}
              return styleChunk([`margin-bottom: ${after}pt`])
            }
          }
        }
      }
    ]
  },

  addCommands() {
    return {
      indent:
        () =>
        ({ editor, commands, state, tr, dispatch }) => {
          if (editor.can().sinkListItem('listItem')) return commands.sinkListItem('listItem')
          const changed = patchBlocks(state, tr, (attrs) => ({
            ...attrs,
            indent: roundIn((Number(attrs.indent) || 0) + 0.5)
          }))
          if (changed && dispatch) dispatch(tr)
          return changed
        },
      outdent:
        () =>
        ({ editor, commands, state, tr, dispatch }) => {
          if (editor.can().liftListItem('listItem')) return commands.liftListItem('listItem')
          const changed = patchBlocks(state, tr, (attrs) => ({
            ...attrs,
            indent: roundIn(Math.max(0, (Number(attrs.indent) || 0) - 0.5))
          }))
          if (changed && dispatch) dispatch(tr)
          return changed
        },
      setIndentation:
        (attrs, options) =>
        ({ state, tr, dispatch }) => {
          const changed = patchBlocks(state, tr, (current) => ({
            ...current,
            indent: attrs.indent !== undefined ? roundIn(attrs.indent) : current.indent,
            firstLine: attrs.firstLine !== undefined ? roundIn(attrs.firstLine) : current.firstLine,
            rightIndent: attrs.rightIndent !== undefined ? roundIn(Math.max(0, attrs.rightIndent)) : current.rightIndent,
            tabStops: attrs.tabStops !== undefined ? attrs.tabStops : current.tabStops,
            spaceBefore:
              attrs.spaceBefore !== undefined
                ? Math.max(0, Math.min(1584, Number(attrs.spaceBefore) || 0))
                : current.spaceBefore,
            spaceAfter:
              attrs.spaceAfter !== undefined
                ? attrs.spaceAfter === null
                  ? null
                  : Math.max(0, Math.min(1584, Number(attrs.spaceAfter) || 0))
                : current.spaceAfter
          }))
          if (!changed) return true
          if (options?.history === false) tr.setMeta('addToHistory', false)
          if (dispatch) dispatch(tr)
          return true
        },
      insertTab:
        () =>
        ({ editor, chain, commands, state }) => {
          const { from, to, empty, $from } = state.selection
          // Several paragraphs selected: Word indents them all
          if (!empty) {
            if (!$from.sameParent(state.doc.resolve(to))) return commands.indent()
            return chain().deleteSelection().insertTab().run()
          }
          const parent = $from.parent
          // Word (AutoFormat "Set left- and first-indent with tabs and backspaces"):
          // Tab at the start of a paragraph with text sets a first-line indent, then left indent.
          // Must use the chain-aware `commands` — editor.commands here throws "mismatched transaction".
          if ($from.parentOffset === 0 && parent.content.size > 0) {
            const first = Number(parent.attrs.firstLine) || 0
            if (first === 0) return commands.setIndentation({ firstLine: 0.5 })
            return commands.indent()
          }
          const coords = editor.view.coordsAtPos(from)
          const surface = editor.view.dom as HTMLElement
          const box = surface.getBoundingClientRect()
          if (!box.width) return true
          const layoutPx = ((coords.left - box.left) * surface.clientWidth) / box.width
          const xIn = Math.max(0, layoutPx / 96)
          const attrs = parent.attrs
          const paper = surface.closest('.paper') as HTMLElement | null
          const contentWidth = paper
            ? Math.max(1, (paper.clientWidth - parseFloat(getComputedStyle(paper).paddingLeft) - parseFloat(getComputedStyle(paper).paddingRight)) / 96)
            : 6.5
          const next = nextTabPos(xIn, attrs.tabStops || [], contentWidth - 0.05)
          const width = Number((next - xIn).toFixed(4))
          if (width < 0.04) return true
          return chain().insertContent({ type: 'tab', attrs: { width } }).run()
        }
    }
  },

  addKeyboardShortcuts() {
    // Every Tab/Shift+Tab is consumed so the browser never moves focus out of the page
    return {
      Tab: () => {
        const ed = this.editor
        if (ed.isActive('listItem')) {
          if (ed.can().sinkListItem('listItem')) return ed.commands.sinkListItem('listItem')
          return true
        }
        ed.commands.insertTab()
        return true
      },
      'Shift-Tab': () => {
        const ed = this.editor
        if (ed.isActive('listItem')) {
          if (ed.can().liftListItem('listItem')) return ed.commands.liftListItem('listItem')
          return true
        }
        const { empty, $from, to } = ed.state.selection
        const multi = !empty && !$from.sameParent(ed.state.doc.resolve(to))
        // Word: Shift+Tab outdents at the start of a paragraph (or across a multi-paragraph selection)
        if (multi || (empty && $from.parentOffset === 0)) {
          const indent = Number($from.parent.attrs.indent) || 0
          const first = Number($from.parent.attrs.firstLine) || 0
          if (multi || indent > 0) ed.commands.outdent()
          else if (first > 0) ed.commands.setIndentation({ firstLine: 0 })
        }
        return true
      },
      Backspace: () => {
        const { empty, $from } = this.editor.state.selection
        if (!empty || $from.parentOffset !== 0) return false
        const indent = Number($from.parent.attrs.indent) || 0
        const first = Number($from.parent.attrs.firstLine) || 0
        if (first > 0) return this.editor.commands.setIndentation({ firstLine: 0 })
        if (first < 0) {
          return this.editor.commands.setIndentation({
            indent: Math.max(0, indent + first),
            firstLine: 0
          })
        }
        if (indent > 0) return this.editor.commands.outdent()
        return false
      },
      'Mod-m': () => this.editor.commands.indent(),
      'Mod-Shift-m': () => this.editor.commands.outdent(),
      // Hanging indent: Ctrl+T adds 0.5", Ctrl+Shift+T removes 0.5"
      'Mod-t': () => {
        const { $from } = this.editor.state.selection
        const indent = Number($from.parent.attrs.indent) || 0
        const first = Number($from.parent.attrs.firstLine) || 0
        return this.editor.commands.setIndentation({
          indent: indent + 0.5,
          firstLine: first - 0.5
        })
      },
      'Mod-Shift-t': () => {
        const { $from } = this.editor.state.selection
        const indent = Number($from.parent.attrs.indent) || 0
        const first = Number($from.parent.attrs.firstLine) || 0
        if (first >= 0) return true
        return this.editor.commands.setIndentation({
          indent: Math.max(0, indent - 0.5),
          firstLine: Math.min(0, first + 0.5)
        })
      }
    }
  }
})
