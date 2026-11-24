import type { MarginPreset, PageSize } from '~/types/word'
import {
  WORD_A4_IN,
  WORD_LETTER_IN,
  WORD_MARGIN_NORMAL_IN
} from '~/constants/wordBehavior'

/** Physical page sizes — Word Page Setup (inches). */
export const PAGE_SIZES: Record<PageSize, { w: number; h: number; label: string }> = {
  letter: { w: WORD_LETTER_IN.w, h: WORD_LETTER_IN.h, label: 'Letter (8.5" × 11")' },
  a4: { w: WORD_A4_IN.w, h: WORD_A4_IN.h, label: 'A4 (210 × 297 mm)' },
  legal: { w: 8.5, h: 14, label: 'Legal (8.5" × 14")' },
  tabloid: { w: 11, h: 17, label: 'Tabloid (11" × 17")' }
}

/** Word Layout → Margins presets (inches). GFG: Normal/Narrow/Moderate/Wide/Mirrored/Custom */
export const MARGINS: Record<MarginPreset, { t: number; r: number; b: number; l: number; label: string }> = {
  normal: { ...WORD_MARGIN_NORMAL_IN, label: 'Normal' },
  narrow: { t: 0.5, r: 0.5, b: 0.5, l: 0.5, label: 'Narrow' },
  moderate: { t: 1, r: 0.75, b: 1, l: 0.75, label: 'Moderate' },
  wide: { t: 1, r: 2, b: 1, l: 2, label: 'Wide' },
  // Word Mirrored: inside 1.25" / outside 1" (facing pages)
  mirrored: { t: 1, r: 1, b: 1, l: 1.25, label: 'Mirrored' }
}

export { WORD_FONTS as FONT_FAMILIES } from '~/utils/fonts'

export const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72]

export const THEME_COLORS = [
  ['#FFFFFF', '#000000', '#E7E6E6', '#44546A', '#5B9BD5', '#ED7D31', '#A5A5A5', '#FFC000', '#4472C4', '#70AD47'],
  ['#F2F2F2', '#7F7F7F', '#D0CECE', '#D6DCE4', '#DEEBF6', '#FBE5D5', '#EDEDED', '#FFF2CC', '#D9E2F3', '#E2EFD9'],
  ['#D8D8D8', '#595959', '#AEABAB', '#ADB9CA', '#BDD7EE', '#F8CBAD', '#DBDBDB', '#FFE699', '#B4C6E7', '#C5E0B3'],
  ['#BFBFBF', '#3F3F3F', '#757070', '#8496B0', '#9CC3E5', '#F4B183', '#C9C9C9', '#FFD966', '#8EAADB', '#A8D08D'],
  ['#A5A5A5', '#262626', '#3A3838', '#323F4F', '#2E75B5', '#C55A11', '#7B7B7B', '#BF8F00', '#2F5496', '#538135'],
  ['#7F7F7F', '#0C0C0C', '#171616', '#222A35', '#1E4E79', '#833C0C', '#525252', '#7F6000', '#1F3864', '#375623']
]

export const STANDARD_COLORS = [
  { color: '#C00000', name: 'Dark Red' },
  { color: '#FF0000', name: 'Red' },
  { color: '#FFC000', name: 'Orange' },
  { color: '#FFFF00', name: 'Yellow' },
  { color: '#92D050', name: 'Light Green' },
  { color: '#00B050', name: 'Green' },
  { color: '#00B0F0', name: 'Light Blue' },
  { color: '#0070C0', name: 'Blue' },
  { color: '#002060', name: 'Dark Blue' },
  { color: '#7030A0', name: 'Purple' }
]

export const THEME_COLOR_NAMES = [
  'White, Background 1',
  'Black, Text 1',
  'Light Gray, Background 2',
  'Blue-Gray, Text 2',
  'Blue, Accent 1',
  'Orange, Accent 2',
  'Gray, Accent 3',
  'Gold, Accent 4',
  'Blue, Accent 5',
  'Green, Accent 6'
]

export const THEME_SHADE_NAMES = [
  '',
  'Lighter 80%',
  'Lighter 60%',
  'Lighter 40%',
  'Darker 25%',
  'Darker 50%'
]

export const HIGHLIGHT_COLORS = [
  { color: '#FFFF00', name: 'Yellow' },
  { color: '#00FF00', name: 'Bright Green' },
  { color: '#00FFFF', name: 'Turquoise' },
  { color: '#FF00FF', name: 'Pink' },
  { color: '#0000FF', name: 'Blue' },
  { color: '#FF0000', name: 'Red' },
  { color: '#000080', name: 'Dark Blue' },
  { color: '#008080', name: 'Teal' },
  { color: '#008000', name: 'Green' },
  { color: '#800080', name: 'Violet' },
  { color: '#800000', name: 'Dark Red' },
  { color: '#808000', name: 'Dark Yellow' },
  { color: '#808080', name: 'Gray-50%' },
  { color: '#C0C0C0', name: 'Gray-25%' },
  { color: '#000000', name: 'Black' }
]

export const WORD_STYLES = [
  { id: 'normal', label: 'Normal', sample: 'AaBbCc', tag: 'paragraph' },
  { id: 'no-spacing', label: 'No Spacing', sample: 'AaBbCc', tag: 'paragraph' },
  { id: 'heading1', label: 'Heading 1', sample: 'AaBbCc', tag: 'heading', level: 1 },
  { id: 'heading2', label: 'Heading 2', sample: 'AaBbCc', tag: 'heading', level: 2 },
  { id: 'heading3', label: 'Heading 3', sample: 'AaBbCc', tag: 'heading', level: 3 },
  { id: 'title', label: 'Title', sample: 'AaBbCc', tag: 'paragraph' },
  { id: 'subtitle', label: 'Subtitle', sample: 'AaBbCc', tag: 'paragraph' },
  { id: 'quote', label: 'Quote', sample: 'AaBbCc', tag: 'paragraph' },
  { id: 'reference', label: 'Reference', sample: 'AaBbCc', tag: 'paragraph' }
]
