/** Browser Speech Synthesis read-aloud (GFG Read Aloud). */
export function useReadAloud() {
  const speaking = ref(false)

  function stop() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    speaking.value = false
  }

  function speak(text: string) {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      window.alert('Read Aloud is not supported in this browser.')
      return
    }
    const trimmed = text.trim()
    if (!trimmed) {
      window.alert('Select text or add content to read aloud.')
      return
    }
    stop()
    const utter = new SpeechSynthesisUtterance(trimmed)
    utter.rate = 1
    utter.onend = () => {
      speaking.value = false
    }
    utter.onerror = () => {
      speaking.value = false
    }
    speaking.value = true
    window.speechSynthesis.speak(utter)
  }

  function speakFromEditor(editor: { state: any } | null | undefined) {
    if (!editor) return
    const { from, to, empty } = editor.state.selection
    const text = empty
      ? editor.state.doc.textContent
      : editor.state.doc.textBetween(from, to, ' ')
    speak(text)
  }

  return { speaking, speak, speakFromEditor, stop }
}

/** Web Speech API dictation (GFG Speech to Text). */
export function useDictation() {
  const listening = ref(false)
  let recognition: any = null

  function supported() {
    if (typeof window === 'undefined') return false
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
  }

  function stop() {
    recognition?.stop?.()
    recognition = null
    listening.value = false
  }

  function start(editor: { chain: () => any } | null | undefined) {
    if (!editor) return
    if (!supported()) {
      window.alert('Dictation needs Chrome/Edge speech recognition.')
      return
    }
    if (listening.value) {
      stop()
      return
    }
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    recognition = new Ctor()
    recognition.continuous = true
    recognition.interimResults = false
    recognition.lang = 'en-US'
    recognition.onresult = (event: any) => {
      let chunk = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) chunk += event.results[i][0].transcript
      }
      if (chunk.trim()) {
        editor.chain().focus().insertContent(chunk.trim() + ' ').run()
      }
    }
    recognition.onerror = () => stop()
    recognition.onend = () => {
      listening.value = false
    }
    listening.value = true
    recognition.start()
  }

  return { listening, supported, start, stop }
}
