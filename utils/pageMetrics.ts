import { MARGINS, PAGE_SIZES } from '~/constants/word'
import {
  WORD_FOOTER_FROM_BOTTOM_IN,
  WORD_HEADER_FROM_TOP_IN,
  WORD_PAGE_GAP_IN,
  WORD_PX_PER_IN,
  WORD_TWIPS_PER_IN
} from '~/constants/wordBehavior'
import type { MarginPreset, Orientation, PageMetrics, PageSize } from '~/types/word'

export type MarginBox = { t: number; r: number; b: number; l: number; label?: string }

/**
 * Full Word page geometry in document inches.
 * View/zoom converts these to CSS px only at render time.
 *
 * Regions (portrait, from page top):
 *   0 ──────────────── page top
 *   headerFromTop ──── header top (OOXML w:header)
 *   margin.t ───────── body top (top margin)
 *   … usable body …
 *   height − margin.b ─ body bottom
 *   height − footerFromBottom ─ footer bottom (OOXML w:footer)
 *   height ─────────── page bottom
 */
export type PageGeometry = PageMetrics & {
  headerFromTopIn: number
  footerFromBottomIn: number
  /** Body top Y from page top (inches) — equals top margin. */
  bodyTopIn: number
  /** Body bottom Y from page top (inches). */
  bodyBottomIn: number
  /** Usable body height (page − top − bottom margins). */
  bodyHeightIn: number
  /** Workspace gap between sheets (view chrome, not document). */
  pageGapIn: number
}

export function twipsToInches(twips: number) {
  return Number(twips) / WORD_TWIPS_PER_IN
}

export function inchesToTwips(inches: number) {
  return Math.round(Number(inches) * WORD_TWIPS_PER_IN)
}

export function mmToInches(mm: number) {
  return Number(mm) / 25.4
}

export function inchesToMm(inches: number) {
  return Number(inches) * 25.4
}

export function getPageMetrics(
  pageSize: PageSize,
  orientation: Orientation,
  margins: MarginPreset,
  custom?: MarginBox | null
): PageMetrics {
  const size = PAGE_SIZES[pageSize]
  const landscape = orientation === 'landscape'
  const widthIn = landscape ? size.h : size.w
  const heightIn = landscape ? size.w : size.h
  const preset = MARGINS[margins] || MARGINS.normal
  const margin = custom
    ? { t: custom.t, r: custom.r, b: custom.b, l: custom.l, label: custom.label || 'Custom' }
    : preset

  return {
    widthIn,
    heightIn,
    margin,
    contentWidthIn: widthIn - margin.l - margin.r,
    contentHeightIn: heightIn - margin.t - margin.b
  }
}

/**
 * Resolve Print Layout geometry from page metrics + section header/footer distances.
 * Body usable area = page height − top margin − bottom margin (Word default model).
 * Header/footer occupy the margin bands; they do not shrink body unless content overflows
 * (overflow push is handled separately when measuring HF content height).
 */
export function getPageGeometry(
  metrics: PageMetrics,
  opts?: { headerFromTopIn?: number; footerFromBottomIn?: number; pageGapIn?: number }
): PageGeometry {
  const headerFromTopIn = opts?.headerFromTopIn ?? WORD_HEADER_FROM_TOP_IN
  const footerFromBottomIn = opts?.footerFromBottomIn ?? WORD_FOOTER_FROM_BOTTOM_IN
  const pageGapIn = opts?.pageGapIn ?? WORD_PAGE_GAP_IN
  const bodyTopIn = metrics.margin.t
  const bodyBottomIn = metrics.heightIn - metrics.margin.b
  const bodyHeightIn = Math.max(0, bodyBottomIn - bodyTopIn)

  return {
    ...metrics,
    headerFromTopIn,
    footerFromBottomIn,
    bodyTopIn,
    bodyBottomIn,
    bodyHeightIn,
    pageGapIn,
    contentHeightIn: bodyHeightIn,
    contentWidthIn: metrics.widthIn - metrics.margin.l - metrics.margin.r
  }
}

/** Screen pixels for a document length at the given zoom %. Zoom is view-only. */
export function inchesToPx(inches: number, zoom = 100) {
  return (Number(inches) * WORD_PX_PER_IN * zoom) / 100
}

export function pxToInches(px: number, zoom = 100) {
  return (Number(px) * 100) / (WORD_PX_PER_IN * zoom)
}

export function snapInches(value: number, step = 1 / 16) {
  return Math.round(value / step) * step
}

/** Body spacer across the workspace gap: bottom margin + gray gap + next top margin. */
export function bodySpacerIn(geometry: Pick<PageGeometry, 'margin' | 'pageGapIn'>) {
  return geometry.margin.b + geometry.pageGapIn + geometry.margin.t
}

export type PageGeometryPx = {
  widthPx: number
  heightPx: number
  marginTopPx: number
  marginRightPx: number
  marginBottomPx: number
  marginLeftPx: number
  contentWidthPx: number
  contentHeightPx: number
  headerFromTopPx: number
  footerFromBottomPx: number
  bodyTopPx: number
  bodyBottomPx: number
  pageGapPx: number
  bodySpacerPx: number
  pageStridePx: number
}

/** Convert page geometry to layout pixels at zoom (usually 100 in Print Layout; stage CSS-zooms). */
export function pageGeometryToPx(geometry: PageGeometry, zoom = 100): PageGeometryPx {
  const widthPx = inchesToPx(geometry.widthIn, zoom)
  const heightPx = inchesToPx(geometry.heightIn, zoom)
  const marginTopPx = inchesToPx(geometry.margin.t, zoom)
  const marginRightPx = inchesToPx(geometry.margin.r, zoom)
  const marginBottomPx = inchesToPx(geometry.margin.b, zoom)
  const marginLeftPx = inchesToPx(geometry.margin.l, zoom)
  const contentHeightPx = inchesToPx(geometry.bodyHeightIn, zoom)
  const contentWidthPx = inchesToPx(geometry.contentWidthIn, zoom)
  const headerFromTopPx = inchesToPx(geometry.headerFromTopIn, zoom)
  const footerFromBottomPx = inchesToPx(geometry.footerFromBottomIn, zoom)
  const pageGapPx = inchesToPx(geometry.pageGapIn, zoom)
  const bodySpacerPx = inchesToPx(bodySpacerIn(geometry), zoom)

  return {
    widthPx,
    heightPx,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    contentWidthPx,
    contentHeightPx,
    headerFromTopPx,
    footerFromBottomPx,
    bodyTopPx: marginTopPx,
    bodyBottomPx: heightPx - marginBottomPx,
    pageGapPx,
    bodySpacerPx,
    pageStridePx: heightPx + pageGapPx
  }
}
