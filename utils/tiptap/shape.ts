import { Node, mergeAttributes } from '@tiptap/core'

export type ShapeKind = string

/** Polygon outlines on a 100×60 box, keyed by Word shape gallery id. */
const POLYGONS: Record<string, string> = {
  triangle: '50,4 96,56 4,56',
  rightTriangle: '4,4 96,56 4,56',
  diamond: '50,4 96,30 50,56 4,30',
  parallelogram: '24,4 96,4 76,56 4,56',
  trapezoid: '22,4 78,4 96,56 4,56',
  pentagon: '50,4 96,24 80,56 20,56 4,24',
  hexagon: '24,4 76,4 96,30 76,56 24,56 4,30',
  octagon: '30,4 70,4 96,18 96,42 70,56 30,56 4,42 4,18',
  plus: '36,4 64,4 64,20 96,20 96,40 64,40 64,56 36,56 36,40 4,40 4,20 36,20',
  star5: '50,3 61,22 94,23 67,36 78,57 50,45 22,57 33,36 6,23 39,22',
  star4: '50,3 60,24 96,30 60,36 50,57 40,36 4,30 40,24',
  rightArrow: '4,18 62,18 62,4 96,30 62,56 62,42 4,42',
  leftArrow: '96,18 38,18 38,4 4,30 38,56 38,42 96,42',
  upArrow: '34,56 34,26 16,26 50,4 84,26 66,26 66,56',
  downArrow: '34,4 34,34 16,34 50,56 84,34 66,34 66,4',
  leftRightArrow: '4,30 26,4 26,18 74,18 74,4 96,30 74,56 74,42 26,42 26,56',
  chevron: '4,4 72,4 96,30 72,56 4,56 28,30',
  pentagonArrow: '4,4 72,4 96,30 72,56 4,56',
  flowData: '24,4 96,4 76,56 4,56',
  flowDecision: '50,4 96,30 50,56 4,30',
  flowManualInput: '4,20 96,4 96,56 4,56',
  flowMerge: '4,4 96,4 50,56',
  flowExtract: '50,4 96,56 4,56',
  banner: '4,10 96,10 86,30 96,50 4,50 14,30'
}

/** Word Insert › Shapes gallery (subset), grouped like Word. */
export const SHAPE_GALLERY: { title: string; items: { kind: string; label: string }[] }[] = [
  {
    title: 'Lines',
    items: [
      { kind: 'line', label: 'Line' },
      { kind: 'arrow', label: 'Line Arrow' },
      { kind: 'doubleArrow', label: 'Line Arrow: Double' },
      { kind: 'curve', label: 'Curve' },
      { kind: 'scribble', label: 'Freeform: Scribble' }
    ]
  },
  {
    title: 'Rectangles',
    items: [
      { kind: 'rect', label: 'Rectangle' },
      { kind: 'roundRect', label: 'Rectangle: Rounded Corners' },
      { kind: 'snipRect', label: 'Rectangle: Single Corner Snipped' }
    ]
  },
  {
    title: 'Basic Shapes',
    items: [
      { kind: 'ellipse', label: 'Oval' },
      { kind: 'triangle', label: 'Isosceles Triangle' },
      { kind: 'rightTriangle', label: 'Right Triangle' },
      { kind: 'parallelogram', label: 'Parallelogram' },
      { kind: 'trapezoid', label: 'Trapezoid' },
      { kind: 'diamond', label: 'Diamond' },
      { kind: 'pentagon', label: 'Pentagon' },
      { kind: 'hexagon', label: 'Hexagon' },
      { kind: 'octagon', label: 'Octagon' },
      { kind: 'plus', label: 'Cross' },
      { kind: 'donut', label: 'Circle: Hollow' },
      { kind: 'can', label: 'Cylinder' },
      { kind: 'cube', label: 'Cube' },
      { kind: 'heart', label: 'Heart' },
      { kind: 'smiley', label: 'Smiley Face' },
      { kind: 'moon', label: 'Moon' }
    ]
  },
  {
    title: 'Block Arrows',
    items: [
      { kind: 'rightArrow', label: 'Arrow: Right' },
      { kind: 'leftArrow', label: 'Arrow: Left' },
      { kind: 'upArrow', label: 'Arrow: Up' },
      { kind: 'downArrow', label: 'Arrow: Down' },
      { kind: 'leftRightArrow', label: 'Arrow: Left-Right' },
      { kind: 'pentagonArrow', label: 'Arrow: Pentagon' },
      { kind: 'chevron', label: 'Arrow: Chevron' }
    ]
  },
  {
    title: 'Flowchart',
    items: [
      { kind: 'rect', label: 'Flowchart: Process' },
      { kind: 'flowAlternate', label: 'Flowchart: Alternate Process' },
      { kind: 'flowDecision', label: 'Flowchart: Decision' },
      { kind: 'flowData', label: 'Flowchart: Data' },
      { kind: 'flowDocument', label: 'Flowchart: Document' },
      { kind: 'flowTerminator', label: 'Flowchart: Terminator' },
      { kind: 'flowManualInput', label: 'Flowchart: Manual Input' },
      { kind: 'flowConnector', label: 'Flowchart: Connector' },
      { kind: 'flowExtract', label: 'Flowchart: Extract' },
      { kind: 'flowMerge', label: 'Flowchart: Merge' },
      { kind: 'can', label: 'Flowchart: Magnetic Disk' }
    ]
  },
  {
    title: 'Stars and Banners',
    items: [
      { kind: 'star4', label: 'Star: 4 Points' },
      { kind: 'star5', label: 'Star: 5 Points' },
      { kind: 'banner', label: 'Ribbon: Tilted' }
    ]
  },
  {
    title: 'Callouts',
    items: [
      { kind: 'calloutRect', label: 'Speech Bubble: Rectangle' },
      { kind: 'calloutOval', label: 'Speech Bubble: Oval' }
    ]
  }
]

export const LINE_KINDS = new Set(['line', 'arrow', 'doubleArrow', 'curve', 'scribble'])

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    shape: {
      insertShape: (attrs?: {
        kind?: ShapeKind
        fill?: string
        stroke?: string
        width?: number
        height?: number
      }) => ReturnType
    }
  }
}

export function svgFor(kind: ShapeKind, fill: string, stroke: string) {
  const common = `xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60" preserveAspectRatio="none"`
  const paint = `fill="${fill}" stroke="${stroke}" stroke-width="2" vector-effect="non-scaling-stroke"`
  const line = `fill="none" stroke="${stroke}" stroke-width="3" vector-effect="non-scaling-stroke"`
  const wrap = (body: string) => `<svg ${common}>${body}</svg>`
  if (POLYGONS[kind]) return wrap(`<polygon points="${POLYGONS[kind]}" ${paint}/>`)
  switch (kind) {
    case 'ellipse':
      return wrap(`<ellipse cx="50" cy="30" rx="46" ry="26" ${paint}/>`)
    case 'line':
      return wrap(`<line x1="4" y1="30" x2="96" y2="30" ${line}/>`)
    case 'arrow':
      return wrap(`<line x1="6" y1="30" x2="80" y2="30" ${line}/><polygon points="78,20 96,30 78,40" fill="${stroke}"/>`)
    case 'doubleArrow':
      return wrap(`<line x1="20" y1="30" x2="80" y2="30" ${line}/><polygon points="78,20 96,30 78,40" fill="${stroke}"/><polygon points="22,20 4,30 22,40" fill="${stroke}"/>`)
    case 'curve':
      return wrap(`<path d="M4,50 C30,-10 70,70 96,10" ${line}/>`)
    case 'scribble':
      return wrap(`<path d="M4,40 C14,10 24,50 34,24 S54,50 62,20 S84,44 96,16" ${line}/>`)
    case 'roundRect':
    case 'flowAlternate':
      return wrap(`<rect x="3" y="3" width="94" height="54" rx="10" ry="10" ${paint}/>`)
    case 'snipRect':
      return wrap(`<polygon points="4,4 80,4 96,18 96,56 4,56" ${paint}/>`)
    case 'flowTerminator':
      return wrap(`<rect x="3" y="8" width="94" height="44" rx="22" ry="22" ${paint}/>`)
    case 'flowConnector':
      return wrap(`<ellipse cx="50" cy="30" rx="26" ry="26" ${paint}/>`)
    case 'flowDocument':
      return wrap(`<path d="M4,4 H96 V48 C74,36 30,66 4,50 Z" ${paint}/>`)
    case 'donut':
      return wrap(`<path fill-rule="evenodd" d="M50,4 A46,26 0 1,0 50.01,4 Z M50,16 A28,14 0 1,1 49.99,16 Z" ${paint}/>`)
    case 'can':
      return wrap(`<path d="M4,12 A46,9 0 0,1 96,12 V48 A46,9 0 0,1 4,48 Z" ${paint}/><path d="M4,12 A46,9 0 0,0 96,12" fill="none" stroke="${stroke}" stroke-width="2" vector-effect="non-scaling-stroke"/>`)
    case 'cube':
      return wrap(`<polygon points="4,16 20,4 96,4 96,44 80,56 4,56" ${paint}/><polyline points="4,16 80,16 96,4" fill="none" stroke="${stroke}" stroke-width="2" vector-effect="non-scaling-stroke"/><line x1="80" y1="16" x2="80" y2="56" stroke="${stroke}" stroke-width="2" vector-effect="non-scaling-stroke"/>`)
    case 'heart':
      return wrap(`<path d="M50,56 C10,34 2,20 10,10 C20,-2 42,4 50,16 C58,4 80,-2 90,10 C98,20 90,34 50,56 Z" ${paint}/>`)
    case 'smiley':
      return wrap(`<ellipse cx="50" cy="30" rx="44" ry="26" ${paint}/><ellipse cx="36" cy="22" rx="4" ry="3" fill="${stroke}"/><ellipse cx="64" cy="22" rx="4" ry="3" fill="${stroke}"/><path d="M30,36 Q50,52 70,36" fill="none" stroke="${stroke}" stroke-width="2" vector-effect="non-scaling-stroke"/>`)
    case 'moon':
      return wrap(`<path d="M70,4 A40,26 0 1,0 70,56 A30,26 0 1,1 70,4 Z" ${paint}/>`)
    case 'calloutRect':
      return wrap(`<path d="M4,4 H96 V42 H40 L22,58 L26,42 H4 Z" ${paint}/>`)
    case 'calloutOval':
      return wrap(`<path d="M28,48 A46,22 0 1,1 40,51 L18,58 Z" ${paint}/>`)
    default:
      return wrap(`<rect x="4" y="4" width="92" height="52" ${paint}/>`)
  }
}

/** Insertable Word shapes (GFG Insert Shapes) — SVG block atoms. */
export const Shape = Node.create({
  name: 'shape',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      kind: {
        default: 'rect',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-kind') || 'rect',
        renderHTML: (attrs) => ({ 'data-kind': attrs.kind })
      },
      fill: {
        default: '#5B9BD5',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-fill') || '#5B9BD5',
        renderHTML: (attrs) => ({ 'data-fill': attrs.fill })
      },
      stroke: {
        default: '#2B579A',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-stroke') || '#2B579A',
        renderHTML: (attrs) => ({ 'data-stroke': attrs.stroke })
      },
      width: {
        default: 180,
        parseHTML: (el) => Number((el as HTMLElement).getAttribute('data-width') || 180),
        renderHTML: (attrs) => ({ 'data-width': String(attrs.width) })
      },
      height: {
        default: 90,
        parseHTML: (el) => Number((el as HTMLElement).getAttribute('data-height') || 90),
        renderHTML: (attrs) => ({ 'data-height': String(attrs.height) })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-shape]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-shape': '',
        class: 'word-shape',
        contenteditable: 'false'
      })
    ]
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      let current = node
      const dom = document.createElement('div')
      dom.className = 'word-shape'
      dom.setAttribute('data-shape', '')
      dom.contentEditable = 'false'
      const paint = () => {
        const kind = (current.attrs.kind || 'rect') as ShapeKind
        dom.setAttribute('data-kind', kind)
        dom.style.width = `${current.attrs.width || 180}px`
        dom.style.height = `${current.attrs.height || 90}px`
        dom.innerHTML = svgFor(kind, current.attrs.fill || '#5B9BD5', current.attrs.stroke || '#2B579A')
        dom.title = `Shape: ${kind} (double-click to recolor)`
      }
      paint()
      dom.addEventListener('dblclick', (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (typeof getPos !== 'function') return
        const pos = getPos()
        if (typeof pos !== 'number') return
        const fill = window.prompt('Fill color', String(current.attrs.fill || '#5B9BD5'))
        if (fill == null) return
        const stroke = window.prompt('Outline color', String(current.attrs.stroke || '#2B579A'))
        if (stroke == null) return
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, { ...current.attrs, fill, stroke })
            return true
          })
          .run()
      })
      return {
        dom,
        update: (updated) => {
          if (updated.type.name !== 'shape') return false
          current = updated
          paint()
          return true
        }
      }
    }
  },

  addCommands() {
    return {
      insertShape:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              kind: attrs.kind || 'rect',
              fill: attrs.fill ?? '#5B9BD5',
              stroke: attrs.stroke ?? '#2B579A',
              width: attrs.width ?? 180,
              height: attrs.height ?? (LINE_KINDS.has(attrs.kind || '') ? 40 : 90)
            }
          })
    }
  }
})
