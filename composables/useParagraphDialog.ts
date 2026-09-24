/** Shared open state for Word's Paragraph dialog (Home / Layout ▸ Paragraph launcher, context menu). */
const open = ref(false)

export function useParagraphDialog() {
  return {
    open,
    show: () => {
      open.value = true
    },
    hide: () => {
      open.value = false
    }
  }
}
