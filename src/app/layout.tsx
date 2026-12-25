import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import { DEMO } from "@/lib/supabase/client";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "Funnelbricks",
  description: "Swipe. Match. Word aangenomen.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.json`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={manrope.variable}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        {DEMO && (
          <Link href="/" className="fixed top-0 left-1/2 -translate-x-1/2 z-50 rounded-b-lg bg-orange-500 px-3 text-[11px] text-white whitespace-nowrap">
            Demo · wissel van rol
          </Link>
        )}
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
