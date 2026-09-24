<script setup>
/** Insert › Equation › Insert New Equation: linear (LaTeX) input with live preview. */
const props = defineProps({
  editor: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const latex = ref('')
const display = ref(true)
const previewEl = ref(null)

const STRUCTURES = [
  { label: 'x/y', insert: '\\frac{a}{b}' },
  { label: 'eˣ', insert: 'x^{n}' },
  { label: 'xᵢ', insert: 'x_{i}' },
  { label: '√x', insert: '\\sqrt{x}' },
  { label: '∫', insert: '\\int_{a}^{b}' },
  { label: 'Σ', insert: '\\sum_{i=1}^{n}' },
  { label: '( )', insert: '\\left( x \\right)' },
  { label: 'lim', insert: '\\lim_{x \\to \\infty}' },
  { label: 'sin', insert: '\\sin\\theta' },
  { label: 'ä', insert: '\\vec{a}' },
  { label: 'π', insert: '\\pi' },
  { label: '±', insert: '\\pm' },
  { label: '≠', insert: '\\neq' },
  { label: '≤', insert: '\\leq' },
  { label: '∞', insert: '\\infty' },
  { label: 'α', insert: '\\alpha' },
  { label: 'β', insert: '\\beta' },
  { label: 'θ', insert: '\\theta' }
]

async function render() {
  const el = previewEl.value
  if (!el) return
  const katex = window.katex
  if (!katex) {
    el.textContent = latex.value
    return
  }
  try {
    katex.render(latex.value || '\\text{Type equation here.}', el, { throwOnError: false, displayMode: true })
  } catch {
    el.textContent = latex.value
  }
}

watch(latex, render)
onMounted(() => {
  // Loading an equation once pulls KaTeX in; preview renders after that
  if (!window.katex) {
    const s = document.createElement('script')
    s.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js'
    s.onload = render
    document.head.appendChild(s)
    if (!document.getElementById('wordfile-katex-css')) {
      const l = document.createElement('link')
      l.id = 'wordfile-katex-css'
      l.rel = 'stylesheet'
      l.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'
      document.head.appendChild(l)
    }
  }
  render()
})

function add(text) {
  latex.value = `${latex.value}${latex.value && !latex.value.endsWith(' ') ? ' ' : ''}${text}`
}

function ok() {
  if (!latex.value.trim()) return
  props.editor?.chain().focus().insertEquation(latex.value, display.value).run()
  emit('close')
}
</script>

<template>
  <WordDialog title="Equation" :width="560" :ok-disabled="!latex.trim()" @ok="ok" @cancel="emit('close')">
    <p class="sub">Structures &amp; symbols</p>
    <div class="structs">
      <button v-for="s in STRUCTURES" :key="s.label" type="button" :title="s.insert" @click="add(s.insert)">{{ s.label }}</button>
    </div>
    <label>Equation (LaTeX):</label>
    <textarea v-model="latex" rows="3" class="full" placeholder="e.g. x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}" autofocus />
    <div ref="previewEl" class="preview" />
    <label class="check"><input v-model="display" type="checkbox" /> Display (centered on its own line)</label>
  </WordDialog>
</template>

<style scoped>
.sub {
  margin: 0 0 4px;
  font-weight: 600;
}

.structs {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  gap: 2px;
  margin-bottom: 10px;
}

.structs button {
  height: 30px;
  border: 1px solid #e1e1e1;
  background: #fff;
  font: 14px 'Cambria Math', Cambria, serif;
  cursor: pointer;
}

.structs button:hover {
  background: #e5f1fb;
  border-color: #99d1ff;
}

.full {
  width: 100%;
  font-family: Consolas, monospace !important;
}

.preview {
  min-height: 60px;
  margin: 8px 0;
  padding: 8px;
  border: 1px dashed #c8c6c4;
  display: grid;
  place-items: center;
  overflow-x: auto;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
