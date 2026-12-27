import Link from "next/link";
import DemoEntry from "@/components/DemoEntry";
import HeroVideo from "@/components/HeroVideo";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import MatchScore from "@/components/MatchScore";
import Splash from "@/components/Splash";
import { DEMO } from "@/lib/supabase/client";

const delay = (step: number) => ({ "--step": step }) as React.CSSProperties;

export default function Home() {
  return (
    <main className="max-w-lg mx-auto bg-white">
      <Splash />

      {/* Hero: the product itself, a workplace on video */}
      <section className="relative h-dvh min-h-[560px] flex flex-col overflow-hidden bg-[#16110d] text-white">
        <HeroVideo name="team" className="absolute inset-0 w-full h-full object-cover" />
        <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(22_17_13/0.6)_0%,rgb(22_17_13/0.05)_28%,rgb(22_17_13/0.55)_52%,rgb(22_17_13/0.96)_90%)]" />

        <header className="relative flex items-center justify-between px-5 pt-4">
          <Logo />
          <Link href="/login" className="rounded-full bg-white/15 backdrop-blur px-4 py-2 text-sm font-medium">Inloggen</Link>
        </header>

        <div className="relative mt-auto px-5 pt-6 pb-6">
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
          <div style={delay(6)} className="rise mt-3 space-y-1 text-center text-xs text-white/60 [&_p]:!text-xs [&_p]:!text-white/60 [&_button]:!text-white">
            {DEMO && <DemoEntry />}
            <p>Gratis voor werkzoekenden · Een Funnelbricks product · <Link href="/privacy" className="underline">Privacy</Link></p>
          </div>
        </div>
      </section>

    </main>
  );
}
