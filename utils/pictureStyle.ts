/**
 * CSS for a Word picture from its node attributes. Shared by the picture node view and the
 * Picture Format galleries so every thumbnail previews exactly what will be applied.
 */

export const ARTISTIC_FILTERS: Record<string, string> = {
  none: '',
  blur: 'blur(1.2px)',
  pencil: 'grayscale(1) contrast(1.35) brightness(1.05)',
  lineDrawing: 'grayscale(1) contrast(3) brightness(1.4)',
  glow: 'brightness(1.12) contrast(1.08) saturate(1.25)',
  paint: 'contrast(1.2) saturate(1.4)',
  photocopy: 'grayscale(1) contrast(1.8) brightness(1.1)',
  watercolor: 'saturate(1.35) contrast(0.92) blur(0.4px)',
  marker: 'saturate(1.6) contrast(1.15)',
  glass: 'blur(0.8px) brightness(1.15) saturate(0.8)',
  cement: 'grayscale(0.6) contrast(1.4) brightness(0.95)',
  negative: 'invert(1)'
}

export const RECOLOR_FILTERS: Record<string, string> = {
  none: '',
  grayscale: 'grayscale(1)',
  sepia: 'sepia(0.85)',
  washout: 'brightness(1.45) contrast(0.45) saturate(0.6)',
  blackWhite: 'grayscale(1) contrast(4)',
  blue: 'grayscale(1) sepia(1) hue-rotate(180deg) saturate(2.2)',
  orange: 'grayscale(1) sepia(1) hue-rotate(-15deg) saturate(3)',
  green: 'grayscale(1) sepia(1) hue-rotate(60deg) saturate(1.8)',
  gold: 'grayscale(1) sepia(1) saturate(2.5)',
  darkBlue: 'grayscale(1) sepia(1) hue-rotate(185deg) saturate(3) brightness(0.7)'
}

const SHADOWS: Record<string, string> = {
  outer: '3px 3px 8px rgba(0,0,0,0.35)',
  center: '0 0 12px rgba(0,0,0,0.45)',
  offsetBottom: '0 6px 8px -2px rgba(0,0,0,0.4)',
  perspective: '10px 12px 10px -6px rgba(0,0,0,0.35)',
  inner: 'inset 0 0 10px rgba(0,0,0,0.6)'
}

export function pictureStyle(a: Record<string, any>, opts: { cropping?: boolean; thumb?: boolean } = {}) {
  const width = Number(a.width) || null
  const height = Number(a.height) || null
  const scale = opts.thumb ? 0.35 : 1
  const borderWidth = (Number(a.borderWidth) || 0) * scale
  const borderColor = a.borderColor || '#000000'
  const borderStyle = a.borderStyle || 'solid'
  const brightness = 1 + (Number(a.brightness) || 0) / 100
  const contrast = 1 + (Number(a.contrast) || 0) / 100
  const saturate = (a.saturate === 0 ? 0 : Number(a.saturate) || 100) / 100
  const sharpness = Number(a.sharpness) || 0
  const sharp = 1 + Math.max(0, sharpness) / 200
  const soften = sharpness < 0 ? `blur(${(-sharpness / 50) * scale}px)` : ''
  const flipH = a.flipH ? -1 : 1
  const flipV = a.flipV ? -1 : 1
  const filters = [
    `brightness(${brightness}) contrast(${contrast * sharp}) saturate(${saturate})`,
    RECOLOR_FILTERS[a.recolor] || '',
    ARTISTIC_FILTERS[a.artistic] || '',
    soften
  ]
  const shadows: string[] = []
  const shadowKind = a.shadow === true || a.shadow === 'true' ? 'outer' : a.shadow
  if (shadowKind && SHADOWS[shadowKind]) shadows.push(SHADOWS[shadowKind])
  if (a.glowColor && Number(a.glowSize)) shadows.push(`0 0 ${Number(a.glowSize) * scale}px ${Number(a.glowSize) * 0.5 * scale}px ${a.glowColor}`)
  const soft = Number(a.softEdge) || 0
  const softPx = soft * scale
  const mask = soft
    ? `linear-gradient(to right, transparent, #000 ${softPx}px, #000 calc(100% - ${softPx}px), transparent), linear-gradient(to bottom, transparent, #000 ${softPx}px, #000 calc(100% - ${softPx}px), transparent)`
    : ''
  const radius = a.radius === 'oval' ? '50%' : a.radius != null && a.radius !== '' ? `${Number(a.radius) * scale}px` : '0'
  const transform = [`scaleX(${flipH}) scaleY(${flipV})`]
  if (a.tilt === 'left') transform.unshift('perspective(600px) rotateY(18deg)')
  if (a.tilt === 'right') transform.unshift('perspective(600px) rotateY(-18deg)')
  if (a.tilt === 'rotated') transform.unshift('rotate(-4deg)')
  const style: Record<string, string> = {
    width: opts.thumb ? '100%' : width ? `${width}px` : 'auto',
    height: opts.thumb ? '100%' : height ? `${height}px` : 'auto',
    objectFit: opts.thumb ? 'cover' : '',
    boxSizing: 'border-box',
    border: borderWidth ? `${Math.max(1, borderWidth)}px ${borderStyle} ${borderColor}` : 'none',
    borderRadius: radius,
    boxShadow: shadows.join(', ') || 'none',
    transform: transform.join(' '),
    filter: filters.filter(Boolean).join(' '),
    opacity: String(1 - (Number(a.transparency) || 0) / 100)
  }
  if (!opts.thumb) {
    const cropT = Number(a.cropT) || 0
    const cropR = Number(a.cropR) || 0
    const cropB = Number(a.cropB) || 0
    const cropL = Number(a.cropL) || 0
    style.clipPath = opts.cropping ? 'none' : `inset(${cropT}% ${cropR}% ${cropB}% ${cropL}%${radius !== '0' ? ` round ${radius}` : ''})`
  }
  if (mask) {
    // Vue adds vendor prefixes where the browser needs them
    style.maskImage = mask
    style.maskComposite = 'intersect'
  }
  if (a.reflection) style.boxReflect = `below ${opts.thumb ? 1 : 3}px linear-gradient(transparent 55%, rgba(0,0,0,0.35))`
  return style
}

/** Word Picture Styles gallery (subset of the 28 built-in styles). */
export const PICTURE_STYLES: { id: string; label: string; attrs: Record<string, any> }[] = [
  { id: 'simpleWhite', label: 'Simple Frame, White', attrs: { borderWidth: 7, borderColor: '#ffffff', borderStyle: 'solid', shadow: 'outer' } },
  { id: 'bevelMatte', label: 'Beveled Matte, White', attrs: { borderWidth: 10, borderColor: '#f2f2f2', borderStyle: 'ridge', shadow: 'outer' } },
  { id: 'metal', label: 'Metal Frame', attrs: { borderWidth: 6, borderColor: '#a6a6a6', borderStyle: 'groove', shadow: 'outer' } },
  { id: 'dropShadow', label: 'Drop Shadow Rectangle', attrs: { shadow: 'perspective' } },
  { id: 'reflectedRounded', label: 'Reflected Rounded Rectangle', attrs: { radius: 18, reflection: true } },
  { id: 'softRect', label: 'Soft Edge Rectangle', attrs: { softEdge: 14 } },
  { id: 'doubleBlack', label: 'Double Frame, Black', attrs: { borderWidth: 6, borderColor: '#000000', borderStyle: 'double' } },
  { id: 'thickBlack', label: 'Thick Matte, Black', attrs: { borderWidth: 12, borderColor: '#262626', borderStyle: 'solid', shadow: 'outer' } },
  { id: 'simpleBlack', label: 'Simple Frame, Black', attrs: { borderWidth: 4, borderColor: '#000000', borderStyle: 'solid' } },
  { id: 'roundedDiagonal', label: 'Rounded Diagonal Corner, White', attrs: { radius: 28, borderWidth: 6, borderColor: '#ffffff', shadow: 'outer' } },
  { id: 'centerShadow', label: 'Center Shadow Rectangle', attrs: { shadow: 'center' } },
  { id: 'softOval', label: 'Soft Edge Oval', attrs: { radius: 'oval', softEdge: 10 } },
  { id: 'reflectedBevel', label: 'Reflected Bevel, Black', attrs: { borderWidth: 8, borderColor: '#262626', borderStyle: 'ridge', radius: 8, reflection: true } },
  { id: 'rotatedWhite', label: 'Rotated, White', attrs: { borderWidth: 8, borderColor: '#ffffff', shadow: 'outer', tilt: 'rotated' } },
  { id: 'perspectiveLeft', label: 'Relaxed Perspective, White', attrs: { borderWidth: 6, borderColor: '#ffffff', shadow: 'perspective', tilt: 'left' } },
  { id: 'moderate', label: 'Moderate Frame, Black', attrs: { borderWidth: 8, borderColor: '#404040', borderStyle: 'solid', radius: 4, shadow: 'inner' } },
  { id: 'ovalBlack', label: 'Metal Oval', attrs: { radius: 'oval', borderWidth: 6, borderColor: '#7f7f7f', borderStyle: 'groove', shadow: 'outer' } },
  { id: 'glowBlue', label: 'Bevel Perspective Glow', attrs: { glowColor: 'rgba(68,114,196,0.55)', glowSize: 10, radius: 6 } }
]

/** Attributes a picture style may set — cleared before applying a new style. */
export const STYLE_KEYS_RESET = {
  borderWidth: 0,
  borderColor: null,
  borderStyle: 'solid',
  shadow: false,
  radius: null,
  reflection: false,
  softEdge: 0,
  glowColor: null,
  glowSize: 0,
  tilt: null
}
