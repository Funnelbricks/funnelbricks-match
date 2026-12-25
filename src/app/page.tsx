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
  ["spark", "Matchscore met uitleg", "Je ziet waarom iets past"],
  ["heart", "Swipen in plaats van brieven", "Reageren kost een paar seconden"],
  ["chat", "Direct in gesprek", "Na een match chat je meteen"],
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
        <div className="relative h-60 p-3">
          <span className="burst inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs text-green-600" style={{ animationDelay: "1.9s" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> Match · 99%
          </span>
        </div>
        <WavePanel className="relative">
          <h1 className="text-center text-[26px] leading-tight">Werk dat echt<br />bij je past.</h1>
          <p className="text-center text-xs text-white/85 mt-2">Workstr matcht werkzoekers en bedrijven op skills, niet op brieven.</p>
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
      </div>
    </main>
  );
}
