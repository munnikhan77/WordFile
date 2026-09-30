/** PDF export (GFG export formats): render print-layout pages into a real .pdf file. */

function collectPapers() {
  if (typeof document === 'undefined') return []
  return Array.from(document.querySelectorAll('.paper')) as HTMLElement[]
}

/** Build a PDF Blob from the visible print-layout pages (one PDF page per `.paper`). */
export async function buildPdfBlob(title = 'Document'): Promise<Blob> {
  const papers = collectPapers()
  if (!papers.length) throw new Error('No pages to export. Open the document in Print Layout first.')

  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')])

  let pdf: InstanceType<typeof jsPDF> | null = null
  for (const paper of papers) {
    const canvas = await html2canvas(paper, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      ignoreElements: (el) =>
        el.classList?.contains('word-page-gap') || el.classList?.contains('ruler') || el.hasAttribute?.('data-page-gap')
    })
    // Page size in points, taken from the on-screen paper (96 CSS px per inch, 72 pt per inch).
    const width = (paper.offsetWidth * 72) / 96
    const height = (paper.offsetHeight * 72) / 96
    const orientation = width > height ? 'landscape' : 'portrait'
    if (!pdf) pdf = new jsPDF({ unit: 'pt', format: [width, height], orientation })
    else pdf.addPage([width, height], orientation)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, width, height)
  }

  pdf!.setProperties({ title })
  return pdf!.output('blob')
}

/** Fallback: open the pages in a new window and trigger the browser's print-to-PDF dialog. */
export function exportPdfViaPrint(title = 'Document') {
  if (typeof window === 'undefined') return
  const papers = collectPapers()
  if (!papers.length) {
    window.alert('No pages to export. Open the document in Print Layout first.')
    return
  }

  // No 'noopener' here: with it, window.open() returns null and we can't write the page.
  const win = window.open('', '_blank', 'width=900,height=700')
  if (!win) {
    window.alert('Popup blocked. Allow popups to export PDF.')
    return
  }

  const pagesHtml = papers
    .map((paper) => {
      const clone = paper.cloneNode(true) as HTMLElement
      clone.querySelectorAll('.word-page-gap, .ruler, [data-page-gap]').forEach((el) => el.remove())
      return `<div class="page">${clone.innerHTML}</div>`
    })
    .join('')

  win.document.open()
  win.document.write(`<!doctype html><html><head><title>${title}</title>
<style>
  @page { margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .page {
    page-break-after: always;
    box-sizing: border-box;
    width: 8.5in;
    min-height: 11in;
    padding: 1in;
    font-family: Calibri, Carlito, sans-serif;
    font-size: 11pt;
    color: #000;
  }
  .page:last-child { page-break-after: auto; }
  img { max-width: 100%; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border: 1px solid #000; padding: 4px 8px; }
</style></head><body>${pagesHtml}
<script>
  window.onload = function () {
    setTimeout(function () { window.print(); }, 250);
  };
<\/script></body></html>`)
  win.document.close()
}
