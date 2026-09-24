const STORAGE_KEY = 'wordfile-custom-styles'

export type CustomStyle = {
  id: string
  label: string
  tag: 'paragraph' | 'heading'
  level?: number
  fontFamily?: string
  fontSize?: string
  color?: string
  italic?: boolean
  bold?: boolean
}

function load(): CustomStyle[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(styles: CustomStyle[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(styles))
}

/** User-created styles (GFG Creating / Customizing Styles). */
export function useCustomStyles() {
  const styles = ref<CustomStyle[]>(load())

  function persist() {
    save(styles.value)
  }

  function createFromEditor(editor: any) {
    if (!editor) return null
    const name = window.prompt('Style name', 'My Style')
    if (!name?.trim()) return null
    const id = `custom-${Date.now()}`
    const textStyle = editor.getAttributes('textStyle') || {}
    const style: CustomStyle = {
      id,
      label: name.trim(),
      tag: editor.isActive('heading') ? 'heading' : 'paragraph',
      level: editor.isActive('heading', { level: 1 })
        ? 1
        : editor.isActive('heading', { level: 2 })
          ? 2
          : editor.isActive('heading', { level: 3 })
            ? 3
            : undefined,
      fontFamily: textStyle.fontFamily || 'Calibri',
      fontSize: textStyle.fontSize || '11pt',
      color: textStyle.color || undefined,
      italic: editor.isActive('italic'),
      bold: editor.isActive('bold')
    }
    styles.value = [...styles.value, style]
    persist()
    return style
  }

  function remove(id: string) {
    styles.value = styles.value.filter((s) => s.id !== id)
    persist()
  }

  function apply(editor: any, style: CustomStyle) {
    if (!editor) return
    const chain = editor.chain().focus()
    if (style.tag === 'heading' && style.level) {
      chain.setHeading({ level: style.level })
    } else {
      chain.setParagraph().updateAttributes('paragraph', { class: style.id })
    }
    if (style.fontFamily) chain.setFontFamily(style.fontFamily)
    if (style.fontSize) chain.setFontSize(style.fontSize)
    if (style.color) chain.setColor(style.color)
    else chain.unsetColor()
    style.italic ? chain.setItalic() : chain.unsetItalic()
    style.bold ? chain.setBold() : chain.unsetBold()
    chain.run()
  }

  return { styles, createFromEditor, remove, apply }
}
