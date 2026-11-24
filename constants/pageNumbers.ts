/** Microsoft Word–style page number building blocks (Insert → Page Number). */
export const PAGE_NUMBER_STYLES = [
  {
    id: 'plain',
    label: 'Plain Number',
    format: 'n',
    accent: false,
    bold: false,
    brackets: false,
    circle: false
  },
  {
    id: 'accentBar',
    label: 'Accent Bar',
    format: 'n',
    accent: true,
    bold: false,
    brackets: false,
    circle: false
  },
  {
    id: 'brackets',
    label: 'Brackets',
    format: 'brackets',
    accent: false,
    bold: false,
    brackets: true,
    circle: false
  },
  {
    id: 'circle',
    label: 'Circle',
    format: 'n',
    accent: false,
    bold: true,
    brackets: false,
    circle: true
  },
  {
    id: 'bold',
    label: 'Bold Numbers',
    format: 'n',
    accent: false,
    bold: true,
    brackets: false,
    circle: false
  },
  {
    id: 'pageXofY',
    label: 'Page X of Y',
    format: 'xofy',
    accent: false,
    bold: false,
    brackets: false,
    circle: false
  }
]

/** Word names alignments as 1=left, 2=center, 3=right. */
const ALIGNS = [
  { id: 'left', n: 1 },
  { id: 'center', n: 2 },
  { id: 'right', n: 3 }
]

/** Flat gallery entries matching Word Top/Bottom of Page lists. */
export const PAGE_NUMBER_GALLERY = PAGE_NUMBER_STYLES.flatMap((style) =>
  ALIGNS.map((align) => ({
    id: `${style.id}${align.n}`,
    label: `${style.label} ${align.n}`,
    style: style.id,
    align: align.id,
    format: style.format,
    accent: style.accent,
    bold: style.bold,
    brackets: style.brackets,
    circle: style.circle
  }))
)

export function pageNumberStyleSpec(styleId) {
  return PAGE_NUMBER_STYLES.find((item) => item.id === styleId) || PAGE_NUMBER_STYLES[0]
}

export function pageNumberLabel(styleId, page, total) {
  const style = pageNumberStyleSpec(styleId)
  if (style.format === 'brackets') return `[${page}]`
  if (style.format === 'xofy') return `Page ${page} of ${total}`
  return String(page)
}
