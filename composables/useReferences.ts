import type { CitationSource, CiteStyle } from '~/utils/citations'
import { nextNoteNumber, renumberNotes } from '~/utils/citations'

export function useReferences() {
  const sources = useState<CitationSource[]>('word-sources', () => [])
  const style = useState<CiteStyle>('word-cite-style', () => 'apa')
  const showNotes = useState('word-show-notes', () => false)
  const indexEntries = useState<string[]>('word-index-entries', () => [])
  const authorities = useState<string[]>('word-authorities', () => [])

  function insertNote(editor: any, kind: 'footnote' | 'endnote') {
    if (!editor) return
    editor.commands.insertFootnote({
      id: `n-${Date.now()}`,
      number: nextNoteNumber(editor, kind),
      kind,
      text: ''
    })
    renumberNotes(editor)
    showNotes.value = true
    window.dispatchEvent(new CustomEvent('word-show-notes', { detail: kind }))
  }

  function resetReferences() {
    sources.value = []
    style.value = 'apa'
    indexEntries.value = []
    authorities.value = []
    showNotes.value = false
  }

  function upsertSource(source: CitationSource) {
    const idx = sources.value.findIndex((item) => item.id === source.id)
    if (idx >= 0) sources.value.splice(idx, 1, source)
    else sources.value.push(source)
  }

  function removeSource(id: string) {
    sources.value = sources.value.filter((item) => item.id !== id)
  }

  function markIndex(text: string) {
    const value = text.trim()
    if (value && !indexEntries.value.includes(value)) indexEntries.value.push(value)
  }

  function markAuthority(text: string) {
    const value = text.trim()
    if (value && !authorities.value.includes(value)) authorities.value.push(value)
  }

  return {
    sources,
    style,
    showNotes,
    indexEntries,
    authorities,
    upsertSource,
    removeSource,
    markIndex,
    markAuthority,
    insertNote,
    resetReferences
  }
}
