import Link from 'next/link'

export const metadata = { title: 'Privacy · Workstr' }

const PARTS = [
  ['Wie we zijn', 'Workstr is een product van Funnelbricks. Funnelbricks is verantwoordelijk voor je gegevens.'],
  ['Wat we bewaren', 'Van werkzoekenden: naam, e-mail, woonplaats, skills, ervaring, salariswens, reisafstand, CV en berichten. Van bedrijven: bedrijfsgegevens, KvK-nummer, vacatures, foto’s en video’s en berichten.'],
  ['Wie wat ziet', 'Zolang een bedrijf geen ja heeft gezegd, ziet het alleen je skills, ervaring, woonplaats, salariswens en je antwoorden. Je naam, CV en profiel zien ze pas na een wederzijdse match.'],
  ['De matchscore', 'De score is een rekensom van skills, ervaring, reisafstand, werkwijze en salaris. Je ziet bij elke vacature waarom. Een mens beslist altijd: de app wijst niemand automatisch af.'],
  ['Jouw rechten', 'Je kunt je gegevens downloaden, aanpassen en je account verwijderen in de instellingen. Bij verwijderen wissen we je profiel, CV, reacties en chats.'],
] as const

export default function PrivacyPage() {
  return (
    <main className="max-w-lg mx-auto px-5 py-6 pb-16">
      <Link href="/" className="text-sm underline">← Terug</Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Privacy</h1>
      {PARTS.map(([title, text]) => (
        <section key={title} className="mt-6">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-gray-600 leading-relaxed">{text}</p>
        </section>
      ))}
      <p className="mt-8 text-sm text-gray-500">Concept voor de testfase; nog niet juridisch gecontroleerd.</p>
    </main>
  )
}
