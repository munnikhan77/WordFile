import { Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import FontFamily from '@tiptap/extension-font-family'
import TextStyle from '@tiptap/extension-text-style'
import Placeholder from '@tiptap/extension-placeholder'
import { FontSize, DocField } from '~/utils/tiptap'
import { fontStack, canonicalFont } from '~/utils/fonts'
import { emptyHfHtml } from '~/utils/headerFooter'

export function createHeaderFooterEditor(options: {
  content?: string
  editable?: boolean
  placeholder?: string
  onUpdate?: (html: string) => void
  onFocus?: () => void
  onTransaction?: () => void
}) {
  return new Editor({
    content: options.content || emptyHfHtml(),
    editable: options.editable !== false,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false
      }),
      Underline,
      TextStyle,
      Color,
      FontFamily.extend({
        addGlobalAttributes() {
          return [
            {
              types: ['textStyle'],
              attributes: {
                fontFamily: {
                  default: null,
                  parseHTML: (element) => canonicalFont(element.style.fontFamily),
                  renderHTML: (attributes) => {
                    if (!attributes.fontFamily) return {}
                    return { style: `font-family: ${fontStack(attributes.fontFamily)}` }
                  }
                }
              }
            }
          ]
        }
      }),
      FontSize,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({
        types: ['paragraph'],
        alignments: ['left', 'center', 'right', 'justify'],
        defaultAlignment: null
      }),
      DocField,
      Placeholder.configure({
        placeholder: options.placeholder || ''
      })
    ],
    editorProps: {
      attributes: {
        class: 'hf-prose',
        spellcheck: 'true',
        dir: 'ltr'
      }
    },
    onUpdate: ({ editor }) => {
      options.onUpdate?.(editor.getHTML())
    },
    onTransaction: ({ transaction }) => {
      if (transaction.selectionSet || transaction.docChanged) options.onTransaction?.()
    },
    onFocus: () => {
      options.onFocus?.()
    }
  })
}
