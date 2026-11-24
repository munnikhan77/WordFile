export const FONT_STACKS: Record<string, string> = {
  Calibri: 'Calibri, Carlito, sans-serif',
  'Calibri Light': '"Calibri Light", Calibri, Carlito, sans-serif',
  Cambria: 'Cambria, Caladea, serif',
  'Cambria Math': 'Cambria, Caladea, serif',
  Arial: 'Arial, Arimo, "Liberation Sans", sans-serif',
  'Arial Black': '"Arial Black", Arimo, sans-serif',
  'Times New Roman': '"Times New Roman", Tinos, "Liberation Serif", Times, serif',
  Georgia: 'Georgia, "Times New Roman", serif',
  Verdana: 'Verdana, Geneva, sans-serif',
  Tahoma: 'Tahoma, Verdana, sans-serif',
  'Trebuchet MS': '"Trebuchet MS", sans-serif',
  'Courier New': '"Courier New", Cousine, "Liberation Mono", monospace',
  Consolas: 'Consolas, Cousine, monospace',
  'Comic Sans MS': '"Comic Sans MS", "Comic Neue", cursive',
  Garamond: 'Garamond, "EB Garamond", serif',
  'Book Antiqua': '"Book Antiqua", Palatino, serif',
  'Palatino Linotype': '"Palatino Linotype", Palatino, serif',
  'Segoe UI': '"Segoe UI", "Source Sans 3", sans-serif',
  Impact: 'Impact, Haettenschweiler, sans-serif',
  Candara: 'Candara, Calibri, Carlito, sans-serif',
  Constantia: 'Constantia, Cambria, Caladea, serif',
  Corbel: 'Corbel, Calibri, Carlito, sans-serif',
  Carlito: 'Carlito, Calibri, sans-serif',
  'Source Sans 3': '"Source Sans 3", "Segoe UI", sans-serif',
  'Libre Baskerville': '"Libre Baskerville", Georgia, serif'
}

export const WORD_FONTS = [
  'Calibri Light',
  'Calibri',
  'Cambria',
  'Arial',
  'Arial Black',
  'Times New Roman',
  'Georgia',
  'Verdana',
  'Tahoma',
  'Trebuchet MS',
  'Courier New',
  'Consolas',
  'Comic Sans MS',
  'Garamond',
  'Book Antiqua',
  'Segoe UI',
  'Candara',
  'Constantia',
  'Corbel',
  'Impact'
]

export const WORD_STYLE_SPECS: Record<
  string,
  { fontFamily: string; fontSize: string; color?: string; italic?: boolean; weight?: number }
> = {
  normal: { fontFamily: 'Calibri', fontSize: '11pt', color: '#000000', weight: 400 },
  'no-spacing': { fontFamily: 'Calibri', fontSize: '11pt', color: '#000000', weight: 400 },
  heading1: { fontFamily: 'Calibri Light', fontSize: '16pt', color: '#2F5496', weight: 300 },
  heading2: { fontFamily: 'Calibri Light', fontSize: '13pt', color: '#2F5496', weight: 300 },
  heading3: { fontFamily: 'Calibri Light', fontSize: '12pt', color: '#1F3763', weight: 300 },
  title: { fontFamily: 'Calibri Light', fontSize: '28pt', color: '#000000', weight: 300 },
  subtitle: { fontFamily: 'Calibri Light', fontSize: '14pt', color: '#5A5A5A', weight: 300 },
  quote: { fontFamily: 'Calibri', fontSize: '11pt', color: '#404040', italic: true, weight: 400 },
  reference: { fontFamily: 'Calibri', fontSize: '11pt', color: '#000000', weight: 400 }
}

export function fontStack(name: string) {
  const key = canonicalFont(name)
  return FONT_STACKS[key] || `"${key}", Calibri, Carlito, sans-serif`
}

export function canonicalFont(name: string) {
  const raw = String(name || '')
    .split(',')[0]
    .replace(/['"]/g, '')
    .trim()
  if (!raw) return 'Calibri'
  const match = Object.keys(FONT_STACKS).find((item) => item.toLowerCase() === raw.toLowerCase())
  return match || raw
}
