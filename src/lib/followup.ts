// No imports: the node test loads this file directly.
export const TONES = ['Warm', 'Kort', 'Formeel'] as const
export type Tone = (typeof TONES)[number]

export interface FollowUp {
  me: string
  company: string
  title: string
  skills: string[]
}

/** A ready-to-edit message built from the match. Templates, not AI. */
export function followUp({ me, company, title, skills }: FollowUp, tone: Tone, variant = 0) {
  const first = me.split(' ')[0]
  const strong = skills.slice(0, 2).join(' en ')
  const experience = strong ? `Met ${strong} kan ik direct bijdragen.` : 'Ik denk dat ik direct kan bijdragen.'
  const texts: Record<Tone, [string, string][]> = {
    Warm: [
      [`Leuk dat we matchen, ${company}!`, `Hoi,\n\nWat leuk dat we een match hebben voor ${title}. ${experience}\n\nZullen we deze week even bellen?\n\nGroet,\n${first}`],
      [`Enthousiast over ${title}`, `Hoi team ${company},\n\nDe rol ${title} spreekt me echt aan. ${experience}\n\nIk hoor graag meer over het team. Wanneer komt het uit?\n\nGroet,\n${first}`],
    ],
    Kort: [
      [`${title}: even bellen?`, `Hoi,\n\nLeuke match. ${experience}\nDeze week bellen?\n\n${first}`],
      [`Match: ${title}`, `Hoi, ik heb interesse in ${title}. Wanneer kunnen we spreken?\n\n${first}`],
    ],
    Formeel: [
      [`Sollicitatie ${title}`, `Geachte heer/mevrouw,\n\nMet belangstelling reageer ik op de functie ${title} bij ${company}. ${experience}\n\nIk licht mijn ervaring graag toe in een gesprek.\n\nMet vriendelijke groet,\n${me}`],
      [`Kennismaking: ${title}`, `Geachte heer/mevrouw,\n\nDank voor uw interesse. Graag maak ik kennis om de functie ${title} te bespreken. ${experience}\n\nMet vriendelijke groet,\n${me}`],
    ],
  }
  const [subject, body] = texts[tone][variant % 2]
  return { subject, body }
}

/** The next few working days, one time slot each, for proposing a call. */
export function slots(times = ['10:00', '14:00', '16:00'], now = new Date(), count = 3) {
  const out: string[] = []
  const day = new Date(now)
  while (out.length < count) {
    day.setDate(day.getDate() + 1)
    if (day.getDay() === 0 || day.getDay() === 6) continue
    out.push(`${day.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })} om ${times[out.length % times.length]}`)
  }
  return out
}
