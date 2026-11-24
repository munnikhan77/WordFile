import { pageAtPos } from '~/utils/tiptap/pageGaps'
export type CiteStyle = 'apa' | 'mla' | 'chicago' | 'ieee'

export interface CitationSource {
  id: string
  type: 'book' | 'article' | 'website' | 'report'
  author: string
  title: string
  year: string
  publisher: string
  city: string
  url: string
  pages: string
  placeholder?: boolean
}

export const CITE_STYLES: { id: CiteStyle; label: string }[] = [
  { id: 'apa', label: 'APA' },
  { id: 'mla', label: 'MLA' },
  { id: 'chicago', label: 'Chicago' },
  { id: 'ieee', label: 'IEEE' }
]

export const SOURCE_TYPES = [
  { id: 'book', label: 'Book' },
  { id: 'article', label: 'Journal Article' },
  { id: 'website', label: 'Web Site' },
  { id: 'report', label: 'Report' }
]

export function emptySource(): CitationSource {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'book',
    author: '',
    title: '',
    year: '',
    publisher: '',
    city: '',
    url: '',
    pages: ''
  }
}

export function formatInText(source: CitationSource, style: CiteStyle, index: number) {
  const author = (source.author || 'Author').split(',')[0].trim()
  const year = source.year || 'n.d.'
  if (style === 'apa') return `(${author}, ${year})`
  if (style === 'mla') return `(${author}${source.pages ? ' ' + source.pages : ''})`
  if (style === 'chicago') return `(${author} ${year})`
  return `[${index + 1}]`
}

export function formatBibliography(source: CitationSource, style: CiteStyle, index: number) {
  const author = source.author || 'Author'
  const title = source.title || 'Untitled'
  const year = source.year || 'n.d.'
  const publisher = source.publisher || ''
  const city = source.city || ''
  const url = source.url || ''
  const pages = source.pages || ''

  if (style === 'apa') {
    if (source.type === 'website') {
      return `${author}. (${year}). ${title}. ${url || publisher || 'Retrieved online'}.`
    }
    if (source.type === 'article') {
      return `${author}. (${year}). ${title}. ${publisher || 'Journal'}${pages ? `, ${pages}` : ''}.`
    }
    return `${author}. (${year}). ${title}.${publisher ? ` ${publisher}.` : ''}`
  }
  if (style === 'mla') {
    if (source.type === 'website') {
      return `${author}. "${title}." ${publisher || 'Web'}, ${year}${url ? `, ${url}` : ''}.`
    }
    return `${author}. ${title}.${publisher ? ` ${publisher},` : ''} ${year}.`
  }
  if (style === 'chicago') {
    const place = city ? `${city}: ` : ''
    return `${author}. ${title}. ${place}${publisher || 'n.p.'}, ${year}.`
  }
  return `[${index + 1}] ${author}, "${title}," ${publisher || 'n.p.'}, ${year}${pages ? `, pp. ${pages}` : ''}.`
}

export function collectFootnotes(editor: any, kind = 'footnote') {
  if (!editor) return []
  const items: { id: string; number: number; kind: string; text: string; pos: number }[] = []
  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name === 'footnoteRef' && node.attrs.kind === kind) {
      items.push({ ...node.attrs, pos })
    }
  })
  return items
}

export function collectCaptions(editor: any) {
  if (!editor) return []
  const items: { kind: string; number: number; text: string; pos: number }[] = []
  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name === 'captionBlock') {
      items.push({ ...node.attrs, pos })
    }
  })
  return items
}

export function nextNoteNumber(editor: any, kind: string) {
  return collectFootnotes(editor, kind).length + 1
}

export function nextCaptionNumber(editor: any, kind: string) {
  return collectCaptions(editor).filter((item) => item.kind === kind).length + 1
}

export function pageForPos(editor: any, pos: number, pageCount = 1) {
  if (!editor) return 1
  if (editor.storage?.pageGaps?.breakPositions) return pageAtPos(editor, pos)
  const size = Math.max(1, editor.state.doc.content.size)
  const pages = Math.max(1, pageCount || 1)
  return Math.min(pages, Math.max(1, Math.ceil(((pos + 1) / size) * pages)))
}

function leaderLine(text: string, page: number | string, indent = 0, pos?: number) {
  const pad = '\u00A0\u00A0\u00A0\u00A0'.repeat(Math.max(0, indent))
  const dots = '.'.repeat(Math.max(8, 46 - text.length - indent * 4))
  const label = pos != null ? `<a href="#jump-${pos}">${escapeText(text)}</a>` : escapeText(text)
  return `${pad}${label} ${dots} ${page}`
}

export function tocHtml(
  headings: { level: number; text: string; pos?: number; page?: number }[],
  pageCount = 1,
  title = 'Table of Contents'
) {
  if (!headings.length) {
    return `<div data-ref="toc" class="word-toc"><p class="toc-title">${escapeText(title)}</p><p class="toc-empty">No headings in this document. Apply Heading 1–3, then Update Table.</p></div>`
  }
  const rows = headings
    .map((item) => {
      const page = item.page || Math.min(pageCount, item.level === 1 ? 1 : pageCount)
      return `<p class="toc-l${item.level}">${leaderLine(item.text, page, item.level - 1, item.pos)}</p>`
    })
    .join('')
  return `<div data-ref="toc" class="word-toc"><p class="toc-title">${escapeText(title)}</p>${rows}</div>`
}

export function manualTocHtml() {
  return `<div data-ref="toc" class="word-toc"><p class="toc-title">Table of Contents</p><p class="toc-l1">Type the title here ${'.'.repeat(24)} 1</p><p class="toc-l2">${'\u00A0'.repeat(4)}Type the heading here ${'.'.repeat(18)} 1</p><p class="toc-l1">Type the title here ${'.'.repeat(24)} 2</p></div>`
}

export function figuresHtml(captions: { kind: string; number: number; text: string; pos?: number }[], pageCount = 1) {
  const rows = captions.length
    ? captions
        .map((item) => `<p class="toc-l1">${leaderLine(`${item.kind} ${item.number}: ${item.text}`, pageCount, 0, item.pos)}</p>`)
        .join('')
    : '<p>No captions in this document. Select an object and click Insert Caption.</p>'
  return `<div data-ref="tof" class="word-tof"><p class="toc-title">Table of Figures</p>${rows}</div>`
}

export function indexHtml(entries: string[]) {
  const rows = entries.length
    ? [...entries].sort((a, b) => a.localeCompare(b)).map((entry) => `<p class="toc-l1">${leaderLine(entry, 1)}</p>`).join('')
    : '<p>No index entries. Select a word and click Mark Entry.</p>'
  return `<div data-ref="index" class="word-index"><p class="toc-title">Index</p>${rows}</div>`
}

export function authoritiesHtml(entries: string[]) {
  const hang = 'margin-left: 0.5in; text-indent: -0.5in'
  const rows = entries.length
    ? entries.map((entry) => `<p class="bib-item" style="${hang}">${escapeText(entry)}</p>`).join('')
    : '<p>No marked citations. Select a case name and click Mark Citation.</p>'
  return `<div data-ref="toa" class="word-toa"><p class="toc-title">Table of Authorities</p>${rows}</div>`
}

export function bibliographyHtml(sources: CitationSource[], style: CiteStyle, title: string) {
  if (!sources.length) {
    return `<div data-ref="bib" class="word-bib"><p class="bib-title">${escapeText(title)}</p><p>No sources in this document. Use Insert Citation to add sources.</p></div>`
  }
  const hang = 'margin-left: 0.5in; text-indent: -0.5in'
  const rows = sources
    .map(
      (source, index) =>
        `<p class="bib-item" style="${hang}">${escapeText(formatBibliography(source, style, index))}</p>`
    )
    .join('')
  return `<div data-ref="bib" class="word-bib"><p class="bib-title">${escapeText(title)}</p>${rows}</div>`
}

function escapeText(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function replaceRefBlock(editor: any, kind: string, html: string) {
  if (!editor) return
  let found: { pos: number; size: number } | null = null
  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name === 'refBlock' && node.attrs.kind === kind) {
      found = { pos, size: node.nodeSize }
      return false
    }
  })
  if (found) {
    const chain = editor.chain().focus().deleteRange({ from: found.pos, to: found.pos + found.size })
    if (html) chain.insertContentAt(found.pos, html)
    chain.run()
    return
  }
  if (html) editor.chain().focus().insertContent(html).run()
}

export function hasRefBlock(editor: any, kind: string) {
  if (!editor) return false
  let found = false
  editor.state.doc.descendants((node: any) => {
    if (node.type.name === 'refBlock' && node.attrs.kind === kind) {
      found = true
      return false
    }
  })
  return found
}

export function refreshCitationLabels(editor: any, sources: CitationSource[], style: CiteStyle) {
  if (!editor) return
  const { tr } = editor.state
  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name !== 'citationRef') return
    const index = sources.findIndex((item) => item.id === node.attrs.sourceId)
    if (index < 0) return
    const label = formatInText(sources[index], style, index)
    if (label !== node.attrs.label) tr.setNodeMarkup(pos, undefined, { ...node.attrs, label })
  })
  if (tr.docChanged) editor.view.dispatch(tr)
}

export function renumberNotes(editor: any) {
  if (!editor) return
  let footnote = 1
  let endnote = 1
  const { tr } = editor.state
  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name !== 'footnoteRef') return
    const number = node.attrs.kind === 'endnote' ? endnote++ : footnote++
    if (Number(node.attrs.number) !== number) tr.setNodeMarkup(pos, undefined, { ...node.attrs, number })
  })
  if (tr.docChanged) editor.view.dispatch(tr)
}

export function convertNotes(editor: any, from: 'footnote' | 'endnote', to: 'footnote' | 'endnote') {
  if (!editor || from === to) return
  const { tr } = editor.state
  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name === 'footnoteRef' && node.attrs.kind === from) {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, kind: to })
    }
  })
  if (tr.docChanged) editor.view.dispatch(tr)
  renumberNotes(editor)
}
