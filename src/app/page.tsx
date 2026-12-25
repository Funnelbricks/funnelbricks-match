import Link from "next/link";
import DemoEntry from "@/components/DemoEntry";
import { DEMO } from "@/lib/supabase/client";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.svg`} alt="" className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-4xl font-bold tracking-tight">Funnelbricks</h1>
          <p className="mt-3 text-lg text-gray-600">Swipe. Match. Word aangenomen.</p>
        </div>

        {DEMO ? (
          <DemoEntry />
        ) : (
          <div className="space-y-3">
            <Link href="/login" className="block w-full bg-black text-white py-3 rounded-xl font-medium hover:bg-gray-800 transition">
              Inloggen
            </Link>
            <Link href="/register" className="block w-full border border-gray-300 py-3 rounded-xl font-medium hover:bg-gray-50 transition">
              Account aanmaken
            </Link>
          </div>
        )}

        <p className="text-sm text-gray-500">Voor bedrijven en kandidaten</p>
      </div>
    </main>
  );
}
