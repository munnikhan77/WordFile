import Image from '@tiptap/extension-image'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import WordImageView from '~/components/word/document/WordImageView.vue'

function dataAttr(htmlName: string, fallback: string | number | boolean | null = null) {
  return {
    default: fallback,
    parseHTML: (element: HTMLElement) => {
      const value = element.getAttribute(`data-${htmlName}`)
      if (value == null) return fallback
      if (typeof fallback === 'boolean') return value === 'true'
      if (typeof fallback === 'number') {
        const number = Number(value)
        return Number.isNaN(number) ? fallback : number
      }
      if (fallback === null) {
        if (value === 'true') return true
        if (value === 'false') return false
        const number = Number(value)
        if (value !== '' && !Number.isNaN(number) && /^-?\d+(\.\d+)?$/.test(value)) return number
        return value
      }
      return value
    },
    renderHTML: (attributes: Record<string, any>) => {
      const camel = htmlName.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())
      const value = attributes[camel]
      if (value == null || value === fallback || value === '') return {}
      return { [`data-${htmlName}`]: String(value) }
    }
  }
}

export const WordImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute('width') || element.style.width
          return value ? parseInt(String(value), 10) : null
        },
        renderHTML: (attributes) => (attributes.width ? { width: attributes.width } : {})
      },
      height: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute('height') || element.style.height
          return value ? parseInt(String(value), 10) : null
        },
        renderHTML: (attributes) => (attributes.height ? { height: attributes.height } : {})
      },
      borderColor: dataAttr('border-color', null),
      borderWidth: dataAttr('border-width', 0),
      shadow: dataAttr('shadow', false),
      borderStyle: dataAttr('border-style', 'solid'),
      radius: dataAttr('radius', null),
      glowColor: dataAttr('glow-color', null),
      glowSize: dataAttr('glow-size', 0),
      softEdge: dataAttr('soft-edge', 0),
      reflection: dataAttr('reflection', false),
      transparency: dataAttr('transparency', 0),
      recolor: dataAttr('recolor', 'none'),
      tilt: dataAttr('tilt', null),
      rotate: dataAttr('rotate', 0),
      flipH: dataAttr('flip-h', false),
      flipV: dataAttr('flip-v', false),
      wrap: dataAttr('wrap', 'inline'),
      offsetX: dataAttr('offset-x', 0),
      offsetY: dataAttr('offset-y', 0),
      zIndex: dataAttr('z-index', 1),
      cropT: dataAttr('crop-t', 0),
      cropR: dataAttr('crop-r', 0),
      cropB: dataAttr('crop-b', 0),
      cropL: dataAttr('crop-l', 0),
      brightness: dataAttr('brightness', 0),
      contrast: dataAttr('contrast', 0),
      saturate: dataAttr('saturate', 100),
      sharpness: dataAttr('sharpness', 0),
      artistic: dataAttr('artistic', 'none'),
      bgRemoved: dataAttr('bg-removed', false),
      originalSrc: dataAttr('original-src', null),
      alt: {
        default: '',
        parseHTML: (element) => element.getAttribute('alt') || '',
        renderHTML: (attributes) => (attributes.alt ? { alt: attributes.alt } : {})
      },
      title: {
        default: '',
        parseHTML: (element) => element.getAttribute('title') || '',
        renderHTML: (attributes) => (attributes.title ? { title: attributes.title } : {})
      },
      originalWidth: dataAttr('original-width', null),
      originalHeight: dataAttr('original-height', null),
      cropping: {
        default: false,
        parseHTML: () => false,
        renderHTML: () => ({})
      },
      fixPosition: dataAttr('fix-position', false)
    }
  },

  addNodeView() {
    return VueNodeViewRenderer(WordImageView)
  }
})
