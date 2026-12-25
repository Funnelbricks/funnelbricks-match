import Link from "next/link";
import DemoEntry from "@/components/DemoEntry";
import Logo from "@/components/Logo";
import Wave, { Dial } from "@/components/Wave";
import { DEMO } from "@/lib/supabase/client";

const delay = (step: number) => ({ "--step": step }) as React.CSSProperties;

export default function Home() {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-5">
        <div className="burst">
          <Logo size="w-14 h-14" text="text-4xl" />
        </div>
        <Wave top={<div className="pt-8 pb-1"><Dial value="99%" label="jouw beste match" /></div>}>
          <h1 className="text-3xl font-medium tracking-tight">Swipe. Match.<br />Word aangenomen.</h1>
        </Wave>

        <Link href="/onboarding" style={delay(4)} className="rise block w-full bg-black text-white py-4 rounded-full font-medium transition-transform active:scale-95">
          Aan de slag
        </Link>
        <Link href="/login" style={delay(5)} className="rise card block w-full !rounded-full py-4 font-medium transition-transform active:scale-95">
          Ik heb al een account
        </Link>
        {DEMO && <DemoEntry />}
      </div>
    </main>
  );
}
