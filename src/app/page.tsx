import MatchScore from '@/components/MatchScore'
import Link from "next/link";
import DemoEntry from "@/components/DemoEntry";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import Splash from "@/components/Splash";
import { WavePanel } from "@/components/Wave";
import { DEMO } from "@/lib/supabase/client";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const delay = (step: number) => ({ "--step": step }) as React.CSSProperties;
const POINTS = [
  ["spark", "Eerlijke matchscore", "Je ziet ook waarom iets niet past"],
  ["heart", "Altijd antwoord", "Bedrijven reageren binnen 72 uur"],
  ["chat", "Anoniem tot het klikt", "Je naam pas na een wederzijdse ja"],
] as const;

export default function Home() {
  return (
    <main className="max-w-lg mx-auto min-h-dvh flex flex-col px-5 pt-3 pb-6">
      <Splash />
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/login" className="rounded-full bg-white shadow-sm px-4 py-2 text-sm font-medium">Inloggen</Link>
      </header>

      <div style={delay(1)} className="rise relative mt-4 overflow-hidden rounded-[24px] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${BASE}/photos/p1.jpg`} alt="Twee collega's geven elkaar een high five" className="absolute inset-0 w-full h-full object-cover object-top" />
        <div className="relative h-60 p-4">
          <MatchScore score={99} size={128} className="w-fit" />
        </div>
        <WavePanel className="relative">
          <h1 className="text-center text-[26px] leading-tight">Werk dat echt<br />bij je past.</h1>
          <p className="text-center text-xs text-white/85 mt-2">Scroll door echte werkvloeren en reageer met één tik.</p>
        </WavePanel>
      </div>

      <ul className="mt-4 space-y-2">
        {POINTS.map(([icon, title, text], i) => (
          <li key={title} style={delay(i + 3)} className="rise card !rounded-2xl p-3 flex items-center gap-3">
            <span className="w-9 h-9 shrink-0 rounded-xl bg-green-500 text-white flex items-center justify-center"><Icon name={icon} className="w-4 h-4" fill={icon !== "chat"} /></span>
            <span>
              <span className="block text-sm">{title}</span>
              <span className="block text-xs text-gray-500">{text}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-5 text-center space-y-3">
        <Link href="/onboarding" style={delay(6)} className="rise flex w-full items-center justify-center gap-2 bg-[#16110d] text-white py-4 rounded-full font-medium transition-transform active:scale-95">
          Aan de slag <Icon name="arrow" />
        </Link>
        {DEMO && <DemoEntry />}
        <p className="text-xs text-gray-400">Een Funnelbricks product · <Link href="/privacy" className="underline">Privacy</Link></p>
      </div>
    </main>
  );
}
