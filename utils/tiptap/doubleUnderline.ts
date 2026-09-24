import { Mark, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    doubleUnderline: {
      setDoubleUnderline: () => ReturnType
      toggleDoubleUnderline: () => ReturnType
      unsetDoubleUnderline: () => ReturnType
    }
  }
}

/** Word / GFG: double underline text decoration. */
export const DoubleUnderline = Mark.create({
  name: 'doubleUnderline',

  parseHTML() {
    return [
      {
        tag: 'span[data-double-underline]',
        getAttrs: () => ({})
      },
      {
        style: 'text-decoration',
        getAttrs: (value) =>
          typeof value === 'string' && value.includes('underline') && value.includes('double')
            ? {}
            : false
      }
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-double-underline': '',
        style: 'text-decoration-line: underline; text-decoration-style: double;'
      }),
      0
    ]
  },

  addCommands() {
    return {
      setDoubleUnderline:
        () =>
        ({ commands }) =>
          commands.setMark(this.name),
      toggleDoubleUnderline:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
      unsetDoubleUnderline:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name)
    }
  }
})
