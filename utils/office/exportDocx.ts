import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  convertInchesToTwip
} from 'docx'
import JSZip from 'jszip'
import { getPageMetrics } from '~/utils/pageMetrics'
import {
  WORD_FOOTER_FROM_BOTTOM_IN,
  WORD_HEADER_FROM_TOP_IN
} from '~/constants/wordBehavior'
import { WORD_STYLE_SPECS, canonicalFont } from '~/utils/fonts'
import type { WordDocMeta } from '~/types/word'

export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
export const WORDFILE_PART = 'word/wordfile.json'

const CELL_BORDER = { style: BorderStyle.SINGLE, size: 4, color: '000000' }
const CELL_BORDERS = {
  top: CELL_BORDER,
  bottom: CELL_BORDER,
  left: CELL_BORDER,
  right: CELL_BORDER
}

type JsonNode = {
  type?: string
  text?: string
  attrs?: Record<string, any>
  marks?: { type: string; attrs?: Record<string, any> }[]
  content?: JsonNode[]
}

type NumberingSpec = { reference: string; levels: any[] }

function hexColor(value: string | undefined | null) {
  if (!value) return undefined
  const raw = String(value).trim()
  const match = raw.match(/#?([0-9a-f]{3,8})/i)
  if (!match) return undefined
  let hex = match[1].toUpperCase()
  if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('')
  if (hex.length === 8) hex = hex.slice(0, 6)
  return hex
}

function fontSizeHalfPoints(value: string | undefined | null, fallback = 22) {
  if (!value) return fallback
  const raw = String(value).trim()
  const number = parseFloat(raw)
  if (!number) return fallback
  if (raw.endsWith('px')) return Math.round(number * 0.75 * 2)
  return Math.round(number * 2)
}

function lineTwips(value: string | undefined | null) {
  if (!value) return 259
  const number = parseFloat(value)
  if (!number) return 259
  return Math.round(number * 240)
}

function alignOf(value: string | undefined | null) {
  if (value === 'center') return AlignmentType.CENTER
  if (value === 'right') return AlignmentType.RIGHT
  if (value === 'justify') return AlignmentType.JUSTIFIED
  return AlignmentType.LEFT
}

function headingLevel(level: number) {
  if (level === 2) return HeadingLevel.HEADING_2
  if (level >= 3) return HeadingLevel.HEADING_3
  return HeadingLevel.HEADING_1
}

function styleSpec(className: string | undefined | null) {
  if (!className) return null
  const id = String(className).split(/\s+/).find((item) => WORD_STYLE_SPECS[item])
  return id ? { id, spec: WORD_STYLE_SPECS[id] } : null
}

function decodeDataUrl(src: string) {
  const match = src.match(/^data:([^;]+);base64,(.+)$/)
  if (!match) return null
  const mime = match[1]
  const binary = atob(match[2])
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  const type = mime.includes('png')
    ? 'png'
    : mime.includes('gif')
      ? 'gif'
      : mime.includes('bmp')
        ? 'bmp'
        : 'jpg'
  return { bytes, type: type as 'png' | 'jpg' | 'gif' | 'bmp' }
}

async function bytesFromSrc(src: string) {
  if (!src) return null
  if (src.startsWith('data:')) return decodeDataUrl(src)
  try {
    const response = await fetch(src)
    const buffer = await response.arrayBuffer()
    const mime = response.headers.get('content-type') || ''
    const type = mime.includes('png')
      ? 'png'
      : mime.includes('gif')
        ? 'gif'
        : mime.includes('bmp')
          ? 'bmp'
          : 'jpg'
    return { bytes: new Uint8Array(buffer), type: type as 'png' | 'jpg' | 'gif' | 'bmp' }
  } catch {
    return null
  }
}

function imageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve({ width: 400, height: 300 })
      return
    }
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth || 400, height: image.naturalHeight || 300 })
    image.onerror = () => resolve({ width: 400, height: 300 })
    image.src = src
  })
}

function bulletLevels(twip: number) {
  return Array.from({ length: 9 }, (_, level) => ({
    level,
    format: LevelFormat.BULLET,
    text: ['\u2022', 'o', '\u25AA'][level % 3],
    alignment: AlignmentType.LEFT,
    style: {
      paragraph: {
        indent: { left: twip * (level + 1), hanging: convertInchesToTwip(0.25) }
      }
    }
  }))
}

function numberLevels(twip: number) {
  return Array.from({ length: 9 }, (_, level) => ({
    level,
    format: LevelFormat.DECIMAL,
    text: `%${level + 1}.`,
    alignment: AlignmentType.LEFT,
    style: {
      paragraph: {
        indent: { left: twip * (level + 1), hanging: convertInchesToTwip(0.25) }
      }
    }
  }))
}

function runFromMarks(text: string, marks: JsonNode['marks'] = []) {
  const options: Record<string, any> = { text }
  for (const mark of marks || []) {
    if (mark.type === 'bold') options.bold = true
    else if (mark.type === 'italic') options.italics = true
    else if (mark.type === 'underline') options.underline = { type: UnderlineType.SINGLE }
    else if (mark.type === 'strike') options.strike = true
    else if (mark.type === 'subscript') options.subScript = true
    else if (mark.type === 'superscript') options.superScript = true
    else if (mark.type === 'textStyle') {
      if (mark.attrs?.fontFamily) options.font = canonicalFont(mark.attrs.fontFamily)
      if (mark.attrs?.fontSize) options.size = fontSizeHalfPoints(mark.attrs.fontSize)
      const color = hexColor(mark.attrs?.color)
      if (color) options.color = color
    } else if (mark.type === 'highlight') {
      const fill = hexColor(mark.attrs?.color) || 'FFFF00'
      options.shading = { type: ShadingType.CLEAR, fill }
    }
  }
  return new TextRun(options)
}

export async function buildDocxBlob(doc: WordDocMeta) {
  const metrics = getPageMetrics(doc.pageSize || 'letter', doc.orientation || 'portrait', doc.margins || 'normal', doc.customMargin)
  const json = (doc.json || { type: 'doc', content: [] }) as JsonNode
  const numbering: NumberingSpec[] = []
  const footnotes: Record<string, { children: Paragraph[] }> = {}
  const endnoteBlocks: any[] = []
  let footnoteId = 1
  let listCount = 0
  const maxImageWidth = Math.max(120, metrics.contentWidthIn * 96)

  function addList(ordered: boolean) {
    listCount += 1
    const reference = `${ordered ? 'num' : 'bul'}-${listCount}`
    numbering.push({
      reference,
      levels: ordered ? numberLevels(convertInchesToTwip(0.5)) : bulletLevels(convertInchesToTwip(0.5))
    })
    return reference
  }

  async function inlineChildren(nodes: JsonNode[] = []): Promise<any[]> {
    const children: any[] = []
    for (const node of nodes) {
      if (node.type === 'text') {
        const link = (node.marks || []).find((mark) => mark.type === 'link')
        const run = runFromMarks(node.text || '', node.marks)
        if (link?.attrs?.href) {
          children.push(new ExternalHyperlink({ children: [run], link: String(link.attrs.href) }))
        } else {
          children.push(run)
        }
      } else if (node.type === 'hardBreak') {
        children.push(new TextRun({ break: 1 }))
      } else if (node.type === 'footnoteRef') {
        const text = String(node.attrs?.text || '')
        if (node.attrs?.kind === 'endnote') {
          const number = String(node.attrs?.number || endnoteBlocks.length + 1)
          children.push(new TextRun({ text: number, superScript: true }))
          endnoteBlocks.push(
            new Paragraph({
              spacing: { after: 80 },
              children: [new TextRun({ text: `${number}. ${text}` })]
            })
          )
        } else {
          const id = footnoteId++
          footnotes[String(id)] = { children: [new Paragraph({ children: [new TextRun(text)] })] }
          children.push(new FootnoteReferenceRun(id))
        }
      } else if (node.type === 'citationRef') {
        children.push(new TextRun({ text: String(node.attrs?.label || '(Citation)'), italics: true, color: '2F5496' }))
      } else if (node.content) {
        children.push(...(await inlineChildren(node.content)))
      }
    }
    return children
  }

  async function imageParagraph(node: JsonNode, extra: Record<string, any> = {}) {
    const src = String(node.attrs?.src || '')
    const data = await bytesFromSrc(src)
    if (!data) return [new Paragraph({ children: [new TextRun(node.attrs?.alt || '[image]')] })]
    const natural = await imageSize(src)
    const scale = Math.min(1, maxImageWidth / Math.max(natural.width, 1))
    return [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 160 },
        ...extra,
        children: [
          new ImageRun({
            type: data.type,
            data: data.bytes,
            transformation: {
              width: Math.max(32, Number(node.attrs?.width) || Math.round(natural.width * scale)),
              height: Math.max(32, Number(node.attrs?.height) || Math.round(natural.height * scale)),
              rotation: Number(node.attrs?.rotate) || 0,
              flip: {
                horizontal: Boolean(node.attrs?.flipH),
                vertical: Boolean(node.attrs?.flipV)
              }
            },
            altText: { title: node.attrs?.title || 'Image', description: node.attrs?.alt || 'Image', name: 'Image' }
          })
        ]
      })
    ]
  }

  function paragraphOptions(node: JsonNode, extra: Record<string, any> = {}) {
    const styled = styleSpec(node.attrs?.class)
    const isHeading = node.type === 'heading' || styled?.id === 'title' || /^heading[1-3]$/.test(styled?.id || '')
    const isReference = styled?.id === 'reference' || node.attrs?.class === 'reference'
    const options: Record<string, any> = {
      alignment: alignOf(node.attrs?.textAlign),
      spacing: {
        after: styled?.id === 'no-spacing' ? 0 : isHeading ? 80 : 160,
        before: isHeading ? (Number(node.attrs?.level) === 1 || styled?.id === 'heading1' ? 240 : 160) : 0,
        line: lineTwips(node.attrs?.lineHeight),
        lineRule: 'auto'
      },
      // Word paragraph pagination — professional academic docs
      widowControl: true,
      keepNext: isHeading,
      keepLines: isHeading || Boolean(node.attrs?.keepLines),
      ...extra
    }
    if (node.attrs?.indent || node.attrs?.firstLine || node.attrs?.rightIndent || isReference) {
      const left = Number(node.attrs?.indent) || (isReference ? 0.5 : 0)
      const firstLine = Number(node.attrs?.firstLine) || (isReference ? -0.5 : 0)
      const right = Number(node.attrs?.rightIndent) || 0
      options.indent = {
        left: convertInchesToTwip(left),
        right: right ? convertInchesToTwip(right) : undefined,
        firstLine: firstLine > 0 ? convertInchesToTwip(firstLine) : undefined,
        hanging: firstLine < 0 ? convertInchesToTwip(-firstLine) : isReference ? convertInchesToTwip(0.5) : undefined
      }
    }
    if (node.type === 'heading') options.heading = headingLevel(Number(node.attrs?.level) || 1)
    else if (styled?.id === 'title') options.heading = HeadingLevel.TITLE
    else if (styled?.id === 'quote') options.run = { italics: true }
    return options
  }

  async function fromBlock(node: JsonNode, extra: Record<string, any> = {}): Promise<any[]> {
    if (!node) return []
    if (node.type === 'paragraph') {
      const children = await inlineChildren(node.content)
      const styled = styleSpec(node.attrs?.class)
      if (styled?.spec && !children.length) {
        return [new Paragraph({ ...paragraphOptions(node, extra), children: [new TextRun('')] })]
      }
      if (styled?.spec) {
        children.unshift(
          new TextRun({
            text: '',
            font: styled.spec.fontFamily,
            size: fontSizeHalfPoints(styled.spec.fontSize),
            color: hexColor(styled.spec.color),
            italics: styled.spec.italic
          })
        )
      }
      return [new Paragraph({ ...paragraphOptions(node, extra), children: children.length ? children : [new TextRun('')] })]
    }
    if (node.type === 'heading') {
      const children = await inlineChildren(node.content)
      const level = Number(node.attrs?.level) || 1
      const spec = WORD_STYLE_SPECS[`heading${level}`]
      return [
        new Paragraph({
          ...paragraphOptions(node, extra),
          heading: headingLevel(level),
          children: children.length
            ? children
            : [
                new TextRun({
                  text: '',
                  font: spec?.fontFamily || 'Calibri Light',
                  size: fontSizeHalfPoints(spec?.fontSize, 32)
                })
              ]
        })
      ]
    }
    if (node.type === 'image') return imageParagraph(node, extra)
    if (node.type === 'autoPageGap') return []
    if (node.type === 'pageBreak') return [new Paragraph({ children: [new PageBreak()] })]
    if (node.type === 'horizontalRule') {
      return [
        new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'BFBFBF', space: 1 } },
          spacing: { after: 200 },
          children: [new TextRun('')]
        })
      ]
    }
    if (node.type === 'blockquote') {
      const blocks: any[] = []
      for (const child of node.content || []) {
        blocks.push(...(await fromBlock(child, { indent: { left: convertInchesToTwip(0.5) } })))
      }
      return blocks
    }
    if (node.type === 'codeBlock') {
      const text = (node.content || []).map((item) => item.text || '').join('')
      return text.split('\n').map(
        (line) =>
          new Paragraph({
            shading: { type: ShadingType.CLEAR, fill: 'F3F3F3' },
            spacing: { after: 0, line: 240 },
            children: [new TextRun({ text: line || ' ', font: 'Courier New', size: 20 })]
          })
      )
    }
    if (node.type === 'captionBlock') {
      const text = `${node.attrs?.kind || 'Figure'} ${node.attrs?.number || 1}: ${node.attrs?.text || ''}`
      return [new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text, italics: true })] })]
    }
    if (node.type === 'refBlock') {
      const blocks: any[] = []
      for (const child of node.content || []) blocks.push(...(await fromBlock(child)))
      return blocks
    }
    if (node.type === 'table') return [await fromTable(node)]
    if (node.type === 'bulletList' || node.type === 'orderedList') return fromList(node, addList(node.type === 'orderedList'), 0)
    if (node.type === 'listItem') {
      const blocks: any[] = []
      for (const child of node.content || []) blocks.push(...(await fromBlock(child, extra)))
      return blocks
    }
    if (node.content) {
      const blocks: any[] = []
      for (const child of node.content) blocks.push(...(await fromBlock(child, extra)))
      return blocks
    }
    return []
  }

  async function fromList(node: JsonNode, reference: string, level: number): Promise<any[]> {
    const blocks: any[] = []
    for (const item of node.content || []) {
      let first = true
      for (const child of item.content || []) {
        if (child.type === 'bulletList' || child.type === 'orderedList') {
          const nestedRef = child.type === node.type ? reference : addList(child.type === 'orderedList')
          blocks.push(...(await fromList(child, nestedRef, level + 1)))
        } else {
          blocks.push(
            ...(await fromBlock(child, first ? { numbering: { reference, level } } : { indent: { left: convertInchesToTwip(0.5 * (level + 2)) } }))
          )
          first = false
        }
      }
    }
    return blocks
  }

  async function fromTable(node: JsonNode) {
    const rows = []
    let rowIndex = 0
    for (const row of node.content || []) {
      const cells = []
      const isHeader = rowIndex === 0 || row.content?.some((c) => c.type === 'tableHeader')
      for (const cell of row.content || []) {
        const blocks: any[] = []
        for (const child of cell.content || []) blocks.push(...(await fromBlock(child)))
        const colwidth = Array.isArray(cell.attrs?.colwidth) ? cell.attrs.colwidth[0] : null
        cells.push(
          new TableCell({
            borders: CELL_BORDERS,
            columnSpan: Number(cell.attrs?.colspan) > 1 ? Number(cell.attrs.colspan) : undefined,
            rowSpan: Number(cell.attrs?.rowspan) > 1 ? Number(cell.attrs.rowspan) : undefined,
            width: colwidth ? { size: Math.round(Number(colwidth) * 15), type: WidthType.DXA } : undefined,
            children: blocks.length ? blocks : [new Paragraph({})]
          })
        )
      }
      rows.push(
        new TableRow({
          children: cells,
          cantSplit: true,
          tableHeader: isHeader && rowIndex === 0
        })
      )
      rowIndex += 1
    }
    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rows.length ? rows : [new TableRow({ children: [new TableCell({ children: [new Paragraph({})] })] })]
    })
  }

  const children: any[] = []
  for (const node of json.content || []) children.push(...(await fromBlock(node)))
  if (endnoteBlocks.length) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Endnotes')] }))
    children.push(...endnoteBlocks)
  }
  if (!children.length) children.push(new Paragraph({}))

  const headerChildren = []
  const footerChildren = []
  const hfSection = doc.headerFooter?.sections?.[0]
  const stripHtml = (html) =>
    String(html || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const headerText = stripHtml(hfSection?.headers?.primary) || (doc.showHeader ? doc.header : '')
  const footerText = stripHtml(hfSection?.footers?.primary) || (doc.showFooter ? doc.footer : '')
  if (headerText) headerChildren.push(new Paragraph({ children: [new TextRun({ text: headerText, size: 20, color: '666666' })] }))
  if (footerText) {
    footerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: footerText, size: 20, color: '666666' })]
      })
    )
  }
  const pageNumbersOn = Boolean(doc.pageNumbers || hfSection?.pageNumber?.enabled)
  if (pageNumbersOn) {
    const alignSrc = hfSection?.pageNumber?.align || doc.pageNumberAlign
    const align =
      alignSrc === 'left'
        ? AlignmentType.LEFT
        : alignSrc === 'right'
          ? AlignmentType.RIGHT
          : AlignmentType.CENTER
    const styleId = hfSection?.pageNumber?.style || doc.pageNumberStyle || 'plain'
    const bold = styleId === 'bold' || styleId === 'circle'
    const size = styleId === 'bold' ? 28 : 22
    const runs: TextRun[] = []
    if (styleId === 'brackets') {
      runs.push(new TextRun({ text: '[', size, bold }))
      runs.push(new TextRun({ children: [PageNumber.CURRENT], size, bold }))
      runs.push(new TextRun({ text: ']', size, bold }))
    } else if (styleId === 'pageXofY') {
      runs.push(new TextRun({ text: 'Page ', size, color: '404040' }))
      runs.push(new TextRun({ children: [PageNumber.CURRENT], size, color: '404040' }))
      runs.push(new TextRun({ text: ' of ', size, color: '404040' }))
      runs.push(new TextRun({ children: [PageNumber.TOTAL_PAGES], size, color: '404040' }))
    } else {
      runs.push(new TextRun({ children: [PageNumber.CURRENT], size, bold }))
    }
    if (styleId === 'accentBar') {
      const bar = new Paragraph({
        border: { bottom: { style: BorderStyle.SINGLE, size: 24, color: '2B579A', space: 4 } },
        children: [new TextRun('')]
      })
      const para = new Paragraph({ alignment: align, children: runs })
      if ((hfSection?.pageNumber?.position || doc.pageNumberPosition) === 'top') {
        headerChildren.push(para, bar)
      } else {
        footerChildren.push(bar, para)
      }
    } else {
      const para = new Paragraph({ alignment: align, children: runs })
      if ((hfSection?.pageNumber?.position || doc.pageNumberPosition) === 'top') headerChildren.push(para)
      else footerChildren.push(para)
    }
  }

  const document = new Document({
    creator: 'WordFile',
    title: doc.title || 'Document1',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22 },
          paragraph: {
            spacing: { after: 160, line: 259 },
            widowControl: true
          }
        }
      }
    },
    numbering: numbering.length ? { config: numbering } : undefined,
    footnotes: Object.keys(footnotes).length ? footnotes : undefined,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertInchesToTwip(metrics.widthIn),
              height: convertInchesToTwip(metrics.heightIn),
              orientation: doc.orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT
            },
            margin: {
              top: convertInchesToTwip(metrics.margin.t),
              right: convertInchesToTwip(metrics.margin.r),
              bottom: convertInchesToTwip(metrics.margin.b),
              left: convertInchesToTwip(metrics.margin.l),
              header: convertInchesToTwip(hfSection?.headerFromTop ?? WORD_HEADER_FROM_TOP_IN),
              footer: convertInchesToTwip(hfSection?.footerFromBottom ?? WORD_FOOTER_FROM_BOTTOM_IN)
            }
          }
        },
        headers: headerChildren.length ? { default: new Header({ children: headerChildren }) } : undefined,
        footers: footerChildren.length ? { default: new Footer({ children: footerChildren }) } : undefined,
        children
      }
    ]
  })

  const blob = await Packer.toBlob(document)
  const zip = await JSZip.loadAsync(blob)
  zip.file(WORDFILE_PART, JSON.stringify({ ...doc, saveFormat: 'docx' }))
  const types = (await zip.file('[Content_Types].xml')?.async('string')) || ''
  if (types && !types.includes('wordfile.json')) {
    zip.file(
      '[Content_Types].xml',
      types.replace('</Types>', '<Override PartName="/word/wordfile.json" ContentType="application/json"/></Types>')
    )
  }
  return zip.generateAsync({ type: 'blob', mimeType: DOCX_MIME })
}
