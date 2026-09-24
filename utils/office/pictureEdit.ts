/** Canvas helpers for Picture Format tools (GFG / Word Edit Picture). */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load image'))
    img.src = src
  })
}

function canvasFrom(img: HTMLImageElement, maxSide = 0) {
  let w = img.naturalWidth || img.width
  let h = img.naturalHeight || img.height
  if (maxSide > 0 && Math.max(w, h) > maxSide) {
    const scale = maxSide / Math.max(w, h)
    w = Math.max(1, Math.round(w * scale))
    h = Math.max(1, Math.round(h * scale))
  }
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.drawImage(img, 0, 0, w, h)
  return { canvas, ctx, w, h }
}

/** Approximate Remove Background — transparentize pixels near corner samples. */
export async function removeImageBackground(src: string, tolerance = 42): Promise<string> {
  const img = await loadImage(src)
  const { canvas, ctx, w, h } = canvasFrom(img, 1600)
  const data = ctx.getImageData(0, 0, w, h)
  const px = data.data
  const samples = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4
  ].map((i) => [px[i], px[i + 1], px[i + 2]])

  for (let i = 0; i < px.length; i += 4) {
    const r = px[i]
    const g = px[i + 1]
    const b = px[i + 2]
    const near = samples.some(
      ([sr, sg, sb]) => Math.abs(r - sr) + Math.abs(g - sg) + Math.abs(b - sb) < tolerance * 3
    )
    if (near) px[i + 3] = 0
  }
  ctx.putImageData(data, 0, 0)
  return canvas.toDataURL('image/png')
}

/** Compress for email / web — JPEG downsample (Word Compress Pictures). */
export async function compressImage(
  src: string,
  opts?: { maxSide?: number; quality?: number }
): Promise<{ src: string; width: number; height: number }> {
  const img = await loadImage(src)
  const maxSide = opts?.maxSide ?? 1024
  const quality = opts?.quality ?? 0.72
  const { canvas, w, h } = canvasFrom(img, maxSide)
  return {
    src: canvas.toDataURL('image/jpeg', quality),
    width: w,
    height: h
  }
}
