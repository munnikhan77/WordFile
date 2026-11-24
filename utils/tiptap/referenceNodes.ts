import { mergeAttributes, Node } from '@tiptap/core'

function toRoman(value: number) {
  const map: [number, string][] = [
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i']
  ]
  let remaining = Math.max(1, value)
  let result = ''
  for (const [amount, glyph] of map) {
    while (remaining >= amount) {
      result += glyph
      remaining -= amount
    }
  }
  return result
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    footnoteRef: {
      insertFootnote: (attrs: Record<string, any>) => ReturnType
    }
    citationRef: {
      insertCitation: (attrs: Record<string, any>) => ReturnType
    }
    captionBlock: {
      insertCaption: (attrs: Record<string, any>) => ReturnType
    }
  }
}

export const FootnoteRef = Node.create({
  name: 'footnoteRef',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      id: { default: null },
      number: { default: 1 },
      kind: { default: 'footnote' },
      text: { default: '' }
    }
  },

  parseHTML() {
    return [{ tag: 'sup[data-footnote]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'sup',
      mergeAttributes(HTMLAttributes, {
        'data-footnote': '',
        class: `fn-ref fn-${HTMLAttributes.kind}`
      }),
      HTMLAttributes.kind === 'endnote' ? toRoman(Number(HTMLAttributes.number) || 1) : String(HTMLAttributes.number)
    ]
  },

  addCommands() {
    return {
      insertFootnote:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs })
    }
  }
})

export const CitationRef = Node.create({
  name: 'citationRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      sourceId: { default: null },
      label: { default: '(Citation)' }
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-citation]',
        getAttrs: (element) => {
          const el = element as HTMLElement
          return {
            sourceId: el.getAttribute('data-source-id'),
            label: el.getAttribute('data-label') || el.textContent || '(Citation)'
          }
        }
      }
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const label = String(HTMLAttributes.label || '(Citation)')
    return [
      'span',
      mergeAttributes({
        'data-citation': '',
        'data-source-id': HTMLAttributes.sourceId || '',
        'data-label': label,
        class: 'citation-ref'
      }),
      label
    ]
  },

  addCommands() {
    return {
      insertCitation:
        (attrs) =>
        ({ editor, chain }) => {
          const { from } = editor.state.selection
          const before = from > 0 ? editor.state.doc.textBetween(Math.max(0, from - 1), from) : ' '
          const needsSpace = Boolean(before && !/\s/.test(before))
          return chain()
            .focus()
            .insertContent([
              ...(needsSpace ? [{ type: 'text', text: ' ' }] : []),
              { type: this.name, attrs },
              { type: 'text', text: ' ' }
            ])
            .run()
        }
    }
  }
})

export const CaptionBlock = Node.create({
  name: 'captionBlock',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      kind: { default: 'Figure' },
      number: { default: 1 },
      text: { default: '' }
    }
  },

  parseHTML() {
    return [{ tag: 'p[data-caption]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'p',
      mergeAttributes(HTMLAttributes, {
        'data-caption': '',
        class: 'word-caption'
      }),
      `${HTMLAttributes.kind} ${HTMLAttributes.number}: ${HTMLAttributes.text}`
    ]
  },

  addCommands() {
    return {
      insertCaption:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs })
    }
  }
})

export const RefBlock = Node.create({
  name: 'refBlock',
  group: 'block',
  content: 'paragraph+',

  addAttributes() {
    return {
      kind: {
        default: 'toc',
        parseHTML: (element) => element.getAttribute('data-ref') || 'toc',
        renderHTML: (attributes) => ({ 'data-ref': attributes.kind })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-ref]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: `word-${HTMLAttributes.kind}`
      }),
      0
    ]
  }
})
