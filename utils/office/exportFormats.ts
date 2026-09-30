/** Extra document export builders (GFG File Formats in MS Word). */

function stripTags(html: string) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function rtfEscape(text: string) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/[^\x00-\x7F]/g, (ch) => {
      const code = ch.charCodeAt(0)
      return code < 32768 ? `\\u${code}?` : `\\u${code - 65536}?`
    })
}

/** Rich Text Format — cross-platform basic formatting (GFG RTF). */
export function buildRtfBlob(title: string, html: string) {
  const plain = stripTags(html)
  const paras = plain.split(/\n/).map((line) => `${rtfEscape(line)}\\par`)
  const body = [
    '{\\rtf1\\ansi\\deff0',
    '{\\fonttbl{\\f0 Calibri;}}',
    `{\\info{\\title ${rtfEscape(title || 'Document')}}}`,
    '\\f0\\fs22',
    ...paras,
    '}'
  ].join('\n')
  return new Blob([body], { type: 'application/rtf' })
}

/** Word 2003 XML / flat XML document. */
export function buildWordXmlBlob(title: string, html: string) {
  const text = stripTags(html)
  const paras = text
    .split(/\n/)
    .map(
      (line) =>
        `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`
    )
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<?mso-application progid="Word.Document"?>
<w:wordDocument xmlns:w="http://schemas.microsoft.com/office/word/2003/wordml">
  <w:body>
    <w:p><w:r><w:t>${escapeXml(title || 'Document')}</w:t></w:r></w:p>
    ${paras}
  </w:body>
</w:wordDocument>`
  return new Blob([xml], { type: 'application/xml' })
}

function escapeXml(value: string) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Single-file web archive (MHTML / MHT). */
export function buildMhtmlBlob(title: string, html: string) {
  const boundary = '----=_NextPart_WordFile'
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeXml(title)}</title></head><body>${html}</body></html>`
  const source = [
    'MIME-Version: 1.0',
    `Content-Type: multipart/related; boundary="${boundary}"`,
    `Subject: ${title || 'Document'}`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: 8bit',
    'Content-Location: file:///document.html',
    '',
    page,
    '',
    `--${boundary}--`,
    ''
  ].join('\r\n')
  return new Blob([source], { type: 'message/rfc822' })
}

/** Minimal OpenDocument Text (.odt) zip package. */
export async function buildOdtBlob(title: string, html: string) {
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  const text = stripTags(html)
  const paras = text
    .split(/\n/)
    .filter((line) => line.length)
    .map((line) => `<text:p>${escapeXml(line)}</text:p>`)
    .join('')

  zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' })
  zip.file(
    'META-INF/manifest.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`
  )
  zip.file(
    'meta.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0">
  <office:meta><dc:title>${escapeXml(title || 'Document')}</dc:title></office:meta>
</office:document-meta>`
  )
  zip.file(
    'styles.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"/>`
  )
  zip.file(
    'content.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
  <office:body><office:text>
    <text:h text:outline-level="1">${escapeXml(title || 'Document')}</text:h>
    ${paras || '<text:p/>'}
  </office:text></office:body>
</office:document-content>`
  )

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.oasis.opendocument.text',
    compression: 'DEFLATE'
  })
}

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

type SheetCell = { text: string; header: boolean }

/** Column letter for a zero-based index (0 → A, 26 → AA). */
function columnName(index: number) {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  }
  return name
}

/** Excel sheet names: max 31 chars, no []:*?/\ and unique within the workbook. */
function sheetName(raw: string, used: Set<string>) {
  const base = (raw.replace(/[[\]:*?/\\]/g, '').trim() || 'Sheet').slice(0, 31)
  let name = base
  for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base.slice(0, 31 - String(i).length - 1)} ${i}`
  used.add(name.toLowerCase())
  return name
}

function tableRows(table: HTMLTableElement): SheetCell[][] {
  return Array.from(table.rows).map((row) =>
    Array.from(row.cells).map((cell) => ({
      text: (cell.innerText || cell.textContent || '').replace(/ /g, ' ').trim(),
      header: cell.tagName === 'TH'
    }))
  )
}

function sheetXml(rows: SheetCell[][]) {
  const body = rows
    .map((cells, r) => {
      const xmlCells = cells
        .map((cell, c) => {
          if (!cell.text) return ''
          const ref = `${columnName(c)}${r + 1}`
          const style = cell.header ? ' s="1"' : ''
          // Plain numbers become numeric cells so Excel can sum/sort them.
          if (/^-?\d+(\.\d+)?$/.test(cell.text) && cell.text.length < 16) {
            return `<c r="${ref}"${style}><v>${cell.text}</v></c>`
          }
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(cell.text)}</t></is></c>`
        })
        .join('')
      return `<row r="${r + 1}">${xmlCells}</row>`
    })
    .join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`
}

/**
 * Excel workbook — one sheet per table in the document.
 * A document without tables exports its paragraphs, one per row, in column A.
 */
export async function buildXlsxBlob(title: string, html: string) {
  const JSZip = (await import('jszip')).default
  const container = document.createElement('div')
  container.innerHTML = html || ''
  const tables = Array.from(container.querySelectorAll('table')).filter((t) => !t.parentElement?.closest('table'))

  const used = new Set<string>()
  const sheets = tables.length
    ? tables.map((table, i) => ({ name: sheetName(`Table ${i + 1}`, used), rows: tableRows(table) }))
    : [
        {
          name: sheetName(title || 'Document', used),
          rows: stripTags(html)
            .split(/\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => [{ text: line, header: false }])
        }
      ]

  const zip = new JSZip()
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`
  )
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  )
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheets.map((sheet, i) => `<sheet name="${escapeXml(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
</workbook>`
  )
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  )
  // Style 0 = normal, style 1 = bold (table header cells).
  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
</styleSheet>`
  )
  sheets.forEach((sheet, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheet.rows)))

  return zip.generateAsync({ type: 'blob', mimeType: XLSX_MIME, compression: 'DEFLATE' })
}

export { stripTags }
