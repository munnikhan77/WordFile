<script setup>
import { NodeSelection } from '@tiptap/pm/state'
import { compressImage, removeImageBackground } from '~/utils/office/pictureEdit'
import { ARTISTIC_FILTERS, PICTURE_STYLES, STYLE_KEYS_RESET, pictureStyle } from '~/utils/pictureStyle'

const props = defineProps({
  editor: { type: Object, default: null },
  tick: { type: Number, default: 0 }
})

const changeInput = ref(null)
const busy = ref(false)
const dialog = ref(null)

// ---------------------------------------------------------------- current picture

function attrs() {
  props.tick
  return props.editor?.getAttributes('image') || {}
}

const src = computed(() => attrs().src || '')

function patch(next) {
  if (!props.editor) return
  props.editor.chain().focus().updateAttributes('image', next).run()
}

/** Thumbnail style: the current picture with `extra` attributes applied (Word live previews). */
function thumb(extra) {
  return pictureStyle({ ...attrs(), ...extra, width: null, height: null }, { thumb: true })
}

// ---------------------------------------------------------------- Adjust

async function removeBackground() {
  if (!src.value || busy.value) return
  busy.value = true
  try {
    const originalSrc = attrs().originalSrc || src.value
    const next = await removeImageBackground(src.value)
    patch({ originalSrc, src: next, bgRemoved: true })
  } catch {
    window.alert('Could not remove the background. Try a photo with a plain backdrop.')
  } finally {
    busy.value = false
  }
}

const SHARPEN = [-50, -25, 0, 25, 50]
const LEVELS = [-40, -20, 0, 20, 40]

const SATURATION = [0, 33, 66, 100, 133, 166, 200, 300]
const RECOLORS = [
  { id: 'none', label: 'No Recolor' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'washout', label: 'Washout' },
  { id: 'blackWhite', label: 'Black and White: 50%' },
  { id: 'blue', label: 'Blue, Accent color 1 Light' },
  { id: 'orange', label: 'Orange, Accent color 2 Light' },
  { id: 'green', label: 'Green, Accent color 6 Light' },
  { id: 'gold', label: 'Gold, Accent color 4 Light' },
  { id: 'darkBlue', label: 'Dark Blue, Text color 2 Dark' }
]
const ARTISTIC_LABELS = {
  none: 'None',
  blur: 'Blur',
  pencil: 'Pencil Grayscale',
  lineDrawing: 'Line Drawing',
  glow: 'Glow Diffused',
  paint: 'Paint Brush',
  photocopy: 'Photocopy',
  watercolor: 'Watercolor Sponge',
  marker: 'Marker',
  glass: 'Glass',
  cement: 'Cement',
  negative: 'Film Grain (Negative)'
}
const TRANSPARENCY = [0, 15, 30, 50, 65, 80, 95]

// Compress Pictures dialog
const compressRes = ref(150)
async function compressPicture() {
  dialog.value = null
  if (!src.value || busy.value) return
  busy.value = true
  try {
    const originalSrc = attrs().originalSrc || src.value
    const maxSide = { 330: 2400, 220: 1600, 150: 1024, 96: 640 }[compressRes.value] || 1024
    const result = await compressImage(src.value, { maxSide, quality: compressRes.value >= 220 ? 0.85 : 0.7 })
    const displayW = Number(attrs().width) || Math.min(480, result.width)
    const ratio = result.height / Math.max(result.width, 1)
    patch({ originalSrc, src: result.src, originalWidth: result.width, originalHeight: result.height, width: displayW, height: Math.round(displayW * ratio) })
  } catch {
    window.alert('Could not compress this picture.')
  } finally {
    busy.value = false
  }
}

function replaceSrc(next) {
  const probe = new window.Image()
  probe.onload = () => {
    // Word keeps the frame size and formatting, fitting the new picture's aspect ratio
    const w = Number(attrs().width) || Math.min(480, probe.naturalWidth)
    patch({
      src: next,
      originalSrc: next,
      originalWidth: probe.naturalWidth,
      originalHeight: probe.naturalHeight,
      width: w,
      height: Math.round((w * probe.naturalHeight) / Math.max(probe.naturalWidth, 1)),
      bgRemoved: false,
      cropT: 0,
      cropR: 0,
      cropB: 0,
      cropL: 0
    })
  }
  probe.src = next
}

function onChangePicture(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => replaceSrc(String(reader.result))
  reader.readAsDataURL(file)
}

async function changeFromClipboard() {
  try {
    const items = await navigator.clipboard.read()
    for (const item of items) {
      const type = item.types.find((t) => t.startsWith('image/'))
      if (!type) continue
      const blob = await item.getType(type)
      const reader = new FileReader()
      reader.onload = () => replaceSrc(String(reader.result))
      reader.readAsDataURL(blob)
      return
    }
    window.alert('There is no picture on the Clipboard.')
  } catch {
    window.alert('The browser did not allow reading the Clipboard.')
  }
}

const ADJUST_RESET = {
  brightness: 0,
  contrast: 0,
  saturate: 100,
  sharpness: 0,
  artistic: 'none',
  recolor: 'none',
  transparency: 0,
  ...STYLE_KEYS_RESET
}

function resetPicture(withSize) {
  const a = attrs()
  const next = { ...ADJUST_RESET, rotate: 0, flipH: false, flipV: false, cropT: 0, cropR: 0, cropB: 0, cropL: 0, cropping: false }
  if (a.originalSrc) next.src = a.originalSrc
  if (a.bgRemoved) next.bgRemoved = false
  if (withSize) {
    const w = Number(a.originalWidth) || Number(a.width) || 240
    const h = Number(a.originalHeight) || Number(a.height) || 180
    const scale = Math.min(1, 624 / w)
    next.width = Math.round(w * scale)
    next.height = Math.round(h * scale)
  }
  patch(next)
}

// ---------------------------------------------------------------- Picture Styles

const galleryEl = ref(null)
function scrollGallery(dir) {
  const el = galleryEl.value
  if (el) el.scrollBy({ top: dir * el.clientHeight, behavior: 'smooth' })
}

function applyStyle(style) {
  patch({ ...STYLE_KEYS_RESET, ...style.attrs })
}

const THEME_COLORS = [
  ['#FFFFFF', '#000000', '#E7E6E6', '#44546A', '#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47'],
  ['#F2F2F2', '#7F7F7F', '#D0CECE', '#D6DCE4', '#D9E2F3', '#FBE5D5', '#EDEDED', '#FFF2CC', '#DEEBF6', '#E2EFD9'],
  ['#D8D8D8', '#595959', '#AEABAB', '#ADB9CA', '#B4C6E7', '#F7CBAC', '#DBDBDB', '#FEE599', '#BDD7EE', '#C5E0B3'],
  ['#BFBFBF', '#3F3F3F', '#757070', '#8496B0', '#8EAADB', '#F4B183', '#C9C9C9', '#FFD965', '#9DC3E6', '#A8D08D'],
  ['#A5A5A5', '#262626', '#3A3838', '#323F4F', '#2F5496', '#C55A11', '#7B7B7B', '#BF9000', '#2E75B5', '#538135']
]
const STANDARD_COLORS = ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0']
const WEIGHTS = [0.25, 0.5, 0.75, 1, 1.5, 2.25, 3, 4.5, 6]
const DASHES = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dash' },
  { id: 'dotted', label: 'Round Dot' },
  { id: 'double', label: 'Double' }
]
const borderSub = ref(null)
const customBorder = ref('#4472C4')

function setBorderColor(color) {
  if (!color) {
    patch({ borderColor: null, borderWidth: 0 })
    return
  }
  patch({ borderColor: color, borderWidth: Number(attrs().borderWidth) || 1 })
}

function setBorderWeight(pt) {
  // points → px (Word weights are in points)
  patch({ borderWidth: Math.max(1, Math.round((pt * 96) / 72)), borderColor: attrs().borderColor || '#000000' })
}

function setBorderDash(id) {
  patch({ borderStyle: id, borderWidth: Math.max(Number(attrs().borderWidth) || 1, id === 'double' ? 4 : 1), borderColor: attrs().borderColor || '#000000' })
}

const effectSub = ref('preset')
const EFFECTS = {
  preset: [
    { label: 'No Preset', attrs: { shadow: false, glowColor: null, glowSize: 0, softEdge: 0, reflection: false, tilt: null } },
    { label: 'Preset 1', attrs: { shadow: 'outer' } },
    { label: 'Preset 2', attrs: { shadow: 'outer', reflection: true } },
    { label: 'Preset 3', attrs: { shadow: 'perspective', tilt: 'left' } },
    { label: 'Preset 4', attrs: { glowColor: 'rgba(68,114,196,0.6)', glowSize: 8, shadow: 'outer' } }
  ],
  shadow: [
    { label: 'No Shadow', attrs: { shadow: false } },
    { label: 'Offset: Bottom Right', attrs: { shadow: 'outer' } },
    { label: 'Offset: Bottom', attrs: { shadow: 'offsetBottom' } },
    { label: 'Offset: Center', attrs: { shadow: 'center' } },
    { label: 'Inside: Center', attrs: { shadow: 'inner' } },
    { label: 'Perspective: Diagonal Upper Left', attrs: { shadow: 'perspective' } }
  ],
  reflection: [
    { label: 'No Reflection', attrs: { reflection: false } },
    { label: 'Tight Reflection: Touching', attrs: { reflection: true } }
  ],
  glow: [
    { label: 'No Glow', attrs: { glowColor: null, glowSize: 0 } },
    { label: 'Glow: 5 pt; Blue, Accent color 1', attrs: { glowColor: 'rgba(68,114,196,0.6)', glowSize: 6 } },
    { label: 'Glow: 8 pt; Orange, Accent color 2', attrs: { glowColor: 'rgba(237,125,49,0.6)', glowSize: 10 } },
    { label: 'Glow: 11 pt; Gold, Accent color 4', attrs: { glowColor: 'rgba(255,192,0,0.6)', glowSize: 14 } },
    { label: 'Glow: 18 pt; Green, Accent color 6', attrs: { glowColor: 'rgba(112,173,71,0.6)', glowSize: 22 } }
  ],
  softEdge: [
    { label: 'No Soft Edges', attrs: { softEdge: 0 } },
    { label: '1 Point', attrs: { softEdge: 2 } },
    { label: '2.5 Point', attrs: { softEdge: 4 } },
    { label: '5 Point', attrs: { softEdge: 8 } },
    { label: '10 Point', attrs: { softEdge: 14 } },
    { label: '25 Point', attrs: { softEdge: 30 } }
  ],
  rotation: [
    { label: 'No Rotation', attrs: { tilt: null } },
    { label: 'Perspective: Left', attrs: { tilt: 'left' } },
    { label: 'Perspective: Right', attrs: { tilt: 'right' } }
  ]
}
const EFFECT_TABS = [
  { id: 'preset', label: 'Preset' },
  { id: 'shadow', label: 'Shadow' },
  { id: 'reflection', label: 'Reflection' },
  { id: 'glow', label: 'Glow' },
  { id: 'softEdge', label: 'Soft Edges' },
  { id: 'rotation', label: '3-D Rotation' }
]

/** Picture Layout: Word converts the picture into a captioned SmartArt; here we add the caption block. */
const LAYOUTS = [
  { id: 'caption', label: 'Picture Caption', align: 'center' },
  { id: 'captionLeft', label: 'Picture Caption List', align: 'left' },
  { id: 'titled', label: 'Titled Picture Blocks', align: 'left', bold: true }
]
function applyLayout(layout) {
  const ed = props.editor
  const sel = ed?.state.selection
  if (!(sel instanceof NodeSelection)) return
  const text = layout.bold ? '<strong>[Title]</strong> [Text]' : '[Text]'
  ed.chain()
    .insertContentAt(sel.to, `<p style="text-align:${layout.align}">${text}</p>`)
    .run()
  patch({ radius: layout.id === 'titled' ? 0 : 6, shadow: 'outer' })
}

// ---------------------------------------------------------------- Accessibility

const altText = ref('')
const decorative = ref(false)
function openAltText() {
  altText.value = String(attrs().alt || '')
  decorative.value = attrs().alt === ''
  dialog.value = 'alt'
}
function saveAltText() {
  patch({ alt: decorative.value ? '' : altText.value.trim() })
  dialog.value = null
}

// ---------------------------------------------------------------- Arrange

const WRAPS = [
  { id: 'inline', text: 'In Line with Text', icon: 'fluent:text-wrap-off-20-regular' },
  { id: 'square', text: 'Square', icon: 'fluent:text-wrap-20-regular' },
  { id: 'tight', text: 'Tight', icon: 'fluent:text-wrap-20-regular' },
  { id: 'through', text: 'Through', icon: 'fluent:text-wrap-20-regular' },
  { id: 'topBottom', text: 'Top and Bottom', icon: 'fluent:text-align-justify-20-regular' },
  { id: 'behind', text: 'Behind Text', icon: 'fluent:layer-diagonal-20-regular' },
  { id: 'inFront', text: 'In Front of Text', icon: 'fluent:layer-20-regular' }
]

const POSITIONS = [
  { id: 'tl', label: 'Position in Top Left with Square Text Wrapping', h: 'left', v: 'top' },
  { id: 'tc', label: 'Position in Top Center with Square Text Wrapping', h: 'center', v: 'top' },
  { id: 'tr', label: 'Position in Top Right with Square Text Wrapping', h: 'right', v: 'top' },
  { id: 'ml', label: 'Position in Middle Left with Square Text Wrapping', h: 'left', v: 'middle' },
  { id: 'mc', label: 'Position in Middle Center with Square Text Wrapping', h: 'center', v: 'middle' },
  { id: 'mr', label: 'Position in Middle Right with Square Text Wrapping', h: 'right', v: 'middle' },
  { id: 'bl', label: 'Position in Bottom Left with Square Text Wrapping', h: 'left', v: 'bottom' },
  { id: 'bc', label: 'Position in Bottom Center with Square Text Wrapping', h: 'center', v: 'bottom' },
  { id: 'br', label: 'Position in Bottom Right with Square Text Wrapping', h: 'right', v: 'bottom' }
]

function contentBox() {
  const dom = props.editor?.view.dom
  const width = dom?.clientWidth || 624
  const style = dom ? getComputedStyle(dom) : null
  const pad = style ? parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) : 0
  return { width: Math.max(200, width - pad), height: 864 }
}

function offsetFor(h, v) {
  const a = attrs()
  const box = contentBox()
  const w = Number(a.width) || 240
  const hh = Number(a.height) || 180
  const x = h === 'left' ? 0 : h === 'center' ? (box.width - w) / 2 : box.width - w
  const y = v === 'top' ? 0 : v === 'middle' ? (box.height - hh) / 2 : box.height - hh
  return { x: Math.round(Math.max(0, x)), y: Math.round(Math.max(0, y)) }
}

function setWrap(id) {
  const a = attrs()
  patch({
    wrap: id,
    zIndex: id === 'behind' ? 0 : id === 'inFront' ? 6 : Math.max(1, Number(a.zIndex) || 1),
    offsetX: id === 'inline' ? 0 : a.offsetX,
    offsetY: id === 'inline' ? 0 : a.offsetY
  })
}

function setPosition(item) {
  const { x, y } = offsetFor(item.h, item.v)
  patch({ wrap: 'square', offsetX: x, offsetY: y, zIndex: Math.max(1, Number(attrs().zIndex) || 1) })
}

function arrange(kind) {
  const z = Number(attrs().zIndex) || 1
  const next = {
    forward: { zIndex: Math.min(12, z + 1) },
    front: { zIndex: 12 },
    inFront: { wrap: 'inFront', zIndex: 6 },
    backward: { zIndex: Math.max(0, z - 1) },
    back: { zIndex: 0 },
    behind: { wrap: 'behind', zIndex: 0 }
  }[kind]
  if (next.wrap === undefined && (attrs().wrap || 'inline') === 'inline') next.wrap = 'square'
  patch(next)
}

/** Align: floating pictures move relative to the margins; inline ones align their paragraph. */
function align(kind) {
  const a = attrs()
  if ((a.wrap || 'inline') === 'inline') {
    if (['left', 'center', 'right'].includes(kind)) props.editor?.chain().focus().setTextAlign(kind).run()
    return
  }
  const box = contentBox()
  const w = Number(a.width) || 240
  const h = Number(a.height) || 180
  const next = {}
  if (kind === 'left') next.offsetX = 0
  if (kind === 'center') next.offsetX = Math.round((box.width - w) / 2)
  if (kind === 'right') next.offsetX = Math.round(box.width - w)
  if (kind === 'top') next.offsetY = 0
  if (kind === 'middle') next.offsetY = Math.round((box.height - h) / 2)
  if (kind === 'bottom') next.offsetY = Math.round(box.height - h)
  patch(next)
}

function rotateBy(deg) {
  let next = (Number(attrs().rotate) || 0) + deg
  next = ((next % 360) + 360) % 360
  if (next > 180) next -= 360
  patch({ rotate: next })
}

const rotation = ref(0)
function openRotation() {
  rotation.value = Number(attrs().rotate) || 0
  dialog.value = 'rotate'
}

/** Selection Pane: every picture and shape in the document; click selects it. */
const objects = computed(() => {
  props.tick
  const ed = props.editor
  if (!ed) return []
  const list = []
  let pics = 0
  let shapes = 0
  ed.state.doc.descendants((node, pos) => {
    if (node.type.name === 'image') list.push({ pos, name: node.attrs.alt || `Picture ${++pics}` })
    if (node.type.name === 'shape') list.push({ pos, name: `Shape ${++shapes}` })
  })
  return list
})
function selectObject(pos) {
  props.editor?.chain().focus().setNodeSelection(pos).scrollIntoView().run()
}

// ---------------------------------------------------------------- Size

function crop() {
  patch({ cropping: !attrs().cropping })
}

/** Crop › Aspect Ratio: trim the picture evenly to the chosen ratio. */
function cropToRatio(rw, rh) {
  const a = attrs()
  const w = Number(a.originalWidth) || Number(a.width) || 1
  const h = Number(a.originalHeight) || Number(a.height) || 1
  const target = rw / rh
  const current = w / h
  const next = { cropT: 0, cropB: 0, cropL: 0, cropR: 0 }
  if (current > target) {
    const keep = target / current
    next.cropL = next.cropR = Math.round(((1 - keep) / 2) * 1000) / 10
  } else {
    const keep = current / target
    next.cropT = next.cropB = Math.round(((1 - keep) / 2) * 1000) / 10
  }
  const width = Number(a.width) || 240
  patch({ ...next, height: Math.round(width / target) })
}

function inchOf(which) {
  props.tick
  const px = Number(attrs()[which === 'h' ? 'height' : 'width']) || 0
  return px ? `${(px / 96).toFixed(2)}"` : ''
}

/** Height/Width boxes keep the aspect ratio locked (Word default). */
function setInch(which, value) {
  const inches = parseFloat(String(value).replace(/["in\s]/g, ''))
  if (!inches || inches <= 0) return
  const px = Math.max(12, Math.min(2000, Math.round(inches * 96)))
  const a = attrs()
  const width = Number(a.width) || 240
  const height = Number(a.height) || 180
  const ratio = height / Math.max(width, 1)
  if (which === 'h') patch({ height: px, width: Math.round(px / ratio) })
  else patch({ width: px, height: Math.round(px * ratio) })
}

function spin(which, dir) {
  const px = Number(attrs()[which === 'h' ? 'height' : 'width']) || 96
  setInch(which, px / 96 + dir * 0.1)
}
</script>

<template>
  <div class="picture">
    <!-- Adjust -->
    <RibbonGroup label="Adjust" :launcher="false">
      <RibbonButton icon="removeBg" label="Remove Background" large :disabled="busy" @click="removeBackground" />
      <RibbonMenu icon="corrections" label="Corrections" large caret>
        <p class="menu-label">Sharpen/Soften</p>
        <div class="tgrid">
          <button v-for="s in SHARPEN" :key="'s' + s" type="button" class="tile" :class="{ on: (Number(attrs().sharpness) || 0) === s }" :title="s < 0 ? `Soften: ${-s}%` : s > 0 ? `Sharpen: ${s}%` : 'Sharpen: 0%'" @click="patch({ sharpness: s })">
            <img :src="src" :style="thumb({ sharpness: s })" alt="" />
          </button>
        </div>
        <p class="menu-label">Brightness/Contrast</p>
        <div class="tgrid">
          <template v-for="c in LEVELS" :key="'c' + c">
            <button
              v-for="b in LEVELS"
              :key="b + '/' + c"
              type="button"
              class="tile"
              :class="{ on: (Number(attrs().brightness) || 0) === b && (Number(attrs().contrast) || 0) === c }"
              :title="`Brightness: ${b > 0 ? '+' : ''}${b}% Contrast: ${c > 0 ? '+' : ''}${c}%`"
              @click="patch({ brightness: b, contrast: c })"
            >
              <img :src="src" :style="thumb({ brightness: b, contrast: c })" alt="" />
            </button>
          </template>
        </div>
      </RibbonMenu>
      <RibbonMenu icon="colorA" label="Color" large caret>
        <p class="menu-label">Color Saturation</p>
        <div class="tgrid wide">
          <button v-for="s in SATURATION" :key="'sat' + s" type="button" class="tile" :class="{ on: (attrs().saturate ?? 100) === s }" :title="`Saturation: ${s}%`" @click="patch({ saturate: s })">
            <img :src="src" :style="thumb({ saturate: s, recolor: 'none' })" alt="" />
          </button>
        </div>
        <p class="menu-label">Recolor</p>
        <div class="tgrid">
          <button v-for="r in RECOLORS" :key="r.id" type="button" class="tile" :class="{ on: (attrs().recolor || 'none') === r.id }" :title="r.label" @click="patch({ recolor: r.id })">
            <img :src="src" :style="thumb({ recolor: r.id })" alt="" />
          </button>
        </div>
      </RibbonMenu>
      <RibbonMenu icon="effects" label="Artistic Effects" large caret>
        <div class="tgrid four">
          <button v-for="(_, id) in ARTISTIC_FILTERS" :key="id" type="button" class="tile big" :class="{ on: (attrs().artistic || 'none') === id }" :title="ARTISTIC_LABELS[id]" @click="patch({ artistic: id })">
            <img :src="src" :style="thumb({ artistic: id })" alt="" />
          </button>
        </div>
      </RibbonMenu>
      <RibbonMenu icon="transparency" label="Transparency" large caret>
        <div class="tgrid">
          <button v-for="t in TRANSPARENCY" :key="t" type="button" class="tile" :class="{ on: (Number(attrs().transparency) || 0) === t }" :title="`Transparency: ${t}%`" @click="patch({ transparency: t })">
            <img :src="src" :style="thumb({ transparency: t })" alt="" />
          </button>
        </div>
      </RibbonMenu>
      <div class="stack">
        <RibbonButton icon="compress" label="" title="Compress Pictures" :disabled="busy" @click="dialog = 'compress'" />
        <RibbonMenu icon="changePicture" title="Change Picture" caret>
          <RibbonMenuItem @click="changeInput?.click()"><FluentIcon name="computer" :size="16" /> From a File...</RibbonMenuItem>
          <RibbonMenuItem @click="changeFromClipboard"><FluentIcon name="paste" :size="16" /> From Clipboard</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="reset" title="Reset Picture" caret>
          <RibbonMenuItem @click="resetPicture(false)"><FluentIcon name="reset" :size="16" /> Reset Picture</RibbonMenuItem>
          <RibbonMenuItem @click="resetPicture(true)"><FluentIcon name="reset" :size="16" /> Reset Picture &amp; Size</RibbonMenuItem>
        </RibbonMenu>
      </div>
      <input ref="changeInput" class="hidden" type="file" accept="image/*" @change="onChangePicture" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Picture Styles -->
    <RibbonGroup label="Picture Styles">
      <div class="style-gallery">
        <div ref="galleryEl" class="styles">
          <button v-for="st in PICTURE_STYLES" :key="st.id" type="button" class="style-tile" :title="st.label" @click="applyStyle(st)">
            <img :src="src" :style="thumb({ ...STYLE_KEYS_RESET, ...st.attrs })" alt="" />
          </button>
        </div>
        <div class="gallery-arrows">
          <button type="button" title="Row up" @click="scrollGallery(-1)"><FluentIcon name="chevronUp" :size="10" /></button>
          <button type="button" title="Row down" @click="scrollGallery(1)"><FluentIcon name="chevron" :size="10" /></button>
          <RibbonMenu title="More" class="more">
            <div class="styles-all">
              <button v-for="st in PICTURE_STYLES" :key="'all' + st.id" type="button" class="style-tile" :title="st.label" @click="applyStyle(st)">
                <img :src="src" :style="thumb({ ...STYLE_KEYS_RESET, ...st.attrs })" alt="" />
              </button>
            </div>
          </RibbonMenu>
        </div>
      </div>
      <div class="stack">
        <RibbonMenu icon="pictureBorder" label="Picture Border" caret>
          <p class="menu-label">Theme Colors</p>
          <div class="colors">
            <template v-for="(row, ri) in THEME_COLORS" :key="ri">
              <button v-for="c in row" :key="c + ri" type="button" class="swatch" :style="{ background: c }" :title="c" @click="setBorderColor(c)" />
            </template>
          </div>
          <p class="menu-label">Standard Colors</p>
          <div class="colors">
            <button v-for="c in STANDARD_COLORS" :key="c" type="button" class="swatch" :style="{ background: c }" :title="c" @click="setBorderColor(c)" />
          </div>
          <hr />
          <RibbonMenuItem @click="setBorderColor(null)"><FluentIcon name="close" :size="16" /> No Outline</RibbonMenuItem>
          <label class="item-row" @click.stop>
            <FluentIcon name="pageColor" :size="16" /> More Outline Colors...
            <input v-model="customBorder" type="color" @change="setBorderColor(customBorder)" />
          </label>
          <button type="button" class="item-row" @click.stop="borderSub = borderSub === 'weight' ? null : 'weight'"><FluentIcon name="lineWeight" :size="16" /> Weight <span class="arrow">›</span></button>
          <div v-if="borderSub === 'weight'" class="sub">
            <button v-for="w in WEIGHTS" :key="w" type="button" class="line-opt" @click="setBorderWeight(w)">
              <span class="line" :style="{ borderTopWidth: `${Math.max(1, (w * 96) / 72)}px` }" />{{ w }} pt
            </button>
          </div>
          <button type="button" class="item-row" @click.stop="borderSub = borderSub === 'dash' ? null : 'dash'"><FluentIcon name="lineDash" :size="16" /> Dashes <span class="arrow">›</span></button>
          <div v-if="borderSub === 'dash'" class="sub">
            <button v-for="d in DASHES" :key="d.id" type="button" class="line-opt" @click="setBorderDash(d.id)">
              <span class="line" :style="{ borderTopStyle: d.id, borderTopWidth: d.id === 'double' ? '4px' : '2px' }" />{{ d.label }}
            </button>
          </div>
        </RibbonMenu>
        <RibbonMenu icon="effects" label="Picture Effects" caret>
          <div class="effects" @click.stop>
            <nav>
              <button v-for="t in EFFECT_TABS" :key="t.id" type="button" :class="{ on: effectSub === t.id }" @mouseenter="effectSub = t.id" @click="effectSub = t.id">
                {{ t.label }} <span>›</span>
              </button>
            </nav>
            <div class="effect-grid">
              <button v-for="e in EFFECTS[effectSub]" :key="e.label" type="button" class="tile big" :title="e.label" @click="patch(e.attrs)">
                <img :src="src" :style="thumb(e.attrs)" alt="" />
              </button>
            </div>
          </div>
        </RibbonMenu>
        <RibbonMenu icon="smartart" label="Picture Layout" caret>
          <div class="layouts">
            <button v-for="l in LAYOUTS" :key="l.id" type="button" class="layout-tile" :title="l.label" @click="applyLayout(l)">
              <span class="lt-pic" /><span class="lt-cap" :class="l.align">{{ l.bold ? 'Title' : 'Text' }}</span>
              <small>{{ l.label }}</small>
            </button>
          </div>
        </RibbonMenu>
      </div>
    </RibbonGroup>
    <RibbonDivider />

    <!-- Accessibility -->
    <RibbonGroup label="Accessibility" :launcher="false">
      <RibbonButton icon="caption" label="Alt Text" large title="Alt Text" @click="openAltText" />
    </RibbonGroup>
    <RibbonDivider />

    <!-- Arrange -->
    <RibbonGroup label="Arrange" :launcher="false">
      <RibbonMenu icon="position" label="Position" large caret>
        <p class="menu-label">In Line with Text</p>
        <div class="pos-grid">
          <button type="button" class="pos inline" title="In Line with Text" @click="setWrap('inline')"><i /></button>
        </div>
        <p class="menu-label">With Text Wrapping</p>
        <div class="pos-grid">
          <button v-for="p in POSITIONS" :key="p.id" type="button" class="pos" :class="[p.h, p.v]" :title="p.label" @click="setPosition(p)"><i /></button>
        </div>
      </RibbonMenu>
      <RibbonMenu icon="wrap" label="Wrap Text" large caret>
        <RibbonMenuItem v-for="w in WRAPS" :key="w.id" @click="setWrap(w.id)">
          <span class="check">{{ (attrs().wrap || 'inline') === w.id ? '✓' : '' }}</span>{{ w.text }}
        </RibbonMenuItem>
        <hr />
        <RibbonMenuItem @click="patch({ fixPosition: false })"><span class="check">{{ attrs().fixPosition ? '' : '✓' }}</span>Move with Text</RibbonMenuItem>
        <RibbonMenuItem @click="patch({ fixPosition: true })"><span class="check">{{ attrs().fixPosition ? '✓' : '' }}</span>Fix Position on Page</RibbonMenuItem>
      </RibbonMenu>
      <div class="stack">
        <RibbonMenu icon="bringForward" label="Bring Forward" caret>
          <RibbonMenuItem @click="arrange('forward')"><FluentIcon name="bringForward" :size="16" /> Bring Forward</RibbonMenuItem>
          <RibbonMenuItem @click="arrange('front')"><FluentIcon name="bringForward" :size="16" /> Bring to Front</RibbonMenuItem>
          <RibbonMenuItem @click="arrange('inFront')"><FluentIcon name="bringForward" :size="16" /> Bring in Front of Text</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="sendBackward" label="Send Backward" caret>
          <RibbonMenuItem @click="arrange('backward')"><FluentIcon name="sendBackward" :size="16" /> Send Backward</RibbonMenuItem>
          <RibbonMenuItem @click="arrange('back')"><FluentIcon name="sendBackward" :size="16" /> Send to Back</RibbonMenuItem>
          <RibbonMenuItem @click="arrange('behind')"><FluentIcon name="sendBackward" :size="16" /> Send Behind Text</RibbonMenuItem>
        </RibbonMenu>
        <RibbonMenu icon="selectionPane" label="Selection Pane">
          <p class="menu-label">Selection</p>
          <RibbonMenuItem v-for="o in objects" :key="o.pos" @click="selectObject(o.pos)">{{ o.name }}</RibbonMenuItem>
          <p v-if="!objects.length" class="menu-empty">No objects</p>
        </RibbonMenu>
      </div>
      <div class="stack">
        <RibbonMenu icon="alignObjects" title="Align" caret>
          <RibbonMenuItem @click="align('left')"><FluentIcon name="alignLeft" :size="16" /> Align Left</RibbonMenuItem>
          <RibbonMenuItem @click="align('center')"><FluentIcon name="alignCenter" :size="16" /> Align Center</RibbonMenuItem>
          <RibbonMenuItem @click="align('right')"><FluentIcon name="alignRight" :size="16" /> Align Right</RibbonMenuItem>
          <hr />
          <RibbonMenuItem @click="align('top')"><FluentIcon name="alignTop" :size="16" /> Align Top</RibbonMenuItem>
          <RibbonMenuItem @click="align('middle')"><FluentIcon name="alignMiddle" :size="16" /> Align Middle</RibbonMenuItem>
          <RibbonMenuItem @click="align('bottom')"><FluentIcon name="alignBottom" :size="16" /> Align Bottom</RibbonMenuItem>
          <hr />
          <p class="menu-empty">Floating pictures align to the margins; inline pictures align their paragraph.</p>
        </RibbonMenu>
        <RibbonButton icon="group" title="Group (select two or more objects)" disabled caret />
        <RibbonMenu icon="rotate" title="Rotate" caret>
          <RibbonMenuItem @click="rotateBy(90)"><FluentIcon name="rotateRight" :size="16" /> Rotate Right 90°</RibbonMenuItem>
          <RibbonMenuItem @click="rotateBy(-90)"><FluentIcon name="rotateLeft" :size="16" /> Rotate Left 90°</RibbonMenuItem>
          <RibbonMenuItem @click="patch({ flipV: !attrs().flipV })"><FluentIcon name="flipV" :size="16" /> Flip Vertical</RibbonMenuItem>
          <RibbonMenuItem @click="patch({ flipH: !attrs().flipH })"><FluentIcon name="flipH" :size="16" /> Flip Horizontal</RibbonMenuItem>
          <hr />
          <RibbonMenuItem @click="openRotation">More Rotation Options...</RibbonMenuItem>
        </RibbonMenu>
      </div>
    </RibbonGroup>
    <RibbonDivider />

    <!-- Size -->
    <RibbonGroup label="Size">
      <RibbonMenu icon="crop" label="Crop" large caret :active="Boolean(attrs().cropping)">
        <RibbonMenuItem @click="crop"><FluentIcon name="crop" :size="16" /> Crop</RibbonMenuItem>
        <RibbonMenuItem @click="patch({ radius: 'oval' })"><FluentIcon name="shapes" :size="16" /> Crop to Shape: Oval</RibbonMenuItem>
        <RibbonMenuItem @click="patch({ radius: 16 })"><FluentIcon name="shapes" :size="16" /> Crop to Shape: Rounded Rectangle</RibbonMenuItem>
        <p class="menu-label">Aspect Ratio</p>
        <RibbonMenuItem v-for="r in [[1, 1], [2, 3], [3, 2], [3, 4], [4, 3], [16, 9], [9, 16]]" :key="r.join(':')" @click="cropToRatio(r[0], r[1])">{{ r[0] }}:{{ r[1] }}</RibbonMenuItem>
        <hr />
        <RibbonMenuItem @click="patch({ cropT: 0, cropR: 0, cropB: 0, cropL: 0, radius: null })">Fit (remove crop)</RibbonMenuItem>
      </RibbonMenu>
      <div class="size-stack">
        <label class="size" title="Shape Height">
          <FluentIcon name="height" :size="16" />
          <input :value="inchOf('h')" @change="setInch('h', $event.target.value)" @keydown.enter="$event.target.blur()" />
          <span class="spin">
            <button type="button" @mousedown.prevent @click="spin('h', 1)">▴</button>
            <button type="button" @mousedown.prevent @click="spin('h', -1)">▾</button>
          </span>
        </label>
        <label class="size" title="Shape Width">
          <FluentIcon name="width" :size="16" />
          <input :value="inchOf('w')" @change="setInch('w', $event.target.value)" @keydown.enter="$event.target.blur()" />
          <span class="spin">
            <button type="button" @mousedown.prevent @click="spin('w', 1)">▴</button>
            <button type="button" @mousedown.prevent @click="spin('w', -1)">▾</button>
          </span>
        </label>
      </div>
    </RibbonGroup>

    <!-- Dialogs -->
    <WordDialog v-if="dialog === 'compress'" title="Compress Pictures" :width="360" @ok="compressPicture" @cancel="dialog = null">
      <fieldset>
        <legend>Compression options:</legend>
        <label class="opt"><input type="checkbox" checked disabled /> Apply only to this picture</label>
        <label class="opt"><input type="checkbox" checked disabled /> Delete cropped areas of pictures</label>
      </fieldset>
      <fieldset>
        <legend>Resolution:</legend>
        <label class="opt"><input v-model="compressRes" type="radio" :value="330" /> HD (330 ppi): good quality for high-definition displays</label>
        <label class="opt"><input v-model="compressRes" type="radio" :value="220" /> Print (220 ppi): excellent quality on most printers</label>
        <label class="opt"><input v-model="compressRes" type="radio" :value="150" /> Web (150 ppi): good for web pages and projectors</label>
        <label class="opt"><input v-model="compressRes" type="radio" :value="96" /> E-mail (96 ppi): minimize document size for sharing</label>
      </fieldset>
    </WordDialog>

    <WordDialog v-if="dialog === 'alt'" title="Alt Text" :width="380" @ok="saveAltText" @cancel="dialog = null">
      <p class="hint">How would you describe this object and its context to someone who is blind or low vision?</p>
      <textarea v-model="altText" rows="4" class="full" :disabled="decorative" placeholder="(1-2 sentences recommended)" autofocus />
      <label class="opt"><input v-model="decorative" type="checkbox" /> Mark as decorative</label>
    </WordDialog>

    <WordDialog v-if="dialog === 'rotate'" title="Layout" :width="300" @ok="patch({ rotate: Number(rotation) || 0 }); dialog = null" @cancel="dialog = null">
      <fieldset>
        <legend>Rotate</legend>
        <label class="opt">Rotation: <input v-model.number="rotation" type="number" min="-360" max="360" style="width: 70px" />°</label>
      </fieldset>
    </WordDialog>
  </div>
</template>

<style scoped>
.picture {
  display: flex;
  align-items: stretch;
  height: 100%;
  min-width: max-content;
}

.stack,
.size-stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.stack :deep(.ribbon-btn) {
  justify-content: flex-start;
  height: 24px;
  padding: 0 4px;
}

.size-stack {
  justify-content: center;
  gap: 6px;
  padding-top: 8px;
}

/* Picture Styles in-ribbon gallery with Word's up/down/more arrows */
.style-gallery {
  display: flex;
  height: 70px;
  margin-top: 2px;
  border: 1px solid #e1dfdd;
}

.styles {
  display: grid;
  grid-template-columns: repeat(5, 50px);
  grid-auto-rows: 66px;
  gap: 2px;
  padding: 2px;
  overflow: hidden;
}

.style-tile {
  display: grid;
  place-items: center;
  padding: 7px 5px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.style-tile:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.style-tile img {
  display: block;
}

.gallery-arrows {
  display: flex;
  flex-direction: column;
  width: 16px;
  border-left: 1px solid #e1dfdd;
}

.gallery-arrows > button,
.gallery-arrows :deep(.ribbon-btn) {
  flex: 1;
  min-width: 0;
  width: 16px;
  height: auto;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.gallery-arrows > button:hover {
  background: #e1dfdd;
}

.more {
  flex: 1;
}

.size {
  display: flex;
  align-items: center;
  gap: 4px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.size input {
  width: 58px;
  height: 22px;
  border: 1px solid #8a8886;
  padding: 0 4px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
}

.spin {
  display: flex;
  flex-direction: column;
  margin-left: -4px;
}

.spin button {
  width: 14px;
  height: 11px;
  padding: 0;
  border: 1px solid #8a8886;
  background: #fff;
  font-size: 8px;
  line-height: 8px;
  cursor: pointer;
}

.spin button + button {
  border-top: 0;
}

.hidden {
  display: none;
}

.opt {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 0;
}

.hint {
  margin: 0 0 6px;
}

.full {
  width: 100%;
}
</style>

<style>
/* Flyout content is teleported to <body> */
.ribbon-menu-flyout .tgrid {
  display: grid;
  grid-template-columns: repeat(5, 62px);
  gap: 4px;
  padding: 2px 10px 6px;
}

.ribbon-menu-flyout .tgrid.wide {
  grid-template-columns: repeat(8, 52px);
}

.ribbon-menu-flyout .tgrid.four {
  grid-template-columns: repeat(4, 80px);
  padding-top: 8px;
}

.ribbon-menu-flyout .tile {
  height: 48px;
  padding: 3px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.ribbon-menu-flyout .tile.big {
  height: 64px;
}

.ribbon-menu-flyout .tile img {
  display: block;
}

.ribbon-menu-flyout .tile:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .tile.on {
  border-color: #f29436;
  outline: 1px solid #f29436;
}

.ribbon-menu-flyout .styles-all {
  display: grid;
  grid-template-columns: repeat(6, 64px);
  grid-auto-rows: 70px;
  gap: 4px;
  padding: 8px;
}

.ribbon-menu-flyout .styles-all .style-tile {
  display: grid;
  place-items: center;
  padding: 8px 6px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.ribbon-menu-flyout .styles-all .style-tile:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .colors {
  display: grid;
  grid-template-columns: repeat(10, 16px);
  gap: 2px 4px;
  padding: 2px 12px 6px;
}

.ribbon-menu-flyout .swatch {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 1px solid #c8c6c4;
  cursor: pointer;
}

.ribbon-menu-flyout .swatch:hover {
  outline: 1px solid #f29436;
}

.ribbon-menu-flyout .item-row {
  display: flex;
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  font: 13px 'Segoe UI', 'Source Sans 3', sans-serif;
  cursor: pointer;
}

.ribbon-menu-flyout .item-row:hover {
  background: #c7e0f4;
}

.ribbon-menu-flyout .item-row .arrow {
  margin-left: auto;
}

.ribbon-menu-flyout .item-row input[type='color'] {
  width: 22px;
  height: 18px;
  margin-left: auto;
  padding: 0;
  border: 0;
}

.ribbon-menu-flyout .sub {
  padding: 2px 0 4px 36px;
  background: #faf9f8;
}

.ribbon-menu-flyout .line-opt {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 4px 10px;
  border: 0;
  background: transparent;
  font: 12px 'Segoe UI', sans-serif;
  cursor: pointer;
}

.ribbon-menu-flyout .line-opt:hover {
  background: #c7e0f4;
}

.ribbon-menu-flyout .line {
  width: 70px;
  border-top: 1px solid #242424;
}

.ribbon-menu-flyout .effects {
  display: flex;
  margin: -6px 0;
}

.ribbon-menu-flyout .effects nav {
  display: flex;
  flex-direction: column;
  width: 150px;
  padding: 6px 0;
  border-right: 1px solid #e1dfdd;
}

.ribbon-menu-flyout .effects nav button {
  display: flex;
  justify-content: space-between;
  padding: 7px 14px;
  border: 0;
  background: transparent;
  font: 13px 'Segoe UI', sans-serif;
  text-align: left;
  cursor: pointer;
}

.ribbon-menu-flyout .effects nav button.on,
.ribbon-menu-flyout .effects nav button:hover {
  background: #c7e0f4;
}

.ribbon-menu-flyout .effect-grid {
  display: grid;
  grid-template-columns: repeat(3, 80px);
  gap: 6px;
  align-content: start;
  padding: 10px;
}

.ribbon-menu-flyout .layouts {
  display: grid;
  grid-template-columns: repeat(3, 96px);
  gap: 6px;
  padding: 8px;
}

.ribbon-menu-flyout .layout-tile {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
  padding: 6px;
  border: 1px solid transparent;
  background: #fff;
  cursor: pointer;
}

.ribbon-menu-flyout .layout-tile:hover {
  border-color: #92c1e9;
  background: #eff6fc;
}

.ribbon-menu-flyout .lt-pic {
  height: 44px;
  background: #4472c4;
  border-radius: 4px;
}

.ribbon-menu-flyout .lt-cap {
  font: 10px 'Segoe UI', sans-serif;
  color: #242424;
}

.ribbon-menu-flyout .lt-cap.center {
  text-align: center;
}

.ribbon-menu-flyout .layout-tile small {
  margin-top: 4px;
  font: 10px 'Segoe UI', sans-serif;
  color: #616161;
  text-align: center;
}

.ribbon-menu-flyout .pos-grid {
  display: grid;
  grid-template-columns: repeat(3, 40px);
  gap: 6px;
  padding: 2px 12px 8px;
}

.ribbon-menu-flyout .pos {
  position: relative;
  height: 46px;
  padding: 0;
  border: 1px solid #a19f9d;
  background: repeating-linear-gradient(to bottom, #fff 0 4px, #c8c6c4 4px 5px);
  cursor: pointer;
}

.ribbon-menu-flyout .pos:hover {
  outline: 2px solid #f29436;
}

.ribbon-menu-flyout .pos i {
  position: absolute;
  width: 14px;
  height: 12px;
  background: #4472c4;
  box-shadow: 0 0 0 2px #fff;
}

.ribbon-menu-flyout .pos.left i { left: 3px; }
.ribbon-menu-flyout .pos.center i { left: 12px; }
.ribbon-menu-flyout .pos.right i { right: 3px; }
.ribbon-menu-flyout .pos.top i { top: 3px; }
.ribbon-menu-flyout .pos.middle i { top: 16px; }
.ribbon-menu-flyout .pos.bottom i { bottom: 3px; }
.ribbon-menu-flyout .pos.inline i { left: 12px; top: 16px; box-shadow: none; }

.ribbon-menu-flyout .check {
  display: inline-block;
  width: 16px;
  color: #185abd;
}
</style>
