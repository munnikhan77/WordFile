import { Extension, Node, mergeAttributes } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { EditorView } from '@tiptap/pm/view'
import type { Node as PMNode } from '@tiptap/pm/model'
import { WORD_PAGE_GAP_PX } from '~/constants/wordBehavior'

/** Gray strip between page sheets (workspace only). */
export const PAGE_GAP_PX = WORD_PAGE_GAP_PX

export const pageGapsKey = new PluginKey<DecorationSet>('wordPageGaps')
const SPACER_CLASS = 'word-page-spacer'

declare module '@tiptap/core' {
  interface Storage {
    pageGaps: {
      pageHeightPx: number
      gap: number
      marginBottomPx: number
      pageGapPx: number
      marginTopPx: number
      enabled: boolean
      pageCount: number
      /** Doc positions where pages 2..n begin (ascending). */
      breakPositions: number[]
      _schedule?: () => void
      onPublish?: (count: number) => void
    }
  }
}

/**
 * Legacy node: older documents stored physical gap blocks in the doc.
 * Kept only so those files still parse — the plugin removes them on load.
 */
export const AutoPageGap = Node.create({
  name: 'autoPageGap',
  group: 'block',
  atom: true,
  selectable: false,
  draggable: false,

  parseHTML() {
    return [{ tag: 'div[data-auto-page-gap]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-auto-page-gap': '', contenteditable: 'false' })]
  }
})

/** A page break found by measuring: where it goes and how tall the spacer is. */
type Break = {
  /** Doc position the spacer widget sits at. */
  pos: number
  /** 'line' = inside a textblock (inline widget), 'block' = between blocks. */
  kind: 'line' | 'block'
  height: number
  /** Table row breaks put one spacer at the start of every cell. */
  extraPos?: number[]
}

type Unit = {
  /** Natural (spacer-free) top/bottom in editor-local px. */
  top: number
  bottom: number
  /** Where a spacer goes; null when the line start can't be resolved. Lazy for lines. */
  pos: number | null
  kind: 'line' | 'block'
  extraPos?: number[]
  /** Forced break after this unit (hard page break). */
  hardBreakAfter?: boolean
  /** Index of the textblock/row this unit belongs to, for widow/orphan control. */
  group: number
  lineIndex: number
  lineCount: number
  keepWithNext?: boolean
}

function scaleOf(view: EditorView) {
  const root = view.dom as HTMLElement
  const rr = root.getBoundingClientRect()
  return { rr, scale: rr.height / Math.max(1, root.offsetHeight) || 1 }
}

/** Existing spacers (our own widgets), in editor-local px, deduped by top. */
function spacerBoxes(view: EditorView, rrTop: number, scale: number) {
  // Table-row breaks put one spacer per cell at the same height — count once
  const seen = new Map<number, { top: number; height: number }>()
  view.dom.querySelectorAll<HTMLElement>(`.${SPACER_CLASS}`).forEach((el) => {
    const r = el.getBoundingClientRect()
    const top = (r.top - rrTop) / scale
    const height = r.height / scale
    const key = Math.round(top)
    const prev = seen.get(key)
    if (!prev || prev.height < height) seen.set(key, { top, height })
  })
  return [...seen.values()].sort((a, b) => a.top - b.top)
}

function naturalY(y: number, spacers: { top: number; height: number }[]) {
  let shift = 0
  for (const s of spacers) {
    // Glyph boxes overhang their line box by a few px, so compare against the
    // spacer's midpoint: anything starting below it comes after the spacer.
    if (y >= s.top + s.height / 2) shift += s.height
    else break
  }
  return y - shift
}

/** Visual line boxes of a textblock element, excluding our spacer widgets. */
function lineRects(el: HTMLElement): DOMRect[] {
  const rects: DOMRect[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      if (node instanceof HTMLElement) {
        if (node.classList.contains(SPACER_CLASS)) return NodeFilter.FILTER_REJECT
        // Atomic inline content (images, fields) — measure the element itself
        if (node.tagName === 'IMG' || node.tagName === 'BR' || node.contentEditable === 'false') {
          return NodeFilter.FILTER_ACCEPT
        }
        return NodeFilter.FILTER_SKIP
      }
      return (node.textContent || '').length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
    }
  })
  const range = document.createRange()
  let n: globalThis.Node | null
  while ((n = walker.nextNode())) {
    if (n instanceof HTMLElement) {
      const r = n.getBoundingClientRect()
      if (r.height > 0) rects.push(r)
      continue
    }
    range.selectNodeContents(n)
    for (const r of range.getClientRects()) if (r.height > 0 && r.width >= 0) rects.push(r)
  }
  rects.sort((a, b) => a.top - b.top)

  // Merge rects that overlap vertically into one line
  const lines: { top: number; bottom: number; left: number }[] = []
  for (const r of rects) {
    const last = lines[lines.length - 1]
    const mid = (r.top + r.bottom) / 2
    if (last && mid < last.bottom && mid > last.top) {
      last.top = Math.min(last.top, r.top)
      last.bottom = Math.max(last.bottom, r.bottom)
      last.left = Math.min(last.left, r.left)
    } else {
      lines.push({ top: r.top, bottom: r.bottom, left: r.left })
    }
  }
  return lines.map((l) => new DOMRect(l.left, l.top, 1, l.bottom - l.top))
}

/**
 * Doc position where each visual line of a textblock starts.
 * Measures character boxes directly (works off-screen — posAtCoords does not).
 */
function lineStartPositions(view: EditorView, el: HTMLElement, blockPos: number, lines: DOMRect[]): (number | null)[] {
  type Item = { node: globalThis.Node; len: number; atom: boolean }
  const items: Item[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      if (node instanceof HTMLElement) {
        if (node.classList.contains(SPACER_CLASS)) return NodeFilter.FILTER_REJECT
        if (node.tagName === 'IMG' || node.contentEditable === 'false') return NodeFilter.FILTER_ACCEPT
        return NodeFilter.FILTER_SKIP
      }
      return (node.textContent || '').length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
    }
  })
  let n: globalThis.Node | null
  while ((n = walker.nextNode())) {
    if (n instanceof HTMLElement) {
      if (n.classList.contains('ProseMirror-separator')) continue
      items.push({ node: n, len: 1, atom: true })
    } else {
      items.push({ node: n, len: (n.textContent || '').length, atom: false })
    }
  }
  const total = items.reduce((sum, it) => sum + it.len, 0)
  if (!total) return lines.map((_, i) => (i === 0 ? blockPos + 1 : null))

  const range = document.createRange()
  const locate = (index: number) => {
    let rest = index
    for (const it of items) {
      if (rest < it.len) return { it, offset: rest }
      rest -= it.len
    }
    const last = items[items.length - 1]
    return { it: last, offset: last.len - 1 }
  }
  const topAt = (index: number) => {
    const { it, offset } = locate(index)
    if (it.atom) return (it.node as HTMLElement).getBoundingClientRect().top
    range.setStart(it.node, offset)
    range.setEnd(it.node, offset + 1)
    const rects = range.getClientRects()
    const r = rects[rects.length - 1] || range.getBoundingClientRect()
    return r.top
  }
  const posAt = (index: number) => {
    const { it, offset } = locate(index)
    try {
      if (it.atom) {
        const parent = it.node.parentNode as globalThis.Node
        return view.posAtDOM(parent, Array.prototype.indexOf.call(parent.childNodes, it.node))
      }
      return view.posAtDOM(it.node, offset)
    } catch {
      return null
    }
  }

  const result: (number | null)[] = [blockPos + 1]
  let lo = 0
  for (let li = 1; li < lines.length; li += 1) {
    const target = lines[li].top - 1
    // First character whose box sits on or below this line (tops never decrease)
    let a = lo
    let b = total - 1
    if (topAt(b) < target) {
      result.push(null)
      continue
    }
    while (a < b) {
      const mid = (a + b) >> 1
      if (topAt(mid) >= target) b = mid
      else a = mid + 1
    }
    lo = a
    result.push(posAt(a))
  }
  return result
}

const KEEP_WITH_NEXT = new Set(['heading'])

/** Collect measurable units (lines, rows, atomic blocks) in document order. */
function collectUnits(view: EditorView): Unit[] {
  const { rr, scale } = scaleOf(view)
  const spacers = spacerBoxes(view, rr.top, scale)
  const toLocal = (y: number) => naturalY((y - rr.top) / scale, spacers)
  const units: Unit[] = []
  let group = 0

  view.state.doc.descendants((node, pos) => {
    const name = node.type.name
    if (name === 'autoPageGap') return false

    if (name === 'pageBreak') {
      const el = view.nodeDOM(pos) as HTMLElement | null
      if (el instanceof HTMLElement) {
        const r = el.getBoundingClientRect()
        units.push({
          top: toLocal(r.top),
          bottom: toLocal(r.bottom),
          pos,
          kind: 'block',
          hardBreakAfter: true,
          group: group++,
          lineIndex: 0,
          lineCount: 1
        })
      }
      return false
    }

    if (name === 'table') {
      const tableEl = (view.nodeDOM(pos) as HTMLElement | null)?.querySelector?.('table') ||
        (view.nodeDOM(pos) as HTMLElement | null)
      if (!(tableEl instanceof HTMLElement)) return false
      node.forEach((row, rowOffset) => {
        const rowPos = pos + 1 + rowOffset
        const rowEl = view.nodeDOM(rowPos) as HTMLElement | null
        if (!(rowEl instanceof HTMLElement)) return
        const r = rowEl.getBoundingClientRect()
        // Spacer at the start of the first textblock of every cell in the row
        const cellStarts: number[] = []
        row.forEach((cell, cellOffset) => {
          const cellPos = rowPos + 1 + cellOffset
          let first: number | null = null
          cell.descendants((child, childPos) => {
            if (first !== null) return false
            if (child.isTextblock) {
              first = cellPos + 1 + childPos + 1
              return false
            }
            return true
          })
          if (first !== null) cellStarts.push(first)
        })
        if (!cellStarts.length) return
        units.push({
          top: toLocal(r.top),
          bottom: toLocal(r.bottom),
          pos: cellStarts[0],
          extraPos: cellStarts.slice(1),
          kind: 'line',
          group,
          lineIndex: 0,
          lineCount: 1
        })
        group++
      })
      return false
    }

    if (node.isTextblock) {
      const el = view.nodeDOM(pos) as HTMLElement | null
      if (!(el instanceof HTMLElement)) return false
      const lines = node.content.size ? lineRects(el) : []
      const keep = KEEP_WITH_NEXT.has(name)
      if (!lines.length) {
        const r = el.getBoundingClientRect()
        units.push({
          top: toLocal(r.top),
          bottom: toLocal(r.bottom),
          pos: pos + 1,
          kind: 'line',
          group: group++,
          lineIndex: 0,
          lineCount: 1,
          keepWithNext: keep
        })
        return false
      }
      // Line start positions cost a binary search over character boxes, and are only
      // needed where a page actually breaks — resolve them lazily, once per block.
      const end = pos + 1 + node.content.size
      let starts: (number | null)[] | null = null
      const startOf = (i: number) => {
        if (i === 0) return pos + 1
        if (!starts) starts = lineStartPositions(view, el, pos, lines)
        const at = starts[i]
        if (at === null || at === undefined || at <= pos + 1 || at >= end) return null
        // Verify the character really renders on this line; a mismatch would pair this
        // line's height with another line's position and misalign the next page.
        try {
          const c = view.coordsAtPos(at, 1)
          const mid = (c.top + c.bottom) / 2
          if (mid < lines[i].top - 2 || mid > lines[i].bottom + 2) return null
        } catch {
          return null
        }
        return at
      }
      lines.forEach((line, i) => {
        const unit = {
          top: toLocal(line.top),
          bottom: toLocal(line.bottom),
          kind: 'line',
          group,
          lineIndex: i,
          lineCount: lines.length,
          keepWithNext: keep
        } as Unit
        let cached: number | null | undefined
        Object.defineProperty(unit, 'pos', {
          enumerable: true,
          get: () => (cached === undefined ? (cached = startOf(i)) : cached)
        })
        units.push(unit)
      })
      group++
      return false
    }

    // Atomic blocks (shapes, text boxes, rules, signature lines, reference blocks' atoms)
    if (node.isBlock && (node.isAtom || node.isLeaf)) {
      const el = view.nodeDOM(pos) as HTMLElement | null
      if (el instanceof HTMLElement) {
        const r = el.getBoundingClientRect()
        units.push({
          top: toLocal(r.top),
          bottom: toLocal(r.bottom),
          pos,
          kind: 'block',
          group: group++,
          lineIndex: 0,
          lineCount: 1
        })
      }
      return false
    }

    return true
  })

  return units
}

/**
 * Word-style line pagination on natural (spacer-free) coordinates.
 * Page k body occupies [k*stride, k*stride + bodyH] in editor-local px.
 */
function computeBreaks(units: Unit[], bodyH: number, stride: number): Break[] {
  const breaks: Break[] = []
  let shift = 0 // total spacer height inserted so far
  let page = 0
  let i = 0
  let guard = 0

  const breakAt = (idx: number) => {
    const u = units[idx]
    // Content after something taller than a page may already sit further down
    page = Math.max(page + 1, Math.ceil((u.top + shift - 0.5) / stride))
    const height = Math.max(0, page * stride - (u.top + shift))
    breaks.push({ pos: u.pos as number, kind: u.kind, height, extraPos: u.extraPos })
    shift += height
  }

  while (i < units.length && guard++ < units.length * 4 + 100) {
    const u = units[i]
    const pageTop = page * stride
    const bottom = u.bottom + shift

    if (!u.hardBreakAfter && bottom > pageTop + bodyH + 0.5 && u.top + shift > pageTop + 0.5) {
      let at = i
      // Widow/orphan control (Word default: on) — never leave one line alone
      if (u.lineCount > 1) {
        if (u.lineIndex === 1 && u.lineCount >= 2) at = i - 1
        else if (u.lineIndex === u.lineCount - 1 && u.lineCount >= 3) at = i - 1
      }
      // Keep with next: headings travel with the paragraph that follows
      while (at > 0 && units[at].lineIndex === 0) {
        const prev = units[at - 1]
        if (!prev.keepWithNext || prev.group === units[at].group) break
        const prevFirst = at - 1 - prev.lineIndex
        if (units[prevFirst].top + shift <= pageTop + 0.5) break
        at = prevFirst
      }
      // Don't move back onto a previous page's content
      if (at < i && units[at].top + shift <= pageTop + 0.5) at = i
      // A line whose start can't be located: break at an earlier line of the same block
      // (moves more text to the next page, never lets a line run into the margin)
      while (units[at].pos === null && at > 0 && units[at].lineIndex > 0 &&
        units[at - 1].top + shift > pageTop + 0.5) at -= 1
      if (units[at].pos === null) {
        i += 1
        continue
      }
      breakAt(at)
      i = at
      continue
    }

    if (u.hardBreakAfter && i + 1 < units.length) {
      breakAt(i + 1)
      i += 1
      continue
    }
    i += 1
  }
  return breaks
}

function spacerDom(height: number, kind: 'line' | 'block') {
  const el = document.createElement(kind === 'line' ? 'span' : 'div')
  el.className = SPACER_CLASS
  el.contentEditable = 'false'
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `display:block;height:${height}px;margin:0;padding:0;border:0;pointer-events:none;user-select:none;`
  return el
}

function buildDecorations(doc: PMNode, breaks: Break[]) {
  const decos: Decoration[] = []
  for (const b of breaks) {
    const h = Math.round(b.height * 100) / 100
    for (const pos of [b.pos, ...(b.extraPos || [])]) {
      if (pos < 0 || pos > doc.content.size) continue
      decos.push(
        Decoration.widget(pos, () => spacerDom(h, b.kind), {
          side: -1,
          key: `pg:${pos}:${h}:${b.kind}`,
          ignoreSelection: true
        })
      )
    }
  }
  return DecorationSet.create(doc, decos)
}

/** True when `a` starts some page earlier in the document than `b` (the safer layout). */
function breaksEarlier(a: Break[], b: Break[]) {
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i += 1) {
    if (!b[i]) return true
    if (!a[i]) return false
    if (a[i].pos !== b[i].pos) return a[i].pos < b[i].pos
  }
  return false
}

function breaksSignature(breaks: Break[]) {
  return breaks.map((b) => `${b.pos}:${Math.round(b.height)}`).join('|')
}

/** Remove physical gap blocks + re-join split paragraphs left by older versions. */
function cleanupLegacy(view: EditorView) {
  let hasLegacy = false
  view.state.doc.forEach((n) => {
    if (n.type.name === 'autoPageGap' || n.attrs?.autoSplit) hasLegacy = true
  })
  if (!hasLegacy) return
  const tr = view.state.tr
  const gaps: { pos: number; size: number }[] = []
  tr.doc.forEach((n, pos) => {
    if (n.type.name === 'autoPageGap') gaps.push({ pos, size: n.nodeSize })
  })
  for (let i = gaps.length - 1; i >= 0; i -= 1) tr.delete(gaps[i].pos, gaps[i].pos + gaps[i].size)
  let joined = true
  while (joined) {
    joined = false
    let offset = 0
    for (let i = 1; i < tr.doc.childCount; i += 1) {
      const prev = tr.doc.child(i - 1)
      offset += prev.nodeSize
      const cur = tr.doc.child(i)
      if (prev.attrs?.autoSplit && cur.attrs?.autoSplit && prev.type === cur.type) {
        tr.join(offset)
        joined = true
        break
      }
    }
  }
  tr.doc.forEach((n, pos) => {
    if (n.attrs?.autoSplit) tr.setNodeMarkup(pos, undefined, { ...n.attrs, autoSplit: null })
  })
  tr.setMeta('addToHistory', false)
  view.dispatch(tr)
}

/**
 * Word-like Print Layout pagination.
 *
 * The document is never modified: lines are measured and a transparent spacer
 * widget is drawn before the first line of every new page, pushing it past the
 * bottom margin + workspace gap + next top margin. The page sheets behind the
 * editor sit at a fixed stride, so text always lands inside a page's body.
 */
export const PageGaps = Extension.create({
  name: 'pageGaps',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          // Legacy: only read so old split paragraphs can be re-joined
          autoSplit: {
            default: null,
            parseHTML: (el) => (el.getAttribute('data-auto-split') ? true : null),
            renderHTML: () => ({})
          }
        }
      }
    ]
  },

  addStorage() {
    return {
      pageHeightPx: 0,
      enabled: true,
      gap: PAGE_GAP_PX,
      marginBottomPx: 0,
      pageGapPx: PAGE_GAP_PX,
      marginTopPx: 0,
      pageCount: 1,
      breakPositions: [] as number[]
    }
  },

  addProseMirrorPlugins() {
    const extension = this

    return [
      new Plugin<DecorationSet>({
        key: pageGapsKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            const next = tr.getMeta(pageGapsKey) as DecorationSet | undefined
            if (next) return next
            return tr.docChanged ? set.map(tr.mapping, tr.doc) : set
          }
        },
        props: {
          decorations(state) {
            return pageGapsKey.getState(state)
          }
        },
        view(view) {
          let timer: ReturnType<typeof setTimeout> | 0 = 0
          let raf = 0
          let lastSig = ''
          let settle = 0
          /** Layouts produced since the last edit — never flip back to one (no blinking). */
          let recent: string[] = []
          let lastBreaks: Break[] = []
          /** First pending request time — continuous edits still repaginate (max wait). */
          let pendingSince = 0

          const run = () => {
            timer = 0
            raf = 0
            if (view.isDestroyed) return
            cleanupLegacy(view)
            const s = extension.storage
            const bodyH = Number(s.pageHeightPx) || 0
            const spacer = Math.max(0, Number(s.marginBottomPx) || 0) +
              Math.max(0, Number(s.pageGapPx) || PAGE_GAP_PX) +
              Math.max(0, Number(s.marginTopPx) || 0)
            s.gap = spacer

            let breaks: Break[] = []
            if (s.enabled && bodyH >= 80) {
              const units = collectUnits(view)
              breaks = computeBreaks(units, bodyH, bodyH + spacer)
            }
            const publish = (applied: Break[]) => {
              const count = applied.length + 1
              const changed = s.pageCount !== count
              s.pageCount = count
              s.breakPositions = applied.map((b) => b.pos)
              // Tell the page view even when no DOM size changes (its ResizeObserver won't fire)
              if (changed) s.onPublish?.(count)
            }
            const sig = breaksSignature(breaks)
            if (sig === lastSig) {
              publish(breaks)
              settle = 0
              return
            }
            if (recent.includes(sig)) {
              // Two layouts disagree: keep whichever breaks earlier (text never runs past a page)
              settle = 0
              if (!breaksEarlier(breaks, lastBreaks)) {
                publish(lastBreaks)
                return
              }
              publish(breaks)
              recent = []
              lastSig = sig
              lastBreaks = breaks
              view.dispatch(
                view.state.tr
                  .setMeta(pageGapsKey, buildDecorations(view.state.doc, breaks))
                  .setMeta('addToHistory', false)
              )
              return
            }
            recent = recent.concat(sig).slice(-6)
            lastSig = sig
            lastBreaks = breaks
            publish(breaks)
            const tr = view.state.tr
              .setMeta(pageGapsKey, buildDecorations(view.state.doc, breaks))
              .setMeta('addToHistory', false)
            view.dispatch(tr)
            // Spacers can nudge line wrapping; re-check right away (the DOM is already
            // updated) so the settled layout is what gets painted — bounded
            if (settle++ < 3) run()
            else settle = 0
          }

          /** Repaginate before the next paint (microtask), coalescing bursts. */
          let microQueued = false
          const runBeforePaint = () => {
            // Very long documents: keep typing smooth, repaginate on the next frame instead
            if (lastRunMs > 24) {
              schedule(0)
              return
            }
            if (microQueued) return
            microQueued = true
            queueMicrotask(() => {
              microQueued = false
              if (timer) clearTimeout(timer)
              timer = 0
              pendingSince = 0
              if (raf) cancelAnimationFrame(raf)
              raf = 0
              settle = 0
              const t0 = performance.now()
              run()
              lastRunMs = performance.now() - t0
            })
          }

          const MAX_WAIT = 90
          /** Cost of the last pass — long documents fall back to next-frame repagination. */
          let lastRunMs = 0
          const fire = () => {
            timer = 0
            pendingSince = 0
            if (raf) cancelAnimationFrame(raf)
            raf = requestAnimationFrame(() => {
              const t0 = performance.now()
              run()
              lastRunMs = performance.now() - t0
            })
          }
          const schedule = (delay = 60) => {
            const now = performance.now()
            if (!pendingSince) pendingSince = now
            if (timer) clearTimeout(timer)
            // Key repeat (~30/s) would otherwise postpone pagination for the whole hold
            const wait = Math.max(0, Math.min(delay, MAX_WAIT - (now - pendingSince)))
            timer = setTimeout(fire, wait)
          }

          extension.storage._schedule = () => {
            lastSig = ''
            recent = []
            schedule(40)
          }
          schedule(80)

          // Images decoding / fonts loading change height without a transaction
          const onLoad = (event: Event) => {
            if (event.target instanceof HTMLImageElement && view.dom.contains(event.target)) {
              // The picture's real height is new information — don't keep an older layout
              lastSig = ''
              recent = []
              schedule(60)
            }
          }
          view.dom.addEventListener('load', onLoad, true)
          document.fonts?.ready?.then(() => schedule(40)).catch(() => {})
          // Only width changes need a remeasure — height changes come from our own spacers
          let lastWidth = 0
          const ro = typeof ResizeObserver !== 'undefined'
            ? new ResizeObserver((entries) => {
              const w = Math.round(entries[0]?.contentRect.width || 0)
              if (w === lastWidth) return
              lastWidth = w
              schedule(80)
            })
            : null
          ro?.observe(view.dom)

          return {
            update(_v, prev) {
              // Identity, not .eq(): a transaction can leave the text equal yet still map
              // (and drop) spacer widgets, so every new doc needs a fresh pass
              if (prev.doc !== view.state.doc) {
                // Edits move or delete spacer widgets (mapping drops a widget whose anchor
                // is deleted), so the drawn layout no longer matches the last computed one
                lastSig = ''
                recent = []
                runBeforePaint()
              }
            },
            destroy() {
              if (timer) clearTimeout(timer)
              if (raf) cancelAnimationFrame(raf)
              ro?.disconnect()
              view.dom.removeEventListener('load', onLoad, true)
              delete extension.storage._schedule
            }
          }
        }
      })
    ]
  }
})

/** 1-based Print Layout page containing a doc position (exact, from measured breaks). */
export function pageAtPos(editor: { storage?: any } | null | undefined, pos: number) {
  const breaks: number[] = editor?.storage?.pageGaps?.breakPositions || []
  let page = 1
  for (const b of breaks) {
    if (pos >= b) page += 1
    else break
  }
  return page
}

/** Doc range [from, to) shown on a page. */
export function pageRange(editor: { storage?: any; state: { doc: PMNode } }, page: number) {
  const breaks: number[] = editor?.storage?.pageGaps?.breakPositions || []
  const from = page <= 1 ? 0 : breaks[page - 2] ?? editor.state.doc.content.size
  const to = breaks[page - 1] ?? editor.state.doc.content.size
  return { from, to }
}

export function stripAutoPageGaps(
  json: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!json || typeof json !== 'object') return json ?? null
  if ((json as { type?: string }).type === 'autoPageGap') return null
  const content = (json as { content?: unknown[] }).content
  const base = { ...json }
  if (base.attrs && typeof base.attrs === 'object') {
    const attrs = { ...(base.attrs as Record<string, unknown>) }
    delete attrs.autoSplit
    base.attrs = attrs
  }
  if (!Array.isArray(content)) return base

  const next: Record<string, unknown>[] = []
  for (const child of content) {
    const stripped = stripAutoPageGaps(child as Record<string, unknown>)
    if (stripped) next.push(stripped)
  }
  if ((json as { type?: string }).type === 'doc' && next.length === 0) {
    return { ...base, content: [{ type: 'paragraph' }] }
  }
  return { ...base, content: next }
}

export function stripAutoPageGapsHtml(html: string) {
  return String(html || '')
    .replace(/<div[^>]*data-auto-page-gap[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<(span|div)[^>]*class="word-page-spacer"[^>]*><\/\1>/gi, '')
    .replace(/\sdata-auto-split="true"/gi, '')
}
