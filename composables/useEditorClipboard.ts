import type { Editor } from '@tiptap/vue-3'
import { DOMSerializer } from '@tiptap/pm/model'
import { NodeSelection } from '@tiptap/pm/state'

export type ClipboardSnapshot = {
  from?: number
  to?: number
  image?: Record<string, unknown> | null
}

type LocalClipboard = {
  html: string
  text: string
  image?: Record<string, unknown> | null
}

let localClipboard: LocalClipboard | null = null
let preferLocal = false

export function getLocalClipboard() {
  return localClipboard
}

export function hasLocalImage() {
  return Boolean(preferLocal && localClipboard?.image?.src)
}

function cleanImageAttrs(attrs: Record<string, unknown>) {
  return { ...attrs, cropping: false }
}

export function selectedImageAttrs(editor: Editor | null | undefined): Record<string, unknown> | null {
  if (!editor) return null
  const selection = editor.state.selection
  if (selection instanceof NodeSelection && selection.node.type.name === 'image') {
    return cleanImageAttrs(selection.node.attrs)
  }
  const node = editor.state.doc.nodeAt(selection.from)
  if (node?.type.name === 'image') return cleanImageAttrs(node.attrs)
  if (editor.isActive('image')) {
    const attrs = editor.getAttributes('image')
    if (attrs?.src) return cleanImageAttrs(attrs)
  }
  return null
}

function imageHtml(attrs: Record<string, unknown>) {
  const src = String(attrs.src || '')
  if (!src) return ''
  const width = attrs.width ? ` width="${attrs.width}"` : ''
  const height = attrs.height ? ` height="${attrs.height}"` : ''
  const alt = attrs.alt ? ` alt="${String(attrs.alt).replace(/"/g, '&quot;')}"` : ''
  return `<img src="${src}"${width}${height}${alt}>`
}

function selectionHtml(editor: Editor, from: number, to: number) {
  if (from === to) return ''
  const slice = editor.state.doc.slice(from, to)
  const serializer = DOMSerializer.fromSchema(editor.schema)
  const wrap = document.createElement('div')
  wrap.appendChild(serializer.serializeFragment(slice.content))
  return wrap.innerHTML
}

function storeLocal(payload: LocalClipboard) {
  localClipboard = payload
  preferLocal = true
}

function storeImage(attrs: Record<string, unknown>) {
  const image = cleanImageAttrs(attrs)
  storeLocal({ html: imageHtml(image), text: '', image })
}

function fillCopyEvent(event: ClipboardEvent | undefined, html: string, text = '') {
  if (!event?.clipboardData) return
  event.preventDefault()
  event.clipboardData.clearData()
  event.clipboardData.setData('text/html', html)
  event.clipboardData.setData('text/plain', text)
}

async function writeClipboard(parts: Record<string, Blob>) {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return false
  const item: Record<string, Blob | Promise<Blob>> = {}
  for (const [type, blob] of Object.entries(parts)) item[type] = Promise.resolve(blob)
  await navigator.clipboard.write([new ClipboardItem(item)])
  return true
}

async function writeImageOnly(attrs: Record<string, unknown>) {
  const html = imageHtml(attrs)
  try {
    await writeClipboard({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([''], { type: 'text/plain' })
    })
    return true
  } catch {
    try {
      await navigator.clipboard.writeText('')
    } catch {
      /* keep local clipboard */
    }
    return false
  }
}

function insertImageFromSrc(editor: Editor, src: string, extra: Record<string, unknown> = {}) {
  const probe = new window.Image()
  probe.onload = () => {
    const maxW = 480
    const scale = Math.min(1, maxW / Math.max(probe.naturalWidth, 1))
    editor.chain().focus().insertContent({
      type: 'image',
      attrs: {
        src,
        width: extra.width ?? Math.round(probe.naturalWidth * scale),
        height: extra.height ?? Math.round(probe.naturalHeight * scale),
        ...extra
      }
    }).run()
  }
  probe.src = src
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function pasteLocalImage(editor: Editor) {
  if (!localClipboard?.image?.src) return false
  const attrs = cleanImageAttrs(localClipboard.image)
  const selection = editor.state.selection as { from: number; node?: { nodeSize: number } }
  if (editor.isActive('image') && selection.node) {
    const pos = selection.from + selection.node.nodeSize
    editor.chain().focus().insertContentAt(pos, { type: 'image', attrs }).run()
    return true
  }
  editor.chain().focus().insertContent({ type: 'image', attrs }).run()
  return true
}

export async function copyImageOnly(
  editor: Editor | null | undefined,
  attrs?: Record<string, unknown> | null,
  event?: ClipboardEvent
) {
  const image = attrs?.src ? cleanImageAttrs(attrs) : selectedImageAttrs(editor)
  if (!image?.src) return false
  storeImage(image)
  fillCopyEvent(event, imageHtml(image), '')
  await writeImageOnly(image)
  return true
}

export async function copyEditorSelection(
  editor: Editor | null | undefined,
  snapshot?: ClipboardSnapshot | null,
  event?: ClipboardEvent
) {
  if (!editor) return false
  const image = snapshot?.image?.src ? cleanImageAttrs(snapshot.image) : selectedImageAttrs(editor)
  if (image?.src) return copyImageOnly(editor, image, event)

  const from = snapshot?.from ?? editor.state.selection.from
  const to = snapshot?.to ?? editor.state.selection.to
  if (from === to) return false

  const html = selectionHtml(editor, from, to)
  const text = editor.state.doc.textBetween(from, to, '\n')
  storeLocal({ html, text, image: null })
  fillCopyEvent(event, html, text)
  try {
    const parts: Record<string, Blob> = {
      'text/plain': new Blob([text || ''], { type: 'text/plain' })
    }
    if (html) parts['text/html'] = new Blob([html], { type: 'text/html' })
    await writeClipboard(parts)
    return true
  } catch {
    return true
  }
}

export async function cutEditorSelection(
  editor: Editor | null | undefined,
  snapshot?: ClipboardSnapshot | null,
  event?: ClipboardEvent
) {
  if (!editor) return false
  const image = snapshot?.image?.src ? cleanImageAttrs(snapshot.image) : selectedImageAttrs(editor)
  const copied = await copyEditorSelection(editor, snapshot, event)
  if (image?.src) {
    if (editor.isActive('image')) editor.chain().focus().deleteSelection().run()
    else if (snapshot?.from != null && snapshot?.to != null) {
      editor.chain().focus().deleteRange({ from: snapshot.from, to: snapshot.to }).run()
    }
    return copied
  }
  const from = snapshot?.from ?? editor.state.selection.from
  const to = snapshot?.to ?? editor.state.selection.to
  if (from !== to) editor.chain().focus().deleteRange({ from, to }).run()
  return copied
}

export async function pasteEditorClipboard(editor: Editor | null | undefined) {
  if (!editor) return false
  if (hasLocalImage()) return pasteLocalImage(editor)

  try {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const imageType = item.types.find((type) => type.startsWith('image/'))
        if (imageType) {
          const blob = await item.getType(imageType)
          insertImageFromSrc(editor, await blobToDataUrl(blob))
          return true
        }
        if (item.types.includes('text/html')) {
          const html = await (await item.getType('text/html')).text()
          if (html.trim()) {
            editor.chain().focus().insertContent(html).run()
            return true
          }
        }
        if (item.types.includes('text/plain')) {
          const text = await (await item.getType('text/plain')).text()
          if (text) {
            editor.chain().focus().insertContent(text).run()
            return true
          }
        }
      }
    }
  } catch {
    /* fall through */
  }

  if (localClipboard?.html) {
    editor.chain().focus().insertContent(localClipboard.html).run()
    return true
  }
  try {
    const text = await navigator.clipboard.readText()
    if (text) {
      editor.chain().focus().insertContent(text).run()
      return true
    }
  } catch {
    document.execCommand('paste')
  }
  return false
}

export function handleImageClipboardEvent(editor: Editor, event: ClipboardEvent, cut = false) {
  const target = event.target as HTMLElement | null
  const fromPicture = Boolean(target?.closest?.('.word-image'))
  const image = selectedImageAttrs(editor)
  if (!image?.src && !fromPicture) return false
  const attrs = image?.src ? image : selectedImageAttrs(editor)
  if (!attrs?.src) return false
  event.preventDefault()
  storeImage(attrs)
  fillCopyEvent(event, imageHtml(attrs), '')
  writeImageOnly(attrs)
  if (cut) editor.chain().focus().deleteSelection().run()
  return true
}
