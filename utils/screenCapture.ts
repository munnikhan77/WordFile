/** Capture one frame of a screen/window the user picks (Insert › Screenshot). */
export async function captureScreenFrame(): Promise<{ src: string; width: number; height: number } | null> {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    window.alert('Screenshots are not supported in this browser.')
    return null
  }
  let stream: MediaStream | null = null
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
  } catch {
    return null // user cancelled the picker
  }
  try {
    const video = document.createElement('video')
    video.srcObject = stream
    video.muted = true
    await video.play()
    // Give the stream a moment so the first frame isn't blank
    await new Promise((r) => setTimeout(r, 250))
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)
    video.pause()
    return { src: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height }
  } finally {
    stream.getTracks().forEach((t) => t.stop())
  }
}

/** Crop a data URL image to a rectangle given in natural pixels. */
export function cropImage(src: string, rect: { x: number; y: number; w: number; h: number }): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(rect.w))
      canvas.height = Math.max(1, Math.round(rect.h))
      canvas.getContext('2d')!.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/png'))
    }
    img.src = src
  })
}
