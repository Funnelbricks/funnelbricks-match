import Link from "next/link";
import DemoEntry from "@/components/DemoEntry";
import HeroVideo from "@/components/HeroVideo";
import Icon, { type IconName } from "@/components/Icon";
import Logo from "@/components/Logo";
import MatchScore from "@/components/MatchScore";
import Splash from "@/components/Splash";
import { DEMO } from "@/lib/supabase/client";

const delay = (step: number) => ({ "--step": step }) as React.CSSProperties;

const STEPS = [
  ["Kijk binnen", "Scroll door video’s van echte werkvloeren. Je ziet waar je terechtkomt voordat je reageert."],
  ["Reageer met één tik", "Geen sollicitatiebrief. Hooguit een paar korte vragen."],
  ["Hoor binnen 72 uur", "Zegt het bedrijf ja, dan chat je direct en zien ze je naam."],
];

const PROMISES: [IconName, string, string][] = [
  ["spark", "Eerlijke score", "Je ziet ook waarom iets niet past, zoals reistijd of salaris."],
  ["user", "Anoniem tot een ja", "Je naam en CV blijven verborgen tot een bedrijf ja zegt."],
  ["case", "Salaris zichtbaar", "Geen “marktconform”. Elke vacature noemt een bedrag."],
  ["calendar", "Antwoord telt", "Je ziet hoe vaak een bedrijf op tijd reageert."],
];

const EMPLOYERS = ["Je video is je vacature", "Eigen vragen vooraf, zodat je snel kunt kiezen", "Gratis starten met 1 vacature, daarna per maand"];

export default function Home() {
  return (
    <main className="max-w-lg mx-auto bg-white">
      <Splash />

      {/* Hero: the product itself, a workplace on video */}
      <section className="relative min-h-dvh flex flex-col overflow-hidden bg-[#16110d] text-white">
        <HeroVideo name="team" className="absolute inset-0 w-full h-full object-cover" />
        <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(22_17_13/0.6)_0%,rgb(22_17_13/0.05)_28%,rgb(22_17_13/0.55)_52%,rgb(22_17_13/0.96)_90%)]" />

        <header className="relative flex items-center justify-between px-5 pt-4">
          <Logo />
          <Link href="/login" className="rounded-full bg-white/15 backdrop-blur px-4 py-2 text-sm font-medium">Inloggen</Link>
        </header>

        <div className="relative mt-auto px-5 pt-6 pb-8">
          <div style={delay(2)} className="rise ml-auto mb-5 flex w-fit items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-5 text-[#16110d] shadow-2xl">
            <MatchScore score={96} size={52} />
            <span>
              <span className="block text-sm font-semibold leading-tight">UX Designer</span>
              <span className="block text-xs text-gray-500">€3.800 – €5.000 · voorbeeld</span>
            </span>
          </div>

          <h1 style={delay(3)} className="rise text-[40px] font-semibold leading-[1.02] tracking-tight">Zie waar je gaat werken. Vóór je solliciteert.</h1>
          <p style={delay(4)} className="rise mt-3 text-[15px] text-white/80">Video’s van echte werkplekken, een eerlijke match en antwoord binnen 72 uur.</p>

          <div style={delay(5)} className="rise mt-5 space-y-2.5">
            <Link href="/onboarding?role=candidate" className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-4 font-semibold text-[#16110d] transition-transform active:scale-95">
              Ik zoek werk <Icon name="arrow" />
            </Link>
            <Link href="/onboarding?role=company" className="flex w-full items-center justify-center rounded-full border border-white/40 bg-white/5 py-4 font-medium backdrop-blur transition-transform active:scale-95">
              Ik zoek personeel
            </Link>
          </div>
          <p style={delay(6)} className="rise mt-3 text-center text-xs text-white/60">Voor werkzoekenden altijd gratis</p>
        </div>
      </section>

      <section className="px-5 py-12">
        <h2 className="text-[28px] font-semibold leading-tight tracking-tight">Zo werkt het</h2>
        <ol className="mt-6 space-y-6">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#ff5a43] to-[#a48cf0] text-white font-semibold flex items-center justify-center">{i + 1}</span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm leading-relaxed text-gray-500">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-gray-50 px-5 py-12">
        <h2 className="text-[28px] font-semibold leading-tight tracking-tight">Solliciteren zonder zwart gat</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3">
          {PROMISES.map(([icon, title, text]) => (
            <li key={title} className="card !rounded-3xl p-4">
              <Icon name={icon} className="w-6 h-6 text-green-500" />
              <span className="mt-3 block text-sm font-semibold leading-snug">{title}</span>
              <span className="mt-1 block text-xs leading-relaxed text-gray-500">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 py-12">
        <div className="overflow-hidden rounded-[32px] bg-[#16110d] text-white">
          <HeroVideo name="staalbouw" className="h-48 w-full object-cover" />
          <div className="p-6">
            <h2 className="text-2xl font-semibold leading-tight">Laat je werkvloer het werk doen</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              {EMPLOYERS.map(line => (
                <li key={line} className="flex gap-2.5">
                  <Icon name="spark" className="mt-0.5 w-4 h-4 shrink-0 text-green-500" fill />
                  {line}
                </li>
              ))}
            </ul>
            <Link href="/onboarding?role=company" className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3.5 font-semibold text-[#16110d]">
              Plaats je eerste video <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </section>

      {/* pb-12 keeps the last line clear of the phone's home bar */}
      <footer className="border-t px-5 pt-8 pb-12 text-center space-y-4">
        <Link href="/onboarding" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#16110d] py-4 font-medium text-white">
          Aan de slag <Icon name="arrow" />
        </Link>
        {DEMO && <DemoEntry />}
        <p className="text-xs text-gray-400">Een Funnelbricks product · <Link href="/privacy" className="underline">Privacy</Link></p>
      </footer>
    </main>
  );
}
