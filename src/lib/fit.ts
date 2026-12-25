// No imports: the node test loads this file directly.
// ponytail: fixed table of larger Dutch places; use a geocoder (PDOK) when villages matter
const PLACES: Record<string, [number, number]> = Object.fromEntries(
  `amsterdam 52.37 4.90|rotterdam 51.92 4.48|den haag 52.08 4.31|utrecht 52.09 5.12|eindhoven 51.44 5.48|groningen 53.22 6.57|tilburg 51.56 5.09|almere 52.37 5.22|breda 51.59 4.78|nijmegen 51.84 5.86|apeldoorn 52.21 5.97|haarlem 52.38 4.64|arnhem 51.98 5.91|enschede 52.22 6.89|amersfoort 52.16 5.39|zaandam 52.44 4.83|den bosch 51.70 5.30|'s-hertogenbosch 51.70 5.30|zwolle 52.51 6.09|zoetermeer 52.06 4.49|leiden 52.16 4.49|maastricht 50.85 5.69|dordrecht 51.81 4.67|ede 52.04 5.66|alphen aan den rijn 52.13 4.66|alkmaar 52.63 4.75|emmen 52.79 6.90|delft 52.01 4.36|venlo 51.37 6.17|deventer 52.25 6.16|helmond 51.48 5.66|oss 51.77 5.52|hilversum 52.23 5.18|amstelveen 52.30 4.87|heerlen 50.89 5.98|hengelo 52.27 6.79|purmerend 52.50 4.96|roosendaal 51.53 4.47|schiedam 51.92 4.40|leeuwarden 53.20 5.80|assen 52.99 6.56|middelburg 51.50 3.61|vlissingen 51.45 3.57|goes 51.50 3.89|terneuzen 51.34 3.83|bergen op zoom 51.49 4.29|gouda 52.01 4.71|hoorn 52.64 5.06|den helder 52.96 4.76|lelystad 52.52 5.47|roermond 51.19 5.99|weert 51.25 5.71|sittard 51.00 5.87|doetinchem 51.97 6.29|harderwijk 52.34 5.62|veenendaal 52.03 5.55|nieuwegein 52.03 5.08|spijkenisse 51.85 4.33|vlaardingen 51.91 4.34|capelle aan den ijssel 51.93 4.58|drachten 53.11 6.10|sneek 53.03 5.66|meppel 52.70 6.19|hoogeveen 52.72 6.48|kampen 52.56 5.91|tiel 51.89 5.43|gorinchem 51.84 4.97|ijmuiden 52.46 4.61|velsen 52.46 4.63|waalwijk 51.69 5.07|uden 51.66 5.62`
    .split('|')
    .map(row => {
      const [, name, lat, lon] = row.match(/^(.+) ([\d.]+) ([\d.]+)$/)!
      return [name, [Number(lat), Number(lon)]]
    }),
)

/** Straight line in km, or null when a place is unknown. */
export function distanceKm(from?: string | null, to?: string | null) {
  const a = PLACES[from?.trim().toLowerCase() ?? '']
  const b = PLACES[to?.trim().toLowerCase() ?? '']
  if (!a || !b) return null
  const rad = Math.PI / 180
  const x = (b[1] - a[1]) * rad * Math.cos(((a[0] + b[0]) / 2) * rad)
  return Math.round(Math.hypot(x, (b[0] - a[0]) * rad) * 6371)
}

export interface Facts {
  /** 0..1, how much of the asked skills the candidate has */
  skills: number
  asksSkills: boolean
  missingMustHave: string[]
  distance: number | null
  maxTravel: number
  remoteType: string
  remotePreference: string
  wanted?: number | null
  offered?: number | null
}

/** Hard requirements: each one that fails caps the score and says why. */
export function limits(f: Facts) {
  const blockers: string[] = []
  let cap = 100
  const block = (max: number, why: string) => {
    cap = Math.min(cap, max)
    blockers.push(why)
  }
  if (f.asksSkills && f.skills === 0) block(30, 'Geen van de gevraagde skills')
  if (f.missingMustHave.length) block(55, `Mist een harde eis: ${f.missingMustHave.join(', ')}`)
  if (f.remoteType !== 'remote' && f.distance !== null && f.distance > f.maxTravel) block(45, `${f.distance} km reizen, jouw grens is ${f.maxTravel} km`)
  if (f.remotePreference === 'remote' && f.remoteType === 'onsite') block(55, 'Werk op locatie, terwijl remote gewenst is')
  if (f.wanted && f.offered && f.wanted > f.offered) block(60, `Salaris tot €${f.offered}, wens is minimaal €${f.wanted}`)
  return { cap, blockers }
}
