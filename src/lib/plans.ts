/** Candidates are free. Companies pay per month, by number of active vacancies. Same limits as the database. */
export const PLANS = [
  { id: 'gratis', name: 'Proef', price: 0, vacancies: 1 },
  { id: 'start', name: 'Start', price: 99, vacancies: 3 },
  { id: 'groei', name: 'Groei', price: 249, vacancies: 10 },
  { id: 'onbeperkt', name: 'Onbeperkt', price: 499, vacancies: Infinity },
] as const

export const planFor = (id?: string | null) => PLANS.find(p => p.id === id) ?? PLANS[0]
