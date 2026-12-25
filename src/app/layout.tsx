import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import PhoneFrame from "@/components/PhoneFrame";
import { DEMO } from "@/lib/supabase/client";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Workstr",
  description: "Swipe. Match. Word aangenomen.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.json`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={geist.variable}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        <PhoneFrame>
        {DEMO && (
          <Link href="/" className="fixed top-0 left-1/2 -translate-x-1/2 z-50 rounded-b-lg bg-gray-800 px-3 text-[11px] text-white whitespace-nowrap">
            Demo · wissel van rol
          </Link>
        )}
        {children}
        <BottomNav />
        </PhoneFrame>
      </body>
    </html>
  );
}
