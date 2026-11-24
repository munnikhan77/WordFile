import JSZip from 'jszip'
import { MARGINS, PAGE_SIZES } from '~/constants/word'
import {
  WORD_FOOTER_FROM_BOTTOM_IN,
  WORD_HEADER_FROM_TOP_IN
} from '~/constants/wordBehavior'
import type { MarginPreset, Orientation, PageSize, WordDocMeta } from '~/types/word'
import { WORDFILE_PART } from '~/utils/office/exportDocx'
import { createHeaderFooterState } from '~/utils/headerFooter'

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main'

function parseXml(xml: string) {
  return new DOMParser().parseFromString(xml, 'application/xml')
}

function kids(el: Element | null | undefined, name: string) {
  if (!el) return [] as Element[]
  return [...el.children].filter((child) => child.localName === name)
}

function first(el: Element | null | undefined, name: string) {
  return kids(el, name)[0] || null
}

function deep(el: Element | null | undefined, name: string) {
  if (!el) return [] as Element[]
  return [...el.getElementsByTagNameNS(W, name)]
}

function attr(el: Element | null | undefined, name: string, ns?: string) {
  if (!el) return ''
  if (ns) return el.getAttributeNS(ns, name) || el.getAttribute(name) || ''
  return el.getAttribute(name) || el.getAttribute(`w:${name}`) || ''
}

function twipToIn(value: string) {
  const number = Number(value)
  if (!number) return 0
  return number / 1440
}

function nearestPageSize(widthIn: number, heightIn: number): { pageSize: PageSize; orientation: Orientation } {
  const landscape = widthIn > heightIn
  const short = Math.min(widthIn, heightIn)
  const long = Math.max(widthIn, heightIn)
  let best: PageSize = 'letter'
  let bestDiff = Infinity
  for (const [id, size] of Object.entries(PAGE_SIZES) as [PageSize, { w: number; h: number }][]) {
    const diff = Math.abs(size.w - short) + Math.abs(size.h - long)
    if (diff < bestDiff) {
      best = id
      bestDiff = diff
    }
  }
  return { pageSize: best, orientation: landscape ? 'landscape' : 'portrait' }
}

function nearestMargins(t: number, r: number, b: number, l: number): MarginPreset {
  let best: MarginPreset = 'normal'
  let bestDiff = Infinity
  for (const [id, margin] of Object.entries(MARGINS) as [MarginPreset, { t: number; r: number; b: number; l: number }][]) {
    const diff = Math.abs(margin.t - t) + Math.abs(margin.r - r) + Math.abs(margin.b - b) + Math.abs(margin.l - l)
    if (diff < bestDiff) {
      best = id
      bestDiff = diff
    }
  }
  return best
}

/** Exact OOXML margins when they differ from the nearest preset (Word custom margins). */
function resolveImportedMargins(t: number, r: number, b: number, l: number) {
  const preset = nearestMargins(t, r, b, l)
  const m = MARGINS[preset]
  const exact =
    Math.abs(m.t - t) < 0.01 &&
    Math.abs(m.r - r) < 0.01 &&
    Math.abs(m.b - b) < 0.01 &&
    Math.abs(m.l - l) < 0.01
  if (exact) return { margins: preset, customMargin: null as null }
  return {
    margins: 'normal' as MarginPreset,
    customMargin: { t, r, b, l, label: 'Custom' }
  }
}

function bytesToDataUrl(bytes: Uint8Array, name: string) {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  const lower = name.toLowerCase()
  const mime = lower.endsWith('.png')
    ? 'image/png'
    : lower.endsWith('.gif')
      ? 'image/gif'
      : lower.endsWith('.bmp')
        ? 'image/bmp'
        : 'image/jpeg'
  return `data:${mime};base64,${btoa(binary)}`
}

function parseRels(xml: string) {
  const map: Record<string, { target: string; type: string }> = {}
  const doc = parseXml(xml)
  for (const rel of [...doc.getElementsByTagName('Relationship')]) {
    map[rel.getAttribute('Id') || ''] = {
      target: rel.getAttribute('Target') || '',
      type: rel.getAttribute('Type') || ''
    }
  }
  return map
}

function resolveTarget(target: string) {
  if (!target) return ''
  if (target.startsWith('/')) return target.replace(/^\//, '')
  if (target.startsWith('..')) return target.replace(/^\.\.\//, '')
  return `word/${target.replace(/^\.\//, '')}`
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function pStyleToTag(val: string) {
  const lower = val.toLowerCase()
  if (lower.includes('heading1') || lower === '1') return { tag: 'h1', className: '' }
  if (lower.includes('heading2') || lower === '2') return { tag: 'h2', className: '' }
  if (lower.includes('heading3') || lower === '3') return { tag: 'h3', className: '' }
  if (lower.includes('title') && !lower.includes('subtitle')) return { tag: 'p', className: 'title' }
  if (lower.includes('subtitle')) return { tag: 'p', className: 'subtitle' }
  if (lower.includes('quote')) return { tag: 'p', className: 'quote' }
  return { tag: 'p', className: '' }
}

function highlightColor(name: string) {
  const map: Record<string, string> = {
    yellow: '#FFFF00',
    green: '#00FF00',
    cyan: '#00FFFF',
    magenta: '#FF00FF',
    blue: '#0000FF',
    red: '#FF0000',
    darkBlue: '#000080',
    darkCyan: '#008080',
    darkGreen: '#008000',
    darkMagenta: '#800080',
    darkRed: '#800000',
    darkYellow: '#808000',
    darkGray: '#808080',
    lightGray: '#C0C0C0',
    black: '#000000'
  }
  return map[name] || ''
}

function runHtml(run: Element) {
  const rPr = first(run, 'rPr')
  const texts = deep(run, 't').map((node) => node.textContent || '').join('')
  const breaks = deep(run, 'br')
  if (breaks.some((node) => attr(node, 'type') === 'page')) return '<div data-page-break class="page-break"></div>'
  if (!texts && breaks.length) return '<br>'
  if (!texts) return ''

  let html = escapeHtml(texts)
  const style: string[] = []
  if (rPr) {
    if (first(rPr, 'b')) html = `<strong>${html}</strong>`
    if (first(rPr, 'i')) html = `<em>${html}</em>`
    if (first(rPr, 'u')) html = `<u>${html}</u>`
    if (first(rPr, 'strike') || first(rPr, 's')) html = `<s>${html}</s>`
    const vert = attr(first(rPr, 'vertAlign'), 'val')
    if (vert === 'superscript') html = `<sup>${html}</sup>`
    if (vert === 'subscript') html = `<sub>${html}</sub>`
    const color = attr(first(rPr, 'color'), 'val')
    if (color && color !== 'auto') style.push(`color:#${color}`)
    const sz = attr(first(rPr, 'sz'), 'val')
    if (sz) style.push(`font-size:${Number(sz) / 2}pt`)
    const font = attr(first(rPr, 'rFonts'), 'ascii') || attr(first(rPr, 'rFonts'), 'hAnsi')
    if (font) style.push(`font-family:${font}`)
    const highlight = attr(first(rPr, 'highlight'), 'val')
    const mark = highlightColor(highlight)
    if (mark) html = `<mark data-color="${mark}" style="background-color:${mark}">${html}</mark>`
    const shd = hexOf(attr(first(rPr, 'shd'), 'fill'))
    if (shd) html = `<mark data-color="#${shd}" style="background-color:#${shd}">${html}</mark>`
  }
  if (style.length) html = `<span style="${style.join(';')}">${html}</span>`
  return html
}

function hexOf(value: string) {
  if (!value || value === 'auto') return ''
  return value.replace('#', '')
}

function paragraphHtml(p: Element, images: Record<string, string>) {
  if (deep(p, 'br').some((node) => attr(node, 'type') === 'page') && !deep(p, 't').length) {
    return '<div data-page-break class="page-break"></div>'
  }

  const pPr = first(p, 'pPr')
  const styleVal = attr(first(pPr, 'pStyle'), 'val')
  const mapped = pStyleToTag(styleVal)
  const jc = attr(first(pPr, 'jc'), 'val')
  const align = jc === 'center' ? 'center' : jc === 'right' ? 'right' : jc === 'both' ? 'justify' : ''
  const indEl = first(pPr, 'ind')
  const left = twipToIn(attr(indEl, 'left'))
  const right = twipToIn(attr(indEl, 'right'))
  const firstLine = twipToIn(attr(indEl, 'firstLine'))
  const hanging = twipToIn(attr(indEl, 'hanging'))
  const line = Number(attr(first(pPr, 'spacing'), 'line'))
  const css: string[] = []
  if (align) css.push(`text-align:${align}`)
  if (left) css.push(`margin-left:${left}in`)
  if (right) css.push(`margin-right:${right}in`)
  if (firstLine) css.push(`text-indent:${firstLine}in`)
  if (hanging) css.push(`text-indent:${-hanging}in`)
  if (line) css.push(`line-height:${(line / 240).toFixed(2)}`)

  let inner = ''
  const walker = (el: Element) => {
    if (el.localName === 'hyperlink') {
      const href = attr(el, 'anchor') ? `#${attr(el, 'anchor')}` : ''
      const relId = attr(el, 'id', R) || attr(el, 'id')
      const body = [...el.children].map(walker).join('')
      return `<a href="${escapeHtml(href || relId || '#')}">${body}</a>`
    }
    if (el.localName === 'r') {
      const drawing = first(el, 'drawing') || first(el, 'pict')
      if (drawing) {
        const blip = drawing.getElementsByTagNameNS(A, 'blip')[0]
        const embed = attr(blip, 'embed', R) || attr(blip, 'embed')
        if (embed && images[embed]) return `<img src="${images[embed]}" />`
      }
      return runHtml(el)
    }
    if (el.localName === 'bookmarkStart' || el.localName === 'bookmarkEnd' || el.localName === 'pPr') return ''
    return [...el.children].map(walker).join('')
  }
  inner = [...p.children].map(walker).join('')
  if (mapped.tag === 'h1' || mapped.tag === 'h2' || mapped.tag === 'h3') {
    return `<${mapped.tag}${css.length ? ` style="${css.join(';')}"` : ''}>${inner || '<br>'}</${mapped.tag}>`
  }
  const classAttr = mapped.className ? ` class="${mapped.className}"` : ''
  const styleAttr = css.length ? ` style="${css.join(';')}"` : ''
  return `<p${classAttr}${styleAttr}>${inner || '<br>'}</p>`
}

function tableHtml(tbl: Element, images: Record<string, string>) {
  const rows = kids(tbl, 'tr')
  const body = rows
    .map((row) => {
      const cells = kids(row, 'tc')
      const tds = cells
        .map((cell) => {
          const tcPr = first(cell, 'tcPr')
          const span = attr(first(tcPr, 'gridSpan'), 'val')
          const inner = kids(cell, 'p').map((p) => paragraphHtml(p, images)).join('')
          return `<td${span ? ` colspan="${span}"` : ''}>${inner || '<p></p>'}</td>`
        })
        .join('')
      return `<tr>${tds}</tr>`
    })
    .join('')
  return `<table>${body}</table>`
}

function bodyHtml(body: Element, images: Record<string, string>) {
  let html = ''
  for (const child of [...body.children]) {
    if (child.localName === 'sectPr') continue
    if (child.localName === 'p') html += paragraphHtml(child, images)
    else if (child.localName === 'tbl') html += tableHtml(child, images)
    else if (child.localName === 'sdt') {
      const inner = child.getElementsByTagNameNS(W, 'sdtContent')[0] || child
      html += bodyHtml(inner, images)
    }
  }
  return html || '<p></p>'
}

function plainTextFromXml(xml: string) {
  const doc = parseXml(xml)
  return [...doc.getElementsByTagNameNS(W, 't')].map((node) => node.textContent || '').join(' ').trim()
}

export async function importDocxFile(file: File | Blob): Promise<WordDocMeta> {
  const zip = await JSZip.loadAsync(file)
  const embedded = zip.file(WORDFILE_PART)
  if (embedded) {
    try {
      const parsed = JSON.parse(await embedded.async('string'))
      if (parsed?.html || parsed?.json) {
        return {
          ...parsed,
          id: uid(),
          updatedAt: Date.now(),
          saveFormat: 'docx'
        }
      }
    } catch {
      // fall through to OOXML parse
    }
  }

  const documentXml = await zip.file('word/document.xml')?.async('string')
  if (!documentXml) throw new Error('This file is not a valid Word document.')
  const relsXml = (await zip.file('word/_rels/document.xml.rels')?.async('string')) || ''
  const rels = parseRels(relsXml)
  const images: Record<string, string> = {}

  for (const [id, rel] of Object.entries(rels)) {
    if (!rel.type.includes('/image')) continue
    const path = resolveTarget(rel.target)
    const part = zip.file(path)
    if (!part) continue
    const bytes = await part.async('uint8array')
    images[id] = bytesToDataUrl(bytes, rel.target)
  }

  const xml = parseXml(documentXml)
  const body = xml.getElementsByTagNameNS(W, 'body')[0]
  if (!body) throw new Error('This Word file has no document body.')

  const sect = deep(body, 'sectPr').pop() || null
  const pgSz = first(sect, 'pgSz')
  const pgMar = first(sect, 'pgMar')
  const widthIn = twipToIn(attr(pgSz, 'w')) || 8.5
  const heightIn = twipToIn(attr(pgSz, 'h')) || 11
  const page = nearestPageSize(widthIn, heightIn)
  if (attr(pgSz, 'orient') === 'landscape') page.orientation = 'landscape'
  const topIn = twipToIn(attr(pgMar, 'top')) || 1
  const rightIn = twipToIn(attr(pgMar, 'right')) || 1
  const bottomIn = twipToIn(attr(pgMar, 'bottom')) || 1
  const leftIn = twipToIn(attr(pgMar, 'left')) || 1
  const { margins, customMargin } = resolveImportedMargins(topIn, rightIn, bottomIn, leftIn)
  const headerFromTop = twipToIn(attr(pgMar, 'header')) || WORD_HEADER_FROM_TOP_IN
  const footerFromBottom = twipToIn(attr(pgMar, 'footer')) || WORD_FOOTER_FROM_BOTTOM_IN

  let header = ''
  let footer = ''
  for (const rel of Object.values(rels)) {
    if (rel.type.endsWith('/header') && !header) {
      const xmlText = await zip.file(resolveTarget(rel.target))?.async('string')
      if (xmlText) header = plainTextFromXml(xmlText)
    }
    if (rel.type.endsWith('/footer') && !footer) {
      const xmlText = await zip.file(resolveTarget(rel.target))?.async('string')
      if (xmlText) footer = plainTextFromXml(xmlText).replace(/\d+\s*$/, '').trim()
    }
  }

  const headerFooter = createHeaderFooterState({
    sections: [
      {
        headerFromTop,
        footerFromBottom
      }
    ]
  })

  return {
    id: uid(),
    title: file instanceof File ? file.name.replace(/\.(docx|doc)$/i, '') : 'Document1',
    html: bodyHtml(body, images),
    header,
    footer,
    showHeader: Boolean(header),
    showFooter: Boolean(footer),
    pageNumbers: false,
    pageSize: page.pageSize,
    orientation: page.orientation,
    margins,
    customMargin,
    headerFooter,
    updatedAt: Date.now(),
    saveFormat: 'docx'
  }
}
