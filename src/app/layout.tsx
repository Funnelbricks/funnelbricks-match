import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/BottomNav";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "Funnelbricks",
  description: "Swipe. Match. Word aangenomen.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={manrope.variable}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
