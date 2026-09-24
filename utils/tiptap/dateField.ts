import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    dateField: {
      insertDateField: (format: string) => ReturnType
    }
  }
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Word Date & Time formats (English, United States). */
export const DATE_TIME_FORMATS = [
  'M/d/yyyy',
  'dddd, MMMM d, yyyy',
  'MMMM d, yyyy',
  'M/d/yy',
  'yyyy-MM-dd',
  'd-MMM-yy',
  'M.d.yyyy',
  'MMM. d, yy',
  'd MMMM yyyy',
  'MMMM yy',
  'MMM-yy',
  'M/d/yyyy h:mm am/pm',
  'M/d/yyyy h:mm:ss am/pm',
  'h:mm am/pm',
  'h:mm:ss am/pm',
  'HH:mm',
  'HH:mm:ss'
]

/** Format a date with Word picture switches (d, dd, ddd, dddd, M…MMMM, yy, yyyy, h, HH, mm, ss, am/pm). */
export function formatWordDate(date: Date, format: string) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const h24 = date.getHours()
  const h12 = h24 % 12 || 12
  const tokens: Record<string, string> = {
    dddd: DAYS[date.getDay()],
    ddd: DAYS[date.getDay()].slice(0, 3),
    dd: pad(date.getDate()),
    d: String(date.getDate()),
    MMMM: MONTHS[date.getMonth()],
    MMM: MONTHS[date.getMonth()].slice(0, 3),
    MM: pad(date.getMonth() + 1),
    M: String(date.getMonth() + 1),
    yyyy: String(date.getFullYear()),
    yy: String(date.getFullYear()).slice(2),
    HH: pad(h24),
    H: String(h24),
    hh: pad(h12),
    h: String(h12),
    mm: pad(date.getMinutes()),
    ss: pad(date.getSeconds()),
    'am/pm': h24 < 12 ? 'AM' : 'PM'
  }
  return format.replace(/dddd|ddd|dd|d|MMMM|MMM|MM|M|yyyy|yy|HH|H|hh|h|mm|ss|am\/pm/g, (t) => tokens[t] ?? t)
}

/** DATE field that refreshes each time the document is opened ("Update automatically"). */
export const DateField = Node.create({
  name: 'dateField',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      format: {
        default: 'M/d/yyyy',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-date-format') || 'M/d/yyyy',
        renderHTML: (attrs) => ({ 'data-date-format': attrs.format })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-date-field]' }]
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-date-field': '', class: 'doc-field' }),
      formatWordDate(new Date(), node.attrs.format)
    ]
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement('span')
      dom.className = 'doc-field'
      dom.setAttribute('data-date-field', '')
      dom.textContent = formatWordDate(new Date(), node.attrs.format)
      dom.title = 'Date field (updates automatically)'
      return { dom }
    }
  },

  addCommands() {
    return {
      insertDateField:
        (format) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { format } })
    }
  }
})
