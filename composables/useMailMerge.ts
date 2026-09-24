const KEY = 'wordfile.mail-recipients.v1'

export type Recipient = {
  First_Name: string
  Last_Name: string
  Address_Block: string
  Greeting_Line: string
}

const DEFAULTS: Recipient[] = [
  {
    First_Name: 'Alex',
    Last_Name: 'Thapa',
    Address_Block: 'Alex Thapa\n12 Lake Road\nKathmandu',
    Greeting_Line: 'Dear Alex,'
  },
  {
    First_Name: 'Sam',
    Last_Name: 'Rai',
    Address_Block: 'Sam Rai\n45 Garden Street\nLalitpur',
    Greeting_Line: 'Dear Sam,'
  }
]

function load(): Recipient[] {
  if (typeof window === 'undefined') return [...DEFAULTS]
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return [...DEFAULTS]
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length ? parsed : [...DEFAULTS]
  } catch {
    return [...DEFAULTS]
  }
}

function save(list: Recipient[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(KEY, JSON.stringify(list))
}

/** Mail merge recipient list (GFG mail merge). */
export function useMailMerge() {
  const recipients = ref<Recipient[]>(load())
  const index = ref(0)

  const current = computed(() => recipients.value[index.value] || recipients.value[0])

  function persist() {
    save(recipients.value)
  }

  function editList() {
    const lines = recipients.value
      .map((r) => `${r.First_Name}|${r.Last_Name}|${r.Address_Block.replace(/\n/g, '\\n')}`)
      .join('\n')
    const next = window.prompt(
      'Edit recipients (one per line):\nFirst|Last|Address (use \\n for newlines)',
      lines
    )
    if (next == null) return
    const parsed: Recipient[] = next
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [First_Name = '', Last_Name = '', addr = ''] = line.split('|')
        const Address_Block = addr.replace(/\\n/g, '\n')
        return {
          First_Name: First_Name.trim(),
          Last_Name: Last_Name.trim(),
          Address_Block,
          Greeting_Line: `Dear ${First_Name.trim() || 'Friend'},`
        }
      })
    if (!parsed.length) return
    recipients.value = parsed
    index.value = 0
    persist()
  }

  function importCsv() {
    const raw = window.prompt('Paste CSV: First_Name,Last_Name,Address')
    if (!raw) return
    const rows = raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    const parsed: Recipient[] = []
    for (const row of rows) {
      if (/^first[_ ]?name/i.test(row)) continue
      const parts = row.split(',').map((p) => p.trim())
      if (parts.length < 2) continue
      const [First_Name, Last_Name, ...rest] = parts
      const Address_Block = rest.join(', ') || `${First_Name} ${Last_Name}`
      parsed.push({
        First_Name,
        Last_Name,
        Address_Block,
        Greeting_Line: `Dear ${First_Name},`
      })
    }
    if (!parsed.length) {
      window.alert('No rows parsed.')
      return
    }
    recipients.value = parsed
    index.value = 0
    persist()
  }

  function next() {
    if (!recipients.value.length) return
    index.value = (index.value + 1) % recipients.value.length
  }

  function prev() {
    if (!recipients.value.length) return
    index.value = (index.value - 1 + recipients.value.length) % recipients.value.length
  }

  function applyFields(text: string, rec: Recipient = current.value) {
    return text
      .replaceAll('«First_Name»', rec.First_Name)
      .replaceAll('«Last_Name»', rec.Last_Name)
      .replaceAll('«Address_Block»', rec.Address_Block.replace(/\n/g, '<br>'))
      .replaceAll('«Greeting_Line»', rec.Greeting_Line)
      .replaceAll('&lt;&lt;First_Name&gt;&gt;', rec.First_Name)
      .replaceAll('&lt;&lt;Last_Name&gt;&gt;', rec.Last_Name)
  }

  return {
    recipients,
    index,
    current,
    editList,
    importCsv,
    next,
    prev,
    applyFields,
    persist
  }
}
