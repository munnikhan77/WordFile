import { useEditor, type Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import FontFamily from '@tiptap/extension-font-family'
import { fontStack, canonicalFont } from '~/utils/fonts'
import TextStyle from '@tiptap/extension-text-style'
import Link from '@tiptap/extension-link'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { Table } from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import Paragraph from '@tiptap/extension-paragraph'
import { Bookmark, listBookmarks, DateField, OnlineVideo, CaptionBlock, CitationRef, Checkbox, DoubleUnderline, DropDownField, Equation, FontSize, FootnoteRef, FormField, Indent, InsertionMark, DeletionMark, LineHeight, PageBreak, PageGaps, AutoPageGap, RefBlock, Shape, SignatureLine, TabStop, TextBox, TextEffect, TrackChanges } from '~/utils/tiptap'
import { WordImage } from '~/utils/tiptap/wordImage'
import { pasteLocalImage, hasLocalImage, handleImageClipboardEvent } from '~/composables/useEditorClipboard'

export function insertImageFile(editor: Editor, file: File) {
  const reader = new FileReader()
  reader.onload = () => {
    const src = String(reader.result)
    const probe = new window.Image()
    probe.onload = () => {
      const maxW = 480
      const scale = Math.min(1, maxW / Math.max(probe.naturalWidth, 1))
      editor
        .chain()
        .focus()
        .setImage({
          src,
          width: Math.round(probe.naturalWidth * scale),
          height: Math.round(probe.naturalHeight * scale)
        })
        .run()
    }
    probe.src = src
  }
  reader.readAsDataURL(file)
}

function handleImageEvent(editor: Editor, files: FileList | undefined | null) {
  if (!files?.length) return false
  const file = Array.from(files).find((item) => item.type.startsWith('image/'))
  if (!file) return false
  insertImageFile(editor, file)
  return true
}

export function useWordEditor(options: {
  content?: string
  onUpdate?: () => void
  onTransaction?: () => void
} = {}) {
  const editor = useEditor({
    content: options.content || '<p></p>',
    autofocus: false,
    onUpdate: options.onUpdate,
    onTransaction: options.onTransaction,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        paragraph: false
      }),
      Paragraph.extend({
        addAttributes() {
          return {
            class: {
              default: null,
              parseHTML: (element) => element.getAttribute('class'),
              renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {})
            },
            borderTop: { default: null, parseHTML: (el) => el.style.borderTop || null, renderHTML: () => ({}) },
            borderRight: { default: null, parseHTML: (el) => el.style.borderRight || null, renderHTML: () => ({}) },
            borderBottom: { default: null, parseHTML: (el) => el.style.borderBottom || null, renderHTML: () => ({}) },
            borderLeft: { default: null, parseHTML: (el) => el.style.borderLeft || null, renderHTML: () => ({}) },
            shading: { default: null, parseHTML: (el) => el.style.backgroundColor || null, renderHTML: () => ({}) }
          }
        },
        renderHTML({ node, HTMLAttributes }) {
          const styleParts = []
          if (node.attrs.borderTop) styleParts.push(`border-top:${node.attrs.borderTop}`)
          if (node.attrs.borderRight) styleParts.push(`border-right:${node.attrs.borderRight}`)
          if (node.attrs.borderBottom) styleParts.push(`border-bottom:${node.attrs.borderBottom}`)
          if (node.attrs.borderLeft) styleParts.push(`border-left:${node.attrs.borderLeft}`)
          if (node.attrs.shading) styleParts.push(`background-color:${node.attrs.shading}`)
          const merged = { ...HTMLAttributes }
          if (styleParts.length) {
            merged.style = [HTMLAttributes.style, styleParts.join(';')].filter(Boolean).join(';')
          }
          return ['p', merged, 0]
        }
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
      TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['left', 'center', 'right', 'justify'], defaultAlignment: 'left' }),
      Subscript,
      Superscript,
      LineHeight,
      Indent,
      TabStop,
      PageBreak,
      AutoPageGap,
      PageGaps,
      DoubleUnderline,
      Checkbox,
      TextBox,
      FormField,
      DropDownField,
      Shape,
      Equation,
      SignatureLine,
      OnlineVideo,
      Bookmark,
      DateField,
      TextEffect,
      InsertionMark,
      DeletionMark,
      TrackChanges,
      FootnoteRef,
      CitationRef,
      CaptionBlock,
      RefBlock,
      Link.configure({ openOnClick: false, autolink: true }),
      WordImage.configure({ allowBase64: true, inline: false }),
      Table.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            class: {
              default: null,
              parseHTML: (el) => el.getAttribute('class'),
              renderHTML: (attrs) => (attrs.class ? { class: attrs.class } : {})
            }
          }
        }
      }).configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: '' }),
      CharacterCount
    ],
    editorProps: {
      attributes: {
        class: 'word-prose',
        spellcheck: 'true',
        dir: 'ltr'
      },
      handleDrop: (view, event) => {
        const files = event.dataTransfer?.files
        if (!files?.length) return false
        const current = editor.value
        if (!current) return false
        event.preventDefault()
        return handleImageEvent(current, files)
      },
      handlePaste: (_view, event) => {
        const current = editor.value
        if (!current) return false
        if (hasLocalImage()) {
          event.preventDefault()
          return pasteLocalImage(current)
        }
        if (handleImageEvent(current, event.clipboardData?.files)) return true
        const html = event.clipboardData?.getData('text/html') || ''
        const text = event.clipboardData?.getData('text/plain') || ''
        if (html.trim() || text.trim()) return false
        return pasteLocalImage(current)
      },
      handleDOMEvents: {
        copy: (_view, event) => {
          const current = editor.value
          if (!current) return false
          return handleImageClipboardEvent(current, event, false)
        },
        cut: (_view, event) => {
          const current = editor.value
          if (!current) return false
          return handleImageClipboardEvent(current, event, true)
        }
      },
      handleClick: (_view, _pos, event) => {
        const current = editor.value
        if (!current) return false
        const target = event.target as HTMLElement | null
        const href = target?.closest?.('a')?.getAttribute('href') || ''
        if (href.startsWith('#jump-')) {
          event.preventDefault()
          const jump = Number(href.slice(6))
          if (!Number.isNaN(jump)) current.chain().focus().setTextSelection(jump).scrollIntoView().run()
          return true
        }
        if (href.startsWith('#') && href.length > 1) {
          // Link to a bookmark (Insert › Link › Place in This Document)
          const mark = listBookmarks(current.state.doc).find((b) => b.name === decodeURIComponent(href.slice(1)))
          if (mark) {
            event.preventDefault()
            current.chain().focus().setTextSelection(mark.pos).scrollIntoView().run()
            return true
          }
        }
        if (href && (event.ctrlKey || event.metaKey) && /^(https?:|mailto:)/i.test(href)) {
          // Word: Ctrl+Click to follow link
          event.preventDefault()
          window.open(href, '_blank', 'noopener')
          return true
        }
        if (target?.closest?.('[data-footnote]')) {
          window.dispatchEvent(new CustomEvent('word-show-notes'))
        }
        return false
      }
    }
  })

  return editor
}

export function collectHeadings(editor: Editor | undefined | null) {
  if (!editor) return []
  const items: { level: number; text: string; pos: number }[] = []
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      items.push({
        level: node.attrs.level,
        text: node.textContent || 'Heading',
        pos
      })
    }
  })
  return items
}
