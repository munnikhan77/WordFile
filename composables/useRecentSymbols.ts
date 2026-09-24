/** Word's Symbol gallery shows the 20 most recently used symbols. */
const DEFAULT_SYMBOLS = ['€', '£', '¥', '©', '®', '™', '±', '≠', '≤', '≥', '÷', '×', '∞', 'µ', 'α', 'β', 'π', 'Ω', '∑', '☺']
const KEY = 'wordfile:recent-symbols'

const recent = ref<string[]>([])
let loaded = false

export function useRecentSymbols() {
  if (!loaded) {
    loaded = true
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]')
      recent.value = Array.isArray(raw) && raw.length ? raw.slice(0, 20) : [...DEFAULT_SYMBOLS]
    } catch {
      recent.value = [...DEFAULT_SYMBOLS]
    }
  }

  function use(char: string) {
    recent.value = [char, ...recent.value.filter((c) => c !== char)].slice(0, 20)
    try {
      localStorage.setItem(KEY, JSON.stringify(recent.value))
    } catch {}
  }

  return { recent, use }
}
