import type { Editor } from '@tiptap/vue-3'

export type FindOptions = {
  matchCase?: boolean
  wholeWord?: boolean
}

function normalize(text: string, matchCase: boolean) {
  return matchCase ? text : text.toLowerCase()
}

function isWordChar(ch: string) {
  return /[A-Za-z0-9_]/.test(ch)
}

function isWholeWordMatch(haystack: string, index: number, length: number) {
  const before = index === 0 ? '' : haystack[index - 1]
  const after = index + length >= haystack.length ? '' : haystack[index + length]
  return (!before || !isWordChar(before)) && (!after || !isWordChar(after))
}

function findInText(text: string, query: string, from: number, backwards: boolean, options: FindOptions) {
  const matchCase = Boolean(options.matchCase)
  const wholeWord = Boolean(options.wholeWord)
  const needle = normalize(query, matchCase)
  const haystack = normalize(text, matchCase)
  if (!needle) return -1

  if (backwards) {
    let start = Math.min(from, haystack.length)
    while (start > 0) {
      const slice = haystack.slice(0, start)
      const found = slice.lastIndexOf(needle)
      if (found < 0) return -1
      if (!wholeWord || isWholeWordMatch(haystack, found, needle.length)) return found
      start = found
    }
    return -1
  }

  let start = Math.max(0, from)
  while (start <= haystack.length) {
    const found = haystack.indexOf(needle, start)
    if (found < 0) return -1
    if (!wholeWord || isWholeWordMatch(haystack, found, needle.length)) return found
    start = found + 1
  }
  return -1
}

export function findText(editor: Editor, query: string, backwards = false, options: FindOptions = {}) {
  if (!query) return false
  const { doc, selection } = editor.state
  const text = doc.textBetween(0, doc.content.size, '\n', '\0')
  const caret = backwards ? selection.from - 1 : selection.to
  let index = findInText(text, query, caret, backwards, options)
  if (index < 0) {
    index = findInText(text, query, backwards ? text.length : 0, backwards, options)
  }
  if (index < 0) return false

  let mapped = 0
  let from = 0
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) {
      if (!node.isText && node.isBlock && mapped > 0) mapped += 1
      return
    }
    const end = mapped + node.text.length
    if (index >= mapped && index < end) {
      from = pos + (index - mapped)
      return false
    }
    mapped = end
  })

  const to = from + query.length
  editor.chain().focus().setTextSelection({ from, to }).run()
  return true
}

export function replaceSelection(editor: Editor, replacement: string) {
  const { from, to, empty } = editor.state.selection
  if (empty) return false
  editor.chain().focus().insertContentAt({ from, to }, replacement).run()
  return true
}

export function replaceAllText(editor: Editor, query: string, replacement: string, options: FindOptions = {}) {
  if (!query) return 0
  let count = 0
  const { doc } = editor.state
  const matches: { from: number; to: number }[] = []
  const matchCase = Boolean(options.matchCase)
  const wholeWord = Boolean(options.wholeWord)
  const needle = normalize(query, matchCase)

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return
    const hay = normalize(node.text, matchCase)
    let start = 0
    while (start <= hay.length) {
      const found = hay.indexOf(needle, start)
      if (found < 0) break
      if (!wholeWord || isWholeWordMatch(hay, found, needle.length)) {
        matches.push({ from: pos + found, to: pos + found + query.length })
      }
      start = found + query.length
    }
  })

  matches.reverse().forEach((match) => {
    editor.chain().insertContentAt({ from: match.from, to: match.to }, replacement).run()
    count += 1
  })

  return count
}
