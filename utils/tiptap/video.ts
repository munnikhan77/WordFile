import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    onlineVideo: {
      insertOnlineVideo: (attrs: { src: string; width?: number; height?: number }) => ReturnType
    }
  }
}

/** Turn a pasted YouTube / Vimeo / embed-code value into an iframe src (Word Online Videos). */
export function videoEmbedSrc(raw: string): string | null {
  const value = String(raw || '').trim()
  const iframe = value.match(/<iframe[^>]+src=["']([^"']+)["']/i)
  const url = iframe ? iframe[1] : value
  if (!/^https?:\/\//i.test(url)) return null
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`
  return url
}

/** Online video placed inline in the document, playable like Word's embedded video. */
export const OnlineVideo = Node.create({
  name: 'onlineVideo',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: '' },
      width: { default: 480, parseHTML: (el) => Number((el as HTMLElement).getAttribute('width') || 480) },
      height: { default: 270, parseHTML: (el) => Number((el as HTMLElement).getAttribute('height') || 270) }
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-online-video]',
        getAttrs: (el) => {
          const frame = (el as HTMLElement).querySelector('iframe')
          return {
            src: frame?.getAttribute('src') || (el as HTMLElement).getAttribute('data-src') || '',
            width: Number(frame?.getAttribute('width') || 480),
            height: Number(frame?.getAttribute('height') || 270)
          }
        }
      }
    ]
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      'div',
      mergeAttributes({ 'data-online-video': '', 'data-src': node.attrs.src, class: 'word-video' }),
      [
        'iframe',
        {
          src: node.attrs.src,
          width: String(node.attrs.width),
          height: String(node.attrs.height),
          frameborder: '0',
          allowfullscreen: 'true',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture'
        }
      ]
    ]
  },

  addCommands() {
    return {
      insertOnlineVideo:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { width: 480, height: 270, ...attrs } })
    }
  }
})
