export type WordTab =
  | 'Home'
  | 'Insert'
  | 'Draw'
  | 'Design'
  | 'Layout'
  | 'References'
  | 'Mailings'
  | 'Review'
  | 'View'
  | 'Table'

export type ViewMode = 'print' | 'web' | 'read'
export type PageSize = 'letter' | 'a4' | 'legal' | 'tabloid'
export type Orientation = 'portrait' | 'landscape'
export type MarginPreset = 'normal' | 'narrow' | 'moderate' | 'wide' | 'mirrored'
export type FileSection = 'info' | 'new' | 'open' | 'saveas' | 'print' | 'export'

export type SaveFormat =
  | 'docx'
  | 'doc'
  | 'docm'
  | 'dotx'
  | 'dot'
  | 'pdf'
  | 'rtf'
  | 'txt'
  | 'html'
  | 'mhtml'
  | 'xml'
  | 'odt'
  | 'xlsx'

export interface WordDocMeta {
  id: string
  title: string
  html: string
  json?: any
  header: string
  footer: string
  showHeader: boolean
  showFooter: boolean
  pageNumbers: boolean
  pageNumberPosition?: 'top' | 'bottom'
  pageNumberAlign?: 'left' | 'center' | 'right'
  pageNumberStyle?: string
  pageSize: PageSize
  orientation: Orientation
  margins: MarginPreset
  customMargin?: { t: number; r: number; b: number; l: number } | null
  headerFooter?: import('~/utils/headerFooter').HeaderFooterState | null
  author?: string
  columns?: number | 'left' | 'right' | string
  lineNumbers?: 'none' | 'continuous' | 'restart' | string
  hyphenation?: boolean
  updatedAt: number
  sources?: import('~/utils/citations').CitationSource[]
  citationStyle?: import('~/utils/citations').CiteStyle
  indexEntries?: string[]
  authorities?: string[]
  saved?: boolean
  saveFormat?: SaveFormat
}

export interface PageMetrics {
  widthIn: number
  heightIn: number
  margin: { t: number; r: number; b: number; l: number; label: string }
  contentWidthIn: number
  contentHeightIn: number
}

export interface HeadingItem {
  id: string
  level: number
  text: string
  pos: number
}
