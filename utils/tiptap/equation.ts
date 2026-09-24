import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    equation: {
      insertEquation: (latex?: string, display?: boolean) => ReturnType
    }
  }
}

const PRESETS: Record<string, string> = {
  quadratic: 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}',
  pythagoras: 'a^2 + b^2 = c^2',
  sum: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}',
  integral: '\\int_{a}^{b} f(x)\\,dx',
  fraction: '\\frac{a}{b}',
  limit: '\\lim_{x \\to \\infty} \\frac{1}{x} = 0'
}

let katexPromise: Promise<any> | null = null

function loadKatex() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  const w = window as any
  if (w.katex) return Promise.resolve(w.katex)
  if (katexPromise) return katexPromise
  katexPromise = new Promise((resolve) => {
    if (!document.getElementById('wordfile-katex-css')) {
      const link = document.createElement('link')
      link.id = 'wordfile-katex-css'
      link.rel = 'stylesheet'
      link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'
      document.head.appendChild(link)
    }
    const existing = document.getElementById('wordfile-katex-js') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => resolve(w.katex))
      if (w.katex) resolve(w.katex)
      return
    }
    const script = document.createElement('script')
    script.id = 'wordfile-katex-js'
    script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js'
    script.onload = () => resolve(w.katex)
    script.onerror = () => resolve(null)
    document.head.appendChild(script)
  })
  return katexPromise
}

async function renderLatex(dom: HTMLElement, latex: string, display: boolean) {
  const katex = await loadKatex()
  if (katex) {
    try {
      katex.render(latex, dom, {
        throwOnError: false,
        displayMode: display,
        output: 'html'
      })
      return
    } catch {
      // fall through
    }
  }
  dom.textContent = latex
}

/** Equation node (GFG Insert Equations) — LaTeX stored, KaTeX rendered when available. */
export const Equation = Node.create({
  name: 'equation',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: 'a^2 + b^2 = c^2',
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-latex') || 'a^2 + b^2 = c^2',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex })
      },
      display: {
        default: false,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-display') === 'true',
        renderHTML: (attrs) => ({ 'data-display': attrs.display ? 'true' : 'false' })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-equation]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const latex = HTMLAttributes['data-latex'] || ''
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-equation': '',
        class: 'word-equation',
        title: latex
      }),
      latex
    ]
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      let current = node
      const dom = document.createElement('span')
      dom.className = 'word-equation'
      dom.setAttribute('data-equation', '')
      dom.contentEditable = 'false'
      const paint = () => {
        const latex = String(current.attrs.latex || '')
        dom.setAttribute('data-latex', latex)
        dom.classList.toggle('display', Boolean(current.attrs.display))
        dom.title = 'Equation — double-click to edit LaTeX'
        void renderLatex(dom, latex, Boolean(current.attrs.display))
      }
      paint()
      dom.addEventListener('dblclick', (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (typeof getPos !== 'function') return
        const pos = getPos()
        if (typeof pos !== 'number') return
        const next = window.prompt('Equation (LaTeX):', String(current.attrs.latex || ''))
        if (next == null) return
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(pos, undefined, { ...current.attrs, latex: next })
            return true
          })
          .run()
      })
      return {
        dom,
        update: (updated) => {
          if (updated.type.name !== 'equation') return false
          current = updated
          paint()
          return true
        }
      }
    }
  },

  addCommands() {
    return {
      insertEquation:
        (latex = PRESETS.pythagoras, display = false) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { latex: PRESETS[latex] || latex, display }
          })
    }
  }
})

export { PRESETS as EQUATION_PRESETS }
