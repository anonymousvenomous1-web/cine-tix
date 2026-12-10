import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Cine-Tix | Omnichannel Cinema Ticketing & Box Office Cloud",
  description:
    "Unified Next.js 16 + PostgreSQL cloud hub powering Cine-Tix Android Mobile, Windows WPF Box Office POS, and real-time seat orchestration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full bg-[#0B0B0F] text-white font-sans selection:bg-[#E50914] selection:text-white">
        {children}
      </body>
    </html>
  );
}
