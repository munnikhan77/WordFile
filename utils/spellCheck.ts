/** Lightweight proofing helpers for Review → Spelling (browser + common typos). */

const COMMON_TYPOS: Record<string, string> = {
  teh: 'the',
  adn: 'and',
  taht: 'that',
  recieve: 'receive',
  seperate: 'separate',
  definately: 'definitely',
  occured: 'occurred',
  untill: 'until',
  whcih: 'which',
  wierd: 'weird',
  accomodate: 'accommodate',
  begining: 'beginning',
  beleive: 'believe',
  calender: 'calendar',
  comming: 'coming',
  enviroment: 'environment',
  goverment: 'government',
  happend: 'happened',
  independant: 'independent',
  knowlege: 'knowledge',
  neccessary: 'necessary',
  sucess: 'success',
  thier: 'their',
  tommorow: 'tomorrow',
  truely: 'truly',
  writting: 'writing'
}

export type SpellIssue = {
  word: string
  suggestion: string
  from: number
  to: number
}

export function findSpellIssues(doc: { descendants: Function }): SpellIssue[] {
  const issues: SpellIssue[] = []
  doc.descendants((node: any, pos: number) => {
    if (!node.isText || !node.text) return
    const text = node.text as string
    const re = /[A-Za-z']+/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      const raw = m[0]
      const key = raw.toLowerCase()
      const suggestion = COMMON_TYPOS[key]
      if (!suggestion) continue
      const from = pos + m.index
      issues.push({
        word: raw,
        suggestion: raw[0] === raw[0].toUpperCase()
          ? suggestion[0].toUpperCase() + suggestion.slice(1)
          : suggestion,
        from,
        to: from + raw.length
      })
    }
  })
  return issues
}
