import { Mark, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textEffect: {
      setTextEffect: (preset: string) => ReturnType
      unsetTextEffect: () => ReturnType
    }
  }
}

const PRESETS: Record<string, string> = {
  fill: 'color:#2b579a;font-weight:700;letter-spacing:0.5px;',
  outline: 'color:transparent;-webkit-text-stroke:1px #2b579a;font-weight:700;',
  shadow: 'color:#2b579a;text-shadow:2px 2px 0 #c8c6c4;font-weight:700;',
  gradient:
    'background:linear-gradient(90deg,#2b579a,#5b9bd5);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:700;',
  glow: 'color:#2b579a;text-shadow:0 0 6px #5b9bd5;font-weight:700;'
}

/** WordArt-like text effects presets (GFG WordArt). */
export const TextEffect = Mark.create({
  name: 'textEffect',

  addAttributes() {
    return {
      preset: {
        default: 'fill',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-text-effect') || 'fill',
        renderHTML: (attrs) => ({ 'data-text-effect': attrs.preset })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-text-effect]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const preset = HTMLAttributes['data-text-effect'] || 'fill'
    const style = PRESETS[preset] || PRESETS.fill
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        class: 'word-text-effect',
        style
      }),
      0
    ]
  },

  addCommands() {
    return {
      setTextEffect:
        (preset) =>
        ({ commands }) =>
          commands.setMark(this.name, { preset }),
      unsetTextEffect:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name)
    }
  }
})
