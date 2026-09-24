/**
 * Microsoft Word desktop / Microsoft 365 — Print Layout geometry.
 *
 * Authoritative sources (do not invent spacing):
 * - ISO 216 A4 = 210×297 mm → OOXML twips via round(mm × 1440 / 25.4)
 *   Common Word A4: w:pgSz w:w="11906" w:h="16838"
 *   (ISO/IEC 29500 / DocumentFormat.OpenXml PageSize; docx section defaults)
 * - Normal margins: 1" (1440 twips) all sides
 *   (Microsoft Support — Change margins; OOXML w:pgMar)
 * - Header from top / Footer from bottom: 0.5" (720 twips)
 *   Word UI + Microsoft OpenXml sample (w:header="720"); OOXML omitted-default is 708
 * - Header: distance from page top edge → top of header (OOXML w:header)
 * - Footer: distance from page bottom edge → bottom of footer (OOXML w:footer)
 * - Body: top/bottom margins are distance from page edges to body text
 * - Normal style (Word 2013+ / M365): Calibri 11 pt, Multiple 1.08,
 *   Before 0 pt, After 8 pt
 * - DisplayPageBoundaries: white margins on each sheet + gray workspace between
 *   (Word VBA View.DisplayPageBoundaries)
 *
 * Document units: inches (and twips at the Office boundary).
 * Screen: CSS reference pixel = 96 px/in (view transform only — zoom does not
 * change document measurements).
 */

/** Twentieths of a point (OOXML). */
export const WORD_TWIPS_PER_IN = 1440

/** CSS px for 1 inch at 100% zoom (CSS reference pixel). */
export const WORD_PX_PER_IN = 96

/** Points per inch (typography / Word layout). */
export const WORD_PT_PER_IN = 72

/** A4 in OOXML twips (210 mm × 297 mm). */
export const WORD_A4_TWIPS = { w: 11906, h: 16838 } as const

/** A4 width/height in inches (exact from OOXML twips). */
export const WORD_A4_IN = {
  w: WORD_A4_TWIPS.w / WORD_TWIPS_PER_IN,
  h: WORD_A4_TWIPS.h / WORD_TWIPS_PER_IN
} as const

/** US Letter in OOXML twips (8.5" × 11"). */
export const WORD_LETTER_TWIPS = { w: 12240, h: 15840 } as const

/** US Letter. */
export const WORD_LETTER_IN = { w: 8.5, h: 11 } as const

/** Default paper for this product (international A4 per product brief). */
export const WORD_DEFAULT_PAGE_SIZE = 'a4' as const

/** Normal margin preset — Layout → Margins → Normal / Page Setup default. */
export const WORD_MARGIN_NORMAL_IN = { t: 1, r: 1, b: 1, l: 1 } as const

/** Page Setup → Layout → From edge (Word UI 0.5"). */
export const WORD_HEADER_FROM_TOP_IN = 0.5
export const WORD_FOOTER_FROM_BOTTOM_IN = 0.5

/** Same distances in twips (720 = exactly 0.5"). */
export const WORD_HEADER_FROM_TOP_TWIPS = 720
export const WORD_FOOTER_FROM_BOTTOM_TWIPS = 720

/** Normal paragraph style. */
export const WORD_NORMAL = {
  fontFamily: 'Calibri',
  fontSizePt: 11,
  lineSpacingMultiple: 1.08,
  spaceBeforePt: 0,
  spaceAfterPt: 8
} as const

/**
 * Built-in Header / Footer paragraph styles in Word are typically
 * Calibri 11 with single spacing and no extra space after.
 */
export const WORD_HEADER_FOOTER_STYLE = {
  fontFamily: 'Calibri',
  fontSizePt: 11,
  lineSpacingMultiple: 1,
  spaceAfterPt: 0
} as const

/**
 * Gray workspace (“stage”) behind pages in classic Windows Print Layout.
 * Not a document color — view chrome only.
 */
export const WORD_WORKSPACE_GRAY = '#AFAFAF'

/** Thin page outline + soft shadow (Word sheet edge). */
export const WORD_PAGE_OUTLINE = '#A6A6A6'

/**
 * Gray strip BETWEEN stacked white pages at 100% zoom when
 * “Show white space between pages” is on. Margins stay on each page;
 * this gap is workspace only (~0.25" / 24 CSS px at 96 dpi).
 */
export const WORD_PAGE_GAP_IN = 0.25
export const WORD_PAGE_GAP_PX = WORD_PAGE_GAP_IN * WORD_PX_PER_IN

/** Top inset of first page in the canvas (view chrome). */
export const WORD_CANVAS_PAD_TOP_PX = 12
export const WORD_CANVAS_PAD_X_PX = 48
export const WORD_CANVAS_PAD_BOTTOM_PX = 40

export const WORD_RIBBON_BG = '#F3F2F1'
export const WORD_BRAND_BLUE = '#2B579A'
