/** Office Add-ins available in this app (Insert › Get Add-ins / My Add-ins). */
export const ADDIN_CATALOG = [
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    publisher: 'Microsoft Corporation',
    icon: 'wikipedia',
    description: 'Search Wikipedia and add text, images and citations to your document without leaving Word.'
  },
  {
    id: 'lorem',
    name: 'Lorem Ipsum Generator',
    publisher: 'Office Samples',
    icon: 'addText',
    description: 'Insert placeholder paragraphs of Lorem Ipsum text for layouts and templates.'
  },
  {
    id: 'emoji',
    name: 'Emoji Keyboard',
    publisher: 'Office Samples',
    icon: 'icons',
    description: 'Browse and insert emoji characters into your document.'
  }
]

const KEY = 'wordfile:addins'
const installed = ref<string[]>(['wikipedia'])
const openPane = ref<string | null>(null)
let loaded = false

export function useAddins() {
  if (!loaded) {
    loaded = true
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
      if (Array.isArray(raw)) installed.value = raw
    } catch {}
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(installed.value))
    } catch {}
  }

  function install(id: string) {
    if (!installed.value.includes(id)) installed.value = [...installed.value, id]
    save()
    openPane.value = id
  }

  function remove(id: string) {
    installed.value = installed.value.filter((x) => x !== id)
    if (openPane.value === id) openPane.value = null
    save()
  }

  const mine = computed(() => ADDIN_CATALOG.filter((a) => installed.value.includes(a.id)))

  return { installed, mine, openPane, install, remove }
}
