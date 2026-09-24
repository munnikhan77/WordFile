/**
 * SVG builders for Insert › Chart, SmartArt and 3D Models.
 * Output is inserted as a picture so it can be resized, wrapped and moved like Word graphics.
 */

export const OFFICE_COLORS = ['#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47', '#264478', '#9E480E']

const FONT = `font-family="Calibri, Carlito, 'Segoe UI', sans-serif"`

function esc(text: string) {
  return String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function svgDataUrl(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

// ---------------------------------------------------------------- Charts

export type ChartType = 'column' | 'bar' | 'line' | 'pie' | 'doughnut' | 'area' | 'scatter'

export interface ChartData {
  title: string
  categories: string[]
  series: { name: string; values: number[] }[]
}

export const CHART_TYPES: { id: ChartType; label: string }[] = [
  { id: 'column', label: 'Column' },
  { id: 'line', label: 'Line' },
  { id: 'pie', label: 'Pie' },
  { id: 'bar', label: 'Bar' },
  { id: 'area', label: 'Area' },
  { id: 'scatter', label: 'X Y (Scatter)' },
  { id: 'doughnut', label: 'Doughnut' }
]

export function defaultChartData(): ChartData {
  return {
    title: 'Chart Title',
    categories: ['Category 1', 'Category 2', 'Category 3', 'Category 4'],
    series: [
      { name: 'Series 1', values: [4.3, 2.5, 3.5, 4.5] },
      { name: 'Series 2', values: [2.4, 4.4, 1.8, 2.8] },
      { name: 'Series 3', values: [2, 2, 3, 5] }
    ]
  }
}

function niceMax(value: number) {
  if (value <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(value)))
  const f = value / exp
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return nice * exp
}

export function chartSvg(type: ChartType, data: ChartData, width = 480, height = 288) {
  const W = width
  const H = height
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="#fff"/>`]
  parts.push(`<text x="${W / 2}" y="26" text-anchor="middle" font-size="18" fill="#595959" ${FONT}>${esc(data.title)}</text>`)
  const series = data.series.filter((s) => s.name !== '' || s.values.some((v) => Number.isFinite(v)))
  const cats = data.categories

  // Legend (bottom, centered)
  const legendItems = type === 'pie' || type === 'doughnut' ? cats : series.map((s) => s.name)
  const legendW = legendItems.reduce((sum, name) => sum + 22 + String(name).length * 6.5 + 12, 0)
  let lx = Math.max(8, (W - legendW) / 2)
  legendItems.forEach((name, i) => {
    const color = OFFICE_COLORS[i % OFFICE_COLORS.length]
    parts.push(`<rect x="${lx}" y="${H - 20}" width="9" height="9" fill="${color}"/>`)
    parts.push(`<text x="${lx + 13}" y="${H - 11}" font-size="11" fill="#595959" ${FONT}>${esc(name)}</text>`)
    lx += 22 + String(name).length * 6.5 + 12
  })

  if (type === 'pie' || type === 'doughnut') {
    const values = (series[0]?.values || []).map((v) => Math.max(0, Number(v) || 0))
    const total = values.reduce((a, b) => a + b, 0) || 1
    const cx = W / 2
    const cy = (H - 30) / 2 + 18
    const r = Math.min(W, H - 70) / 2 - 4
    let angle = -Math.PI / 2
    values.forEach((v, i) => {
      const slice = (v / total) * Math.PI * 2
      const x1 = cx + r * Math.cos(angle)
      const y1 = cy + r * Math.sin(angle)
      const x2 = cx + r * Math.cos(angle + slice)
      const y2 = cy + r * Math.sin(angle + slice)
      const large = slice > Math.PI ? 1 : 0
      const color = OFFICE_COLORS[i % OFFICE_COLORS.length]
      if (slice >= Math.PI * 2 - 1e-6) parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="#fff" stroke-width="1.5"/>`)
      else parts.push(`<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} Z" fill="${color}" stroke="#fff" stroke-width="1.5"/>`)
      angle += slice
    })
    if (type === 'doughnut') parts.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.5}" fill="#fff"/>`)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`
  }

  const all = series.flatMap((s) => s.values.map((v) => Number(v) || 0))
  const max = niceMax(Math.max(0, ...all))
  const left = 44
  const right = W - 16
  const top = 44
  const bottom = H - 48
  const plotW = right - left
  const plotH = bottom - top
  const horizontal = type === 'bar'
  const ticks = 5

  for (let i = 0; i <= ticks; i++) {
    const value = (max / ticks) * i
    const label = Number(value.toFixed(2))
    if (horizontal) {
      const x = left + (plotW / ticks) * i
      parts.push(`<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="#d9d9d9"/>`)
      parts.push(`<text x="${x}" y="${bottom + 14}" text-anchor="middle" font-size="10" fill="#595959" ${FONT}>${label}</text>`)
    } else {
      const y = bottom - (plotH / ticks) * i
      parts.push(`<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#d9d9d9"/>`)
      parts.push(`<text x="${left - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#595959" ${FONT}>${label}</text>`)
    }
  }

  const n = Math.max(cats.length, 1)
  const band = (horizontal ? plotH : plotW) / n
  cats.forEach((cat, ci) => {
    if (horizontal) {
      const y = top + band * ci + band / 2
      parts.push(`<text x="${left - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#595959" ${FONT}>${esc(cat)}</text>`)
    } else {
      const x = left + band * ci + band / 2
      parts.push(`<text x="${x}" y="${bottom + 14}" text-anchor="middle" font-size="10" fill="#595959" ${FONT}>${esc(cat)}</text>`)
    }
  })

  if (type === 'column' || type === 'bar') {
    const groupPad = band * 0.2
    const barSize = (band - groupPad * 2) / Math.max(series.length, 1)
    series.forEach((s, si) => {
      const color = OFFICE_COLORS[si % OFFICE_COLORS.length]
      cats.forEach((_, ci) => {
        const v = Math.max(0, Number(s.values[ci]) || 0)
        if (horizontal) {
          const w = (v / max) * plotW
          const y = top + band * ci + groupPad + barSize * si
          parts.push(`<rect x="${left}" y="${y}" width="${w}" height="${barSize}" fill="${color}"/>`)
        } else {
          const h = (v / max) * plotH
          const x = left + band * ci + groupPad + barSize * si
          parts.push(`<rect x="${x}" y="${bottom - h}" width="${barSize}" height="${h}" fill="${color}"/>`)
        }
      })
    })
  } else {
    series.forEach((s, si) => {
      const color = OFFICE_COLORS[si % OFFICE_COLORS.length]
      const pts = cats.map((_, ci) => {
        const v = Math.max(0, Number(s.values[ci]) || 0)
        return [left + band * ci + band / 2, bottom - (v / max) * plotH]
      })
      if (!pts.length) return
      const path = pts.map((p) => p.join(',')).join(' ')
      if (type === 'area') {
        parts.push(`<polygon points="${pts[0][0]},${bottom} ${path} ${pts[pts.length - 1][0]},${bottom}" fill="${color}" fill-opacity="0.75"/>`)
      } else if (type === 'line') {
        parts.push(`<polyline points="${path}" fill="none" stroke="${color}" stroke-width="2.25"/>`)
      }
      if (type === 'scatter' || type === 'line') {
        pts.forEach(([x, y]) => parts.push(`<circle cx="${x}" cy="${y}" r="${type === 'scatter' ? 4 : 2.5}" fill="${color}"/>`))
      }
    })
  }
  parts.push(`<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="#bfbfbf"/>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`
}

// ---------------------------------------------------------------- SmartArt

export type SmartArtLayout =
  | 'basicBlockList'
  | 'verticalBulletList'
  | 'basicProcess'
  | 'chevronProcess'
  | 'basicCycle'
  | 'hierarchy'
  | 'basicPyramid'
  | 'basicVenn'

export const SMARTART_CATEGORIES: { id: string; label: string; layouts: { id: SmartArtLayout; label: string; description: string }[] }[] = [
  {
    id: 'list',
    label: 'List',
    layouts: [
      { id: 'basicBlockList', label: 'Basic Block List', description: 'Use to show non-sequential or grouped blocks of information.' },
      { id: 'verticalBulletList', label: 'Vertical Box List', description: 'Use to show several groups of information stacked vertically.' }
    ]
  },
  {
    id: 'process',
    label: 'Process',
    layouts: [
      { id: 'basicProcess', label: 'Basic Process', description: 'Use to show a progression or sequential steps in a task, process, or workflow.' },
      { id: 'chevronProcess', label: 'Basic Chevron Process', description: 'Use to show a progression; a timeline; sequential steps in a task.' }
    ]
  },
  {
    id: 'cycle',
    label: 'Cycle',
    layouts: [{ id: 'basicCycle', label: 'Basic Cycle', description: 'Use to represent a continuing sequence of stages, tasks, or events in a circular flow.' }]
  },
  {
    id: 'hierarchy',
    label: 'Hierarchy',
    layouts: [{ id: 'hierarchy', label: 'Organization Chart', description: 'Use to show hierarchical information or reporting relationships in an organization.' }]
  },
  {
    id: 'relationship',
    label: 'Relationship',
    layouts: [{ id: 'basicVenn', label: 'Basic Venn', description: 'Use to show overlapping or interconnected relationships.' }]
  },
  {
    id: 'pyramid',
    label: 'Pyramid',
    layouts: [{ id: 'basicPyramid', label: 'Basic Pyramid', description: 'Use to show proportional, interconnected, or hierarchical relationships.' }]
  }
]

function boxText(x: number, y: number, text: string, size = 14, color = '#fff') {
  return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="${size}" fill="${color}" ${FONT}>${esc(text)}</text>`
}

export function smartArtSvg(layout: SmartArtLayout, items: string[], width = 480, height = 280) {
  const list = items.map((t) => t.trim()).filter(Boolean)
  const texts = list.length ? list : ['[Text]', '[Text]', '[Text]']
  const W = width
  const H = height
  const accent = '#4472C4'
  const parts: string[] = []
  const n = texts.length

  if (layout === 'basicBlockList') {
    const cols = Math.min(3, n)
    const rows = Math.ceil(n / cols)
    const gap = 12
    const bw = (W - gap * (cols + 1)) / cols
    const bh = Math.min(90, (H - gap * (rows + 1)) / rows)
    texts.forEach((t, i) => {
      const r = Math.floor(i / cols)
      const inRow = Math.min(cols, n - r * cols)
      const offset = (W - (inRow * bw + (inRow - 1) * gap)) / 2
      const x = offset + (i % cols) * (bw + gap)
      const y = gap + r * (bh + gap) + (H - rows * (bh + gap) - gap) / 2
      parts.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${accent}"/>`)
      parts.push(boxText(x + bw / 2, y + bh / 2, t))
    })
  } else if (layout === 'verticalBulletList') {
    const gap = 8
    const bh = Math.min(48, (H - gap * (n + 1)) / n)
    texts.forEach((t, i) => {
      const y = gap + i * (bh + gap)
      parts.push(`<rect x="12" y="${y}" width="${W - 24}" height="${bh}" rx="6" fill="${accent}"/>`)
      parts.push(boxText(W / 2, y + bh / 2, t))
    })
  } else if (layout === 'basicProcess') {
    const arrow = 26
    const bw = (W - 16 - arrow * (n - 1) - 8 * (n - 1)) / n
    const bh = Math.min(bw * 0.7, H - 40)
    const y = (H - bh) / 2
    texts.forEach((t, i) => {
      const x = 8 + i * (bw + arrow + 8)
      parts.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${accent}"/>`)
      parts.push(boxText(x + bw / 2, y + bh / 2, t, 13))
      if (i < n - 1) {
        const ax = x + bw + 4
        const ay = H / 2
        parts.push(`<polygon points="${ax},${ay - 7} ${ax + arrow - 10},${ay - 7} ${ax + arrow - 10},${ay - 13} ${ax + arrow},${ay} ${ax + arrow - 10},${ay + 13} ${ax + arrow - 10},${ay + 7} ${ax},${ay + 7}" fill="#B4C7E7"/>`)
      }
    })
  } else if (layout === 'chevronProcess') {
    const tip = 22
    const bw = (W - 16 + tip * (n - 1) * 0.4) / n
    const bh = Math.min(80, H - 40)
    const y = (H - bh) / 2
    texts.forEach((t, i) => {
      const x = 8 + i * (bw - tip * 0.4)
      const notch = i === 0 ? 0 : tip
      parts.push(`<polygon points="${x},${y} ${x + bw - tip},${y} ${x + bw},${y + bh / 2} ${x + bw - tip},${y + bh} ${x},${y + bh} ${x + notch},${y + bh / 2}" fill="${OFFICE_COLORS[i % 2 ? 4 : 0]}"/>`)
      parts.push(boxText(x + bw / 2 + notch / 4, y + bh / 2, t, 13))
    })
  } else if (layout === 'basicCycle') {
    const cx = W / 2
    const cy = H / 2
    const R = Math.min(W, H) / 2 - 42
    const r = Math.min(38, (Math.PI * R) / n - 4)
    texts.forEach((t, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2
      const x = cx + R * Math.cos(a)
      const y = cy + R * Math.sin(a)
      const a2 = a + (Math.PI * 2) / n / 2
      const mx = cx + R * Math.cos(a2)
      const my = cy + R * Math.sin(a2)
      const rot = (a2 * 180) / Math.PI + 90
      parts.push(`<polygon points="-7,-6 3,-6 3,-11 11,0 3,11 3,6 -7,6" transform="translate(${mx},${my}) rotate(${rot})" fill="#B4C7E7"/>`)
      parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${OFFICE_COLORS[i % OFFICE_COLORS.length]}"/>`)
      parts.push(boxText(x, y, t, 12))
    })
  } else if (layout === 'hierarchy') {
    const [root, ...kids] = texts
    const bw = 110
    const bh = 46
    const rx = W / 2 - bw / 2
    parts.push(`<rect x="${rx}" y="16" width="${bw}" height="${bh}" fill="${accent}"/>`)
    parts.push(boxText(W / 2, 16 + bh / 2, root, 13))
    const count = Math.max(kids.length, 1)
    const cw = Math.min(bw, (W - 16 - 10 * (count - 1)) / count)
    const total = count * cw + (count - 1) * 10
    const startX = (W - total) / 2
    const cy = H - bh - 24
    if (kids.length) {
      const midY = (16 + bh + cy) / 2
      parts.push(`<line x1="${W / 2}" y1="${16 + bh}" x2="${W / 2}" y2="${midY}" stroke="#8FAADC" stroke-width="2"/>`)
      parts.push(`<line x1="${startX + cw / 2}" y1="${midY}" x2="${startX + total - cw / 2}" y2="${midY}" stroke="#8FAADC" stroke-width="2"/>`)
      kids.forEach((t, i) => {
        const x = startX + i * (cw + 10)
        parts.push(`<line x1="${x + cw / 2}" y1="${midY}" x2="${x + cw / 2}" y2="${cy}" stroke="#8FAADC" stroke-width="2"/>`)
        parts.push(`<rect x="${x}" y="${cy}" width="${cw}" height="${bh}" fill="${accent}"/>`)
        parts.push(boxText(x + cw / 2, cy + bh / 2, t, 12))
      })
    }
  } else if (layout === 'basicPyramid') {
    const top = 12
    const base = H - 12
    const levelH = (base - top) / n
    const half = Math.min(W / 2 - 10, (base - top) * 0.9)
    texts.forEach((t, i) => {
      const y1 = top + i * levelH
      const y2 = y1 + levelH
      const w1 = (half * (y1 - top)) / (base - top)
      const w2 = (half * (y2 - top)) / (base - top)
      parts.push(`<polygon points="${W / 2 - w1},${y1} ${W / 2 + w1},${y1} ${W / 2 + w2},${y2} ${W / 2 - w2},${y2}" fill="${OFFICE_COLORS[i % OFFICE_COLORS.length]}" stroke="#fff" stroke-width="2"/>`)
      parts.push(boxText(W / 2, (y1 + y2) / 2 + (i === 0 ? levelH * 0.18 : 0), t, 13))
    })
  } else if (layout === 'basicVenn') {
    const r = Math.min(H / 2 - 12, W / (n + 1))
    const cx = W / 2
    const cy = H / 2
    const spread = n === 1 ? 0 : r * 0.62
    texts.forEach((t, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2
      const x = cx + spread * Math.cos(a)
      const y = cy + spread * Math.sin(a)
      parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${OFFICE_COLORS[i % OFFICE_COLORS.length]}" fill-opacity="0.55"/>`)
      parts.push(boxText(cx + spread * 1.35 * Math.cos(a), cy + spread * 1.35 * Math.sin(a), t, 13, '#fff'))
    })
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`
}

// ---------------------------------------------------------------- 3D models (stock, shaded SVG)

export const STOCK_3D_MODELS: { id: string; label: string }[] = [
  { id: 'cube', label: 'Cube' },
  { id: 'sphere', label: 'Sphere' },
  { id: 'cylinder', label: 'Cylinder' },
  { id: 'cone', label: 'Cone' },
  { id: 'pyramid', label: 'Pyramid' },
  { id: 'torus', label: 'Torus' }
]

export function model3dSvg(id: string, color = '#4472C4', size = 240) {
  const S = size
  const defs = `<defs>
    <radialGradient id="g-sphere" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="0.35" stop-color="${color}"/><stop offset="1" stop-color="#0b1a38"/></radialGradient>
    <linearGradient id="g-side" x1="0" x2="1"><stop offset="0" stop-color="#0b1a38" stop-opacity="0.55"/><stop offset="0.35" stop-color="${color}"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.4"/><stop offset="1" stop-color="#0b1a38" stop-opacity="0.6"/></linearGradient>
  </defs>`
  let body = ''
  const shadow = `<ellipse cx="${S / 2}" cy="${S * 0.9}" rx="${S * 0.32}" ry="${S * 0.05}" fill="#000" opacity="0.18"/>`
  if (id === 'cube') {
    body = `<polygon points="120,30 205,75 120,120 35,75" fill="${color}" style="filter:brightness(1.35)"/>
      <polygon points="35,75 120,120 120,210 35,165" fill="${color}"/>
      <polygon points="205,75 120,120 120,210 205,165" fill="${color}" style="filter:brightness(0.65)"/>`
  } else if (id === 'sphere') {
    body = `<circle cx="120" cy="115" r="85" fill="url(#g-sphere)"/>`
  } else if (id === 'cylinder') {
    body = `<path d="M50,55 V175 A70,22 0 0,0 190,175 V55 Z" fill="url(#g-side)"/><ellipse cx="120" cy="55" rx="70" ry="22" fill="${color}" style="filter:brightness(1.35)"/>`
  } else if (id === 'cone') {
    body = `<path d="M120,25 L190,180 A70,22 0 0,1 50,180 Z" fill="url(#g-side)"/>`
  } else if (id === 'pyramid') {
    body = `<polygon points="120,25 40,170 115,200" fill="${color}"/><polygon points="120,25 115,200 200,165" fill="${color}" style="filter:brightness(0.65)"/>`
  } else if (id === 'torus') {
    body = `<ellipse cx="120" cy="120" rx="95" ry="55" fill="url(#g-sphere)"/><ellipse cx="120" cy="112" rx="42" ry="20" fill="#fff"/><path d="M78,112 A42,20 0 0,1 162,112" fill="none" stroke="#0b1a38" stroke-opacity="0.35" stroke-width="4"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 240 240">${defs}${shadow}${body}</svg>`
}
