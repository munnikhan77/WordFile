import type { PageNumberAlign } from '~/types/word'
import {
  WORD_FOOTER_FROM_BOTTOM_IN,
  WORD_HEADER_FROM_TOP_IN
} from '~/constants/wordBehavior'

export type HfSlot = 'primary' | 'first' | 'even'
export type HfKind = 'header' | 'footer'
export type PageNumberFormat = 'arabic' | 'roman' | 'romanUpper' | 'letters'

/**
 * Word links each HeaderFooter object independently
 * (primary / first / even × header / footer).
 * @see HeaderFooter.LinkToPrevious (VBA)
 */
export type HfLinkMap = Record<HfKind, Record<HfSlot, boolean>>

export type SectionHeaderFooter = {
  /** @deprecated Prefer linkMap — kept for session migrate */
  linkToPrevious?: boolean
  linkMap: HfLinkMap
  differentFirstPage: boolean
  differentOddEven: boolean
  showDocumentText: boolean
  headerFromTop: number
  footerFromBottom: number
  headers: Record<HfSlot, string>
  footers: Record<HfSlot, string>
  pageNumber: {
    enabled: boolean
    position: 'top' | 'bottom' | 'margin'
    align: PageNumberAlign | 'left' | 'center' | 'right'
    style: string
    format: PageNumberFormat
    startAt: number
    continueFromPrevious: boolean
  }
}

export function defaultLinkMap(linked = true): HfLinkMap {
  const slots = { primary: linked, first: linked, even: linked }
  return { header: { ...slots }, footer: { ...slots } }
}

export function isLinkedToPrevious(
  section: SectionHeaderFooter,
  kind: HfKind,
  slot: HfSlot
): boolean {
  if (section.linkMap?.[kind]?.[slot] !== undefined) {
    return Boolean(section.linkMap[kind][slot])
  }
  // Legacy single flag
  return section.linkToPrevious !== false
}

export type HeaderFooterState = {
  sections: SectionHeaderFooter[]
  activeSection: number
}

export function emptyHfHtml() {
  return '<p></p>'
}

export function createSectionHF(partial: Partial<SectionHeaderFooter> = {}): SectionHeaderFooter {
  const pageNumber = {
    enabled: false,
    position: 'bottom' as const,
    align: 'center' as const,
    style: 'plain',
    format: 'arabic' as const,
    startAt: 1,
    continueFromPrevious: true,
    ...(partial.pageNumber || {})
  }
  const legacyLinked = partial.linkToPrevious !== false
  const linkMap = partial.linkMap
    ? {
        header: { ...defaultLinkMap(legacyLinked).header, ...partial.linkMap.header },
        footer: { ...defaultLinkMap(legacyLinked).footer, ...partial.linkMap.footer }
      }
    : defaultLinkMap(legacyLinked)
  return {
    linkToPrevious: legacyLinked,
    linkMap,
    differentFirstPage: Boolean(partial.differentFirstPage),
    differentOddEven: Boolean(partial.differentOddEven),
    showDocumentText: partial.showDocumentText !== false,
    headerFromTop: partial.headerFromTop ?? WORD_HEADER_FROM_TOP_IN,
    footerFromBottom: partial.footerFromBottom ?? WORD_FOOTER_FROM_BOTTOM_IN,
    headers: {
      primary: emptyHfHtml(),
      first: emptyHfHtml(),
      even: emptyHfHtml(),
      ...(partial.headers || {})
    },
    footers: {
      primary: emptyHfHtml(),
      first: emptyHfHtml(),
      even: emptyHfHtml(),
      ...(partial.footers || {})
    },
    pageNumber
  }
}

export function createHeaderFooterState(seed?: Partial<HeaderFooterState> | null): HeaderFooterState {
  if (seed?.sections?.length) {
    return {
      sections: seed.sections.map((s) => createSectionHF(s)),
      activeSection: seed.activeSection || 0
    }
  }
  return {
    sections: [createSectionHF()],
    activeSection: 0
  }
}

/** Migrate legacy flat header/footer strings into section model. */
export function migrateLegacyHeaderFooter(doc: {
  header?: string
  footer?: string
  showHeader?: boolean
  showFooter?: boolean
  pageNumbers?: boolean
  pageNumberPosition?: string
  pageNumberAlign?: string
  pageNumberStyle?: string
  headerFooter?: HeaderFooterState | null
}): HeaderFooterState {
  if (doc.headerFooter?.sections?.length) return createHeaderFooterState(doc.headerFooter)

  const headers: Partial<Record<HfSlot, string>> = {}
  const footers: Partial<Record<HfSlot, string>> = {}
  if (doc.showHeader && doc.header) {
    headers.primary = plainToHtml(doc.header)
  }
  if (doc.showFooter && doc.footer) {
    footers.primary = plainToHtml(doc.footer)
  }

  return createHeaderFooterState({
    sections: [
      createSectionHF({
        headers: { primary: headers.primary || emptyHfHtml(), first: emptyHfHtml(), even: emptyHfHtml() },
        footers: { primary: footers.primary || emptyHfHtml(), first: emptyHfHtml(), even: emptyHfHtml() },
        pageNumber: {
          enabled: Boolean(doc.pageNumbers),
          position: (doc.pageNumberPosition as 'top' | 'bottom') || 'bottom',
          align: (doc.pageNumberAlign as 'left' | 'center' | 'right') || 'center',
          style: doc.pageNumberStyle || 'plain',
          format: 'arabic',
          startAt: 1,
          continueFromPrevious: true
        }
      })
    ]
  })
}

function plainToHtml(text: string) {
  const safe = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  if (!safe.trim()) return emptyHfHtml()
  return `<p>${safe}</p>`
}

export function hfSlotForPage(section: SectionHeaderFooter, page: number): HfSlot {
  if (section.differentFirstPage && page === 1) return 'first'
  if (section.differentOddEven && page % 2 === 0) return 'even'
  return 'primary'
}

export function resolveSection(state: HeaderFooterState, index = 0): SectionHeaderFooter {
  const i = Math.max(0, Math.min(state.sections.length - 1, index))
  return state.sections[i] || createSectionHF()
}

/**
 * Follow Link to Previous for one HeaderFooter object
 * (same kind + same slot type as Word).
 */
export function resolveLinkedSection(
  state: HeaderFooterState,
  sectionIndex: number,
  kind: HfKind = 'header',
  slot: HfSlot = 'primary'
): SectionHeaderFooter {
  let i = sectionIndex
  while (i > 0) {
    const cur = state.sections[i]
    if (!cur || !isLinkedToPrevious(cur, kind, slot)) break
    i -= 1
  }
  return resolveSection(state, i)
}

export function getHfHtml(
  state: HeaderFooterState,
  kind: HfKind,
  page: number,
  sectionIndex = 0
): string {
  const local = resolveSection(state, sectionIndex)
  const slot = hfSlotForPage(local, page)
  const section = resolveLinkedSection(state, sectionIndex, kind, slot)
  const bag = kind === 'header' ? section.headers : section.footers
  const html = bag[slot] || bag.primary || emptyHfHtml()
  return html
}

/** Toggle Link to Previous for the active kind+slot only (Word behavior). */
export function setLinkToPrevious(
  state: HeaderFooterState,
  sectionIndex: number,
  kind: HfKind,
  slot: HfSlot,
  linked: boolean
): HeaderFooterState {
  const sections = state.sections.map((s, i) => {
    if (i !== sectionIndex) return s
    const next = createSectionHF(s)
    next.linkMap = {
      ...next.linkMap,
      [kind]: { ...next.linkMap[kind], [slot]: linked }
    }
    next.linkToPrevious =
      next.linkMap.header.primary &&
      next.linkMap.header.first &&
      next.linkMap.header.even &&
      next.linkMap.footer.primary &&
      next.linkMap.footer.first &&
      next.linkMap.footer.even
    return next
  })
  return { ...state, sections }
}

export function setHfHtml(
  state: HeaderFooterState,
  kind: HfKind,
  slot: HfSlot,
  html: string,
  sectionIndex = 0
): HeaderFooterState {
  const sections = state.sections.map((s, i) => {
    if (i !== sectionIndex) return s
    const next = createSectionHF(s)
    if (kind === 'header') next.headers = { ...next.headers, [slot]: html || emptyHfHtml() }
    else next.footers = { ...next.footers, [slot]: html || emptyHfHtml() }
    return next
  })
  return { ...state, sections }
}

export function hfHasContent(html: string) {
  if (!html) return false
  const text = html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
  const hasField = /data-field=/.test(html)
  return Boolean(text) || hasField
}

export function toRoman(num: number, upper = false) {
  const map: [number, string][] = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']
  ]
  let n = Math.max(1, Math.floor(num))
  let out = ''
  for (const [v, s] of map) {
    while (n >= v) {
      out += s
      n -= v
    }
  }
  return upper ? out.toUpperCase() : out
}

export function formatPageNumber(page: number, format: PageNumberFormat = 'arabic') {
  if (format === 'roman') return toRoman(page, false)
  if (format === 'romanUpper') return toRoman(page, true)
  if (format === 'letters') {
    const base = ((page - 1) % 26) + 1
    return String.fromCharCode(96 + base)
  }
  return String(page)
}

export function pageNumberDisplay(
  page: number,
  total: number,
  styleId: string,
  format: PageNumberFormat = 'arabic'
) {
  const n = formatPageNumber(page, format)
  const t = formatPageNumber(total, format)
  if (styleId === 'brackets') return `[${n}]`
  if (styleId === 'pageXofY') return `Page ${n} of ${t}`
  return n
}

export const HEADER_GALLERY = [
  { id: 'blank', label: 'Blank', html: '<p></p>' },
  { id: 'title', label: 'Document Title', html: '<p style="text-align:center"><span data-field="title" class="doc-field">Document Title</span></p>' },
  { id: 'authorDate', label: 'Author & Date', html: '<p><span data-field="author" class="doc-field">Author</span><span style="float:right"><span data-field="date" class="doc-field">Date</span></span></p><p></p>' },
  { id: 'pageTop', label: 'Page Number (center)', html: '<p style="text-align:center"><span data-field="page" class="doc-field">1</span></p>' }
]

export const FOOTER_GALLERY = [
  { id: 'blank', label: 'Blank', html: '<p></p>' },
  { id: 'pageCenter', label: 'Page Number', html: '<p style="text-align:center"><span data-field="page" class="doc-field">1</span></p>' },
  { id: 'pageXofY', label: 'Page X of Y', html: '<p style="text-align:center">Page <span data-field="page" class="doc-field">1</span> of <span data-field="numpages" class="doc-field">1</span></p>' },
  { id: 'confidential', label: 'Confidential', html: '<p style="text-align:center">Confidential</p>' }
]

export function substituteFields(
  html: string,
  ctx: {
    page: number
    total: number
    title?: string
    author?: string
    fileName?: string
    filePath?: string
    section?: number
    format?: PageNumberFormat
  }
) {
  if (!html) return html
  const format = ctx.format || 'arabic'
  const map: Record<string, string> = {
    page: formatPageNumber(ctx.page, format),
    numpages: formatPageNumber(ctx.total, format),
    date: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
    time: new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
    title: ctx.title || 'Document',
    author: ctx.author || 'Author',
    filename: ctx.fileName || 'Document1',
    filepath: ctx.filePath || 'Document1',
    section: String((ctx.section || 0) + 1)
  }
  return html.replace(
    /<span([^>]*?)data-field="([a-z]+)"([^>]*)>([\s\S]*?)<\/span>/gi,
    (_m, pre, field, post) => {
      const value = map[field] ?? field
      return `<span${pre}data-field="${field}"${post}>${value}</span>`
    }
  )
}

/** True when a paragraph holds only a page-number field (plain, [n] or "Page X of Y"). */
function isPageNumberParagraph(inner: string) {
  if (!/data-field="page"/.test(inner)) return false
  const rest = inner
    .replace(/<span[^>]*data-field="(?:page|numpages)"[^>]*>.*?<\/span>/gis, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;| /g, ' ')
    .trim()
  return /^(?:Page\s*of|\[\s*\])?$/i.test(rest)
}

/** Remove page-number-only paragraphs from header/footer HTML. */
export function stripPageNumberHtml(html: string) {
  const out = String(html || '').replace(/<p\b[^>]*>(.*?)<\/p>/gis, (m, inner) => (isPageNumberParagraph(inner) ? '' : m))
  return hfHasContent(out) ? out : emptyHfHtml()
}

/**
 * Page numbers are drawn once per page by the page-number layer (it carries the gallery style).
 * Drop page-number fields from the section's headers/footers so the number isn't drawn twice.
 */
export function stripSectionPageNumbers(state: any, sectionIndex?: number) {
  if (!state?.sections) return state
  const sections = state.sections.map((s: any, i: number) => {
    if (sectionIndex != null ? i !== sectionIndex : !s.pageNumber?.enabled) return s
    const clean = (slots: Record<string, string> = {}) =>
      Object.fromEntries(Object.entries(slots).map(([k, v]) => [k, stripPageNumberHtml(v)]))
    return { ...s, headers: clean(s.headers), footers: clean(s.footers) }
  })
  return { ...state, sections }
}
