import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Appearance from "@/components/Appearance";
import BottomNav from "@/components/BottomNav";
import DemoBanner from "@/components/DemoBanner";
import PhoneFrame from "@/components/PhoneFrame";
import { DEMO } from "@/lib/supabase/client";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Workstr",
  description: "Scroll. Zie de werkvloer. Word aangenomen.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.json`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={geist.variable}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        <Appearance />
        <PhoneFrame>
        {DEMO && <DemoBanner />}
        {children}
        <BottomNav />
        </PhoneFrame>
      </body>
    </html>
  );
}
