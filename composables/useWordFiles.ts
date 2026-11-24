import type { SaveFormat, WordDocMeta } from '~/types/word'
import { buildDocxBlob, DOCX_MIME } from '~/utils/office/exportDocx'
import { importDocxFile } from '~/utils/office/importDocx'
import { buildPdfBlob } from '~/utils/office/exportPdf'
import {
  buildMhtmlBlob,
  buildOdtBlob,
  buildRtfBlob,
  buildWordXmlBlob,
  buildXlsxBlob,
  XLSX_MIME,
  stripTags
} from '~/utils/office/exportFormats'

export type { SaveFormat }

const STORAGE_KEY = 'wordfile.library.v1'

/** GFG File Formats in MS Word — Save As types WordFile supports. */
export const SAVE_TYPES = [
  { id: 'docx', label: 'Word Document (*.docx)', ext: '.docx', mime: DOCX_MIME },
  { id: 'docm', label: 'Word Macro-Enabled Document (*.docm)', ext: '.docm', mime: 'application/vnd.ms-word.document.macroEnabled.12' },
  { id: 'doc', label: 'Word 97-2003 Document (*.doc)', ext: '.doc', mime: 'application/msword' },
  { id: 'dotx', label: 'Word Template (*.dotx)', ext: '.dotx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.template' },
  { id: 'dot', label: 'Word 97-2003 Template (*.dot)', ext: '.dot', mime: 'application/msword' },
  { id: 'pdf', label: 'PDF (*.pdf)', ext: '.pdf', mime: 'application/pdf' },
  { id: 'rtf', label: 'Rich Text Format (*.rtf)', ext: '.rtf', mime: 'application/rtf' },
  { id: 'odt', label: 'OpenDocument Text (*.odt)', ext: '.odt', mime: 'application/vnd.oasis.opendocument.text' },
  { id: 'html', label: 'Web Page (*.html)', ext: '.html', mime: 'text/html' },
  { id: 'mhtml', label: 'Single File Web Page (*.mhtml)', ext: '.mhtml', mime: 'message/rfc822' },
  { id: 'xlsx', label: 'Excel Workbook - tables (*.xlsx)', ext: '.xlsx', mime: XLSX_MIME },
  { id: 'xml', label: 'Word XML Document (*.xml)', ext: '.xml', mime: 'application/xml' },
  { id: 'txt', label: 'Plain Text (*.txt)', ext: '.txt', mime: 'text/plain' }
] as const

export function sanitizeFilename(value: string) {
  const trimmed = String(value || 'Document1').trim() || 'Document1'
  return trimmed
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\.(docx|docm|doc|dotx|dot|pdf|html|htm|mhtml|mht|rtf|txt|xml|odt|xlsx|json)$/i, '')
}

export function filenameWithExt(title: string, format: SaveFormat = 'docx') {
  const type = SAVE_TYPES.find((item) => item.id === format) || SAVE_TYPES[0]
  return `${sanitizeFilename(title)}${type.ext}`
}

export const TEMPLATES: { id: string; name: string; description: string; html: string }[] = [
  {
    id: 'blank',
    name: 'Blank document',
    description: 'Start from a clean page',
    html: '<p></p>'
  },
  {
    id: 'singlespace',
    name: 'Single spaced (blank)',
    description: 'Blank page with no extra paragraph spacing',
    html: '<p class="no-spacing"></p>'
  },
  {
    id: 'nursing',
    name: 'Modern nursing resume',
    description: 'Clinical resume layout',
    html: `<p class="title">Your Name, RN</p>
<p class="subtitle">Registered Nurse  ·  City, Country  ·  email@example.com  ·  (555) 000-0000</p>
<h2>Professional summary</h2>
<p>Compassionate registered nurse with experience in patient care, charting, and interdisciplinary teamwork.</p>
<h2>Licensure and certifications</h2>
<ul><li>Registered Nurse, license number</li><li>BLS / ACLS</li></ul>
<h2>Experience</h2>
<p><strong>Staff Nurse</strong> — Hospital Name<br>Dates of employment</p>
<ul><li>Assessed patients, administered medications, and documented care in the EHR.</li><li>Collaborated with physicians and allied health staff on care plans.</li></ul>
<h2>Education</h2>
<p><strong>Bachelor of Science in Nursing</strong> — School Name</p>`
  },
  {
    id: 'cfo',
    name: 'Simple CFO resume',
    description: 'Finance executive resume',
    html: `<p class="title">Your Name</p>
<p class="subtitle">Chief Financial Officer  ·  email@example.com  ·  City, Country</p>
<h2>Profile</h2>
<p>Finance leader with experience in reporting, forecasting, and controls.</p>
<h2>Experience</h2>
<p><strong>Chief Financial Officer</strong> — Company<br>Dates of employment</p>
<ul><li>Led budgeting, audit, and investor reporting.</li><li>Improved cash flow and cost controls with a measurable result.</li></ul>
<h2>Education</h2>
<p><strong>MBA / CPA</strong> — School Name</p>`
  },
  {
    id: 'cover',
    name: 'Blue business cover letter',
    description: 'Cover letter with a blue heading',
    html: `<h1>Your Name</h1>
<p class="subtitle">City, Country  ·  email@example.com  ·  phone</p>
<p>${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
<p>Hiring Manager<br>Company Name</p>
<p>Dear Hiring Manager,</p>
<p>I am writing to apply for the role at your organization. This letter highlights the experience that matches the position.</p>
<p>I would welcome the chance to discuss how I can contribute to your team.</p>
<p>Sincerely,</p>
<p>Your Name</p>`
  },
  {
    id: 'welcome',
    name: 'Welcome to Word',
    description: 'A short getting-started page',
    html: `<h1>Welcome to Word</h1>
<p class="subtitle">Create, format and save documents that open in Microsoft Word.</p>
<h2>Get started</h2>
<p>Type on this page. Use the Home tab for font and paragraph tools, Insert for tables and pictures, and File to save a .docx.</p>
<h2>Tips</h2>
<ul><li>Ctrl+S saves a Word document.</li><li>Ctrl+Enter inserts a page break.</li><li>Heading 1–3 build a table of contents on the References tab.</li></ul>`
  },
  {
    id: 'report',
    name: 'Report',
    description: 'Title, headings and body text',
    html: `<h1>Report Title</h1>
<p class="subtitle">Prepared for the team  ·  ${new Date().toLocaleDateString()}</p>
<h2>Executive summary</h2>
<p>Summarize the purpose of this document, the key findings, and the recommended next steps. Keep this section short so a reader can understand the report in under a minute.</p>
<h2>Background</h2>
<p>Describe the context. What problem are you solving, and why does it matter now?</p>
<h2>Findings</h2>
<p>List the main findings. Use headings and lists so the page stays easy to scan.</p>
<ul><li>Finding one with a short supporting sentence.</li><li>Finding two with a short supporting sentence.</li><li>Finding three with a short supporting sentence.</li></ul>
<h2>Recommendations</h2>
<p>Close with clear, actionable recommendations.</p>`
  },
  {
    id: 'letter',
    name: 'Letter',
    description: 'Business letter layout',
    html: `<p>${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
<p></p>
<p>Recipient Name<br>Title<br>Company<br>Address</p>
<p></p>
<p>Dear Recipient,</p>
<p>Write the opening paragraph of your letter here. State the reason you are writing in the first sentence, then add any supporting detail.</p>
<p>Use this paragraph for additional information, a request, or next steps.</p>
<p>Sincerely,</p>
<p></p>
<p>Your Name<br>Your Title</p>`
  },
  {
    id: 'resume',
    name: 'Resume',
    description: 'Simple professional resume',
    html: `<h1 style="text-align:center">Your Name</h1>
<p style="text-align:center">City, Country  ·  email@example.com  ·  (555) 000-0000</p>
<h2>Experience</h2>
<p><strong>Job Title</strong> — Company Name<br>Dates of employment</p>
<ul><li>Describe an accomplishment with a measurable result.</li><li>Describe an accomplishment with a measurable result.</li></ul>
<h2>Education</h2>
<p><strong>Degree</strong> — School Name<br>Graduation year</p>
<h2>Skills</h2>
<p>Skill one  ·  Skill two  ·  Skill three  ·  Skill four</p>`
  },
  {
    id: 'flyer',
    name: 'Event flyer',
    description: 'Bold one-page event promo (GFG flyer)',
    html: `<p class="title" style="text-align:center;color:#2b579a">YOU'RE INVITED</p>
<p class="subtitle" style="text-align:center">Community Open House</p>
<p style="text-align:center;font-size:14pt">Saturday · 6:00 PM</p>
<p style="text-align:center">123 Main Street<br>Refreshments · Activities · Giveaways</p>
<p style="text-align:center"><strong>RSVP:</strong> hello@example.com</p>`
  },
  {
    id: 'businesscard',
    name: 'Business card',
    description: 'Printable business card layout',
    html: `<table class="table-grid" style="width:3.5in"><tr><td style="padding:16px">
<p style="margin:0;font-size:14pt;color:#2b579a"><strong>Your Name</strong></p>
<p style="margin:4px 0;font-size:10pt">Title · Company</p>
<p style="margin:8px 0 0;font-size:9pt">email@example.com<br>(555) 000-0000<br>www.example.com</p>
</td></tr></table>`
  }
]

export function templateById(id: string) {
  return TEMPLATES.find((item) => item.id === id) || TEMPLATES[0]
}

function readLibrary(): WordDocMeta[] {
  if (!import.meta.client) return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLibrary(docs: WordDocMeta[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(docs))
}

export function useWordFiles() {
  const library = useState<WordDocMeta[]>('word-library', () => [])

  onMounted(() => {
    library.value = readLibrary()
  })

  function persist() {
    writeLibrary(library.value)
  }

  function saveDocument(partial: Omit<WordDocMeta, 'updatedAt'> & { updatedAt?: number }) {
    const doc: WordDocMeta = { ...partial, updatedAt: Date.now() }
    const idx = library.value.findIndex((d) => d.id === doc.id)
    if (idx >= 0) library.value.splice(idx, 1, doc)
    else library.value.unshift(doc)
    library.value.sort((a, b) => b.updatedAt - a.updatedAt)
    persist()
    return doc
  }

  function deleteDocument(id: string) {
    library.value = library.value.filter((d) => d.id !== id)
    persist()
  }

  async function buildSaveBlob(doc: WordDocMeta, format: SaveFormat = 'docx') {
    const title = doc.title || 'Document1'
    const html = doc.html || ''

    if (format === 'txt') {
      return new Blob([stripTags(html)], { type: 'text/plain' })
    }
    if (format === 'html') {
      return new Blob(
        [`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body>${html}</body></html>`],
        { type: 'text/html' }
      )
    }
    if (format === 'mhtml') return buildMhtmlBlob(title, html)
    if (format === 'rtf') return buildRtfBlob(title, html)
    if (format === 'xml') return buildWordXmlBlob(title, html)
    if (format === 'odt') return buildOdtBlob(title, html)
    if (format === 'xlsx') return buildXlsxBlob(title, html)
    if (format === 'pdf') return buildPdfBlob(title)
    // Modern OOXML package formats (docx / docm / templates)
    if (format === 'docx' || format === 'docm' || format === 'dotx') {
      return buildDocxBlob(doc)
    }
    // Legacy Word HTML-in-.doc / .dot
    const source = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
<style>
  @page { margin: 1in; }
  body { font-family: Calibri, Carlito, sans-serif; font-size: 11pt; line-height: 1.08; }
  h1 { font-size: 16pt; color: #2F5496; font-weight: 300; margin: 12pt 0 0; }
  h2 { font-size: 13pt; color: #2F5496; font-weight: 300; margin: 2pt 0 0; }
  h3 { font-size: 12pt; color: #1F3863; font-weight: 300; margin: 2pt 0 0; }
  p { margin: 0 0 8pt 0; }
  table { border-collapse: collapse; }
  td, th { border: 1px solid #000; padding: 4px 8px; }
</style>
</head>
<body>
${doc.header ? `<div>${doc.header}</div>` : ''}
${html}
${doc.footer ? `<div>${doc.footer}</div>` : ''}
</body>
</html>`
    return new Blob(['\ufeff', source], { type: 'application/msword' })
  }

  async function exportWordDoc(doc: WordDocMeta) {
    downloadBlob(await buildSaveBlob(doc, 'docx'), filenameWithExt(doc.title, 'docx'))
  }

  async function exportHtml(title: string, html: string) {
    downloadBlob(await buildSaveBlob({ title, html } as WordDocMeta, 'html'), filenameWithExt(title, 'html'))
  }

  function exportJson(doc: WordDocMeta) {
    downloadBlob(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), `${sanitizeFilename(doc.title)}.wordfile.json`)
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.style.display = 'none'
    // Firefox ignores clicks on detached links, and revoking right away can cancel the download.
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function writeSavedFile(options: {
    doc: WordDocMeta
    format?: SaveFormat
    handle?: FileSystemFileHandle | null
    prompt?: boolean
  }) {
    const format = options.format || options.doc.saveFormat || 'docx'
    const type = SAVE_TYPES.find((item) => item.id === format) || SAVE_TYPES[0]
    const blob = await buildSaveBlob(options.doc, format)
    const filename = filenameWithExt(options.doc.title, format)
    let handle = options.handle || null

    if (!options.prompt && handle) {
      const writable = await handle.createWritable()
      await writable.write(blob)
      await writable.close()
      return { handle, cancelled: false }
    }

    const picker = (window as any).showSaveFilePicker as
      | ((opts: any) => Promise<FileSystemFileHandle>)
      | undefined

    if (picker) {
      try {
        handle = await picker({
          suggestedName: filename,
          types: [
            {
              description: type.label,
              accept: { [type.mime]: [type.ext] }
            }
          ]
        })
        const writable = await handle.createWritable()
        await writable.write(blob)
        await writable.close()
        return { handle, cancelled: false }
      } catch (error: any) {
        if (error?.name === 'AbortError') return { handle: null, cancelled: true }
      }
    }

    downloadBlob(blob, filename)
    return { handle, cancelled: false }
  }

  return {
    library,
    saveDocument,
    deleteDocument,
    exportWordDoc,
    exportHtml,
    exportJson,
    buildSaveBlob,
    writeSavedFile,
    downloadBlob,
    readOpenedFile,
    pickAndReadDocument
  }
}

async function readOpenedFile(file: File): Promise<WordDocMeta> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.docx') || name.endsWith('.docm') || name.endsWith('.dotx')) {
    const doc = await importDocxFile(file)
    return {
      ...doc,
      saveFormat: name.endsWith('.dotx') ? 'dotx' : name.endsWith('.docm') ? 'docm' : 'docx'
    }
  }
  if (name.endsWith('.json')) {
    const parsed = JSON.parse(await file.text())
    return { ...parsed, id: parsed.id || uid(), updatedAt: Date.now() }
  }
  if (name.endsWith('.rtf')) {
    const text = await file.text()
    const plain = text
      .replace(/\\par[d]?/g, '\n')
      .replace(/\\'[0-9a-fA-F]{2}/g, '')
      .replace(/\\[a-z]+\d* ?/gi, '')
      .replace(/[{}]/g, '')
      .trim()
    return {
      id: uid(),
      title: file.name.replace(/\.rtf$/i, ''),
      html: `<p>${escapeHtml(plain).replace(/\n/g, '</p><p>')}</p>`,
      header: '',
      footer: '',
      showHeader: false,
      showFooter: false,
      pageNumbers: false,
      pageSize: 'a4',
      orientation: 'portrait',
      margins: 'normal',
      updatedAt: Date.now(),
      saveFormat: 'rtf'
    }
  }
  if (name.endsWith('.html') || name.endsWith('.htm') || name.endsWith('.mhtml') || name.endsWith('.mht') || name.endsWith('.doc') || name.endsWith('.dot')) {
    const text = await file.text()
    const body = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
    const format = name.endsWith('.mhtml') || name.endsWith('.mht')
      ? 'mhtml'
      : name.endsWith('.dot')
        ? 'dot'
        : name.endsWith('.doc')
          ? 'doc'
          : 'html'
    return {
      id: uid(),
      title: file.name.replace(/\.(html|htm|mhtml|mht|doc|dot)$/i, ''),
      html: body ? body[1] : text,
      header: '',
      footer: '',
      showHeader: false,
      showFooter: false,
      pageNumbers: false,
      pageSize: 'a4',
      orientation: 'portrait',
      margins: 'normal',
      updatedAt: Date.now(),
      saveFormat: format
    }
  }
  if (name.endsWith('.xml')) {
    const text = await file.text()
    const plain = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    return {
      id: uid(),
      title: file.name.replace(/\.xml$/i, ''),
      html: `<p>${escapeHtml(plain)}</p>`,
      header: '',
      footer: '',
      showHeader: false,
      showFooter: false,
      pageNumbers: false,
      pageSize: 'a4',
      orientation: 'portrait',
      margins: 'normal',
      updatedAt: Date.now(),
      saveFormat: 'xml'
    }
  }
  const text = await file.text()
  return {
    id: uid(),
    title: file.name.replace(/\.txt$/i, ''),
    html: `<p>${escapeHtml(text).replace(/\n/g, '</p><p>')}</p>`,
    header: '',
    footer: '',
    showHeader: false,
    showFooter: false,
    pageNumbers: false,
    pageSize: 'a4',
    orientation: 'portrait',
    margins: 'normal',
    updatedAt: Date.now(),
    saveFormat: 'txt'
  }
}

async function pickAndReadDocument() {
  const picker = (window as any).showOpenFilePicker as
    | ((opts: any) => Promise<FileSystemFileHandle[]>)
    | undefined
  if (picker) {
    try {
      const [handle] = await picker({
        types: [
          {
            description: 'Word Document',
            accept: {
              [DOCX_MIME]: ['.docx'],
              'application/vnd.ms-word.document.macroEnabled.12': ['.docm'],
              'application/vnd.openxmlformats-officedocument.wordprocessingml.template': ['.dotx']
            }
          },
          {
            description: 'Word 97-2003',
            accept: { 'application/msword': ['.doc', '.dot'] }
          },
          {
            description: 'Rich Text / OpenDocument',
            accept: {
              'application/rtf': ['.rtf'],
              'application/vnd.oasis.opendocument.text': ['.odt']
            }
          },
          {
            description: 'Web page',
            accept: {
              'text/html': ['.html', '.htm'],
              'message/rfc822': ['.mhtml', '.mht'],
              'application/xml': ['.xml'],
              'text/xml': ['.xml']
            }
          },
          {
            description: 'Text',
            accept: { 'text/plain': ['.txt'] }
          }
        ]
      })
      const file = await handle.getFile()
      return { doc: await readOpenedFile(file), handle, cancelled: false }
    } catch (error: any) {
      if (error?.name === 'AbortError') return { doc: null, handle: null, cancelled: true }
    }
  }
  return new Promise<{ doc: WordDocMeta | null; handle: FileSystemFileHandle | null; cancelled: boolean }>((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.docx,.docm,.doc,.dotx,.dot,.rtf,.odt,.html,.htm,.mhtml,.mht,.xml,.txt,.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) {
        resolve({ doc: null, handle: null, cancelled: true })
        return
      }
      resolve({ doc: await readOpenedFile(file), handle: null, cancelled: false })
    }
    input.oncancel = () => resolve({ doc: null, handle: null, cancelled: true })
    input.click()
  })
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
