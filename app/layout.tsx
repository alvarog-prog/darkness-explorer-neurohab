import type { Metadata } from "next";
import Script from "next/script";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Darkness Explorer — Neuro Rehab",
  description: "Juego de rehabilitación neuromotora post-ictus basado en eye-tracking",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body>
        <Script
          src="https://cdn.jsdelivr.net/npm/webgazer@2.1.0/dist/webgazer.min.js"
          strategy="afterInteractive"
        />
        {children}
      </body>
    </html>
  );
}
