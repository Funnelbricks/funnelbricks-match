import Link from "next/link";
import DemoEntry from "@/components/DemoEntry";
import Logo from "@/components/Logo";
import Wave, { Dial } from "@/components/Wave";
import { DEMO } from "@/lib/supabase/client";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6">
        <Logo size="w-14 h-14" text="text-4xl" />
        <Wave top={<div className="pt-8 pb-1"><Dial value="99%" label="jouw beste match" /></div>}>
          <h1 className="text-3xl font-medium tracking-tight">Swipe. Match.<br />Word aangenomen.</h1>
        </Wave>

        {DEMO ? (
          <DemoEntry />
        ) : (
          <div className="space-y-3">
            <Link href="/login" className="block w-full bg-black text-white py-3 rounded-full font-medium hover:bg-gray-800 transition">
              Inloggen
            </Link>
            <Link href="/register" className="block w-full border border-gray-300 py-3 rounded-full font-medium hover:bg-gray-50 transition">
              Account aanmaken
            </Link>
          </div>
        )}

        <p className="text-sm text-gray-500">Voor bedrijven en kandidaten</p>
      </div>
    </main>
  );
}
