import type { Metadata } from "next";
import { JetBrains_Mono, Outfit, Plus_Jakarta_Sans, Shippori_Mincho } from "next/font/google";
import { JapaneseBackdrop } from "@/components/JapaneseBackdrop";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const shippori = Shippori_Mincho({
  variable: "--font-jp",
  weight: ["700"],
  display: "swap",
  preload: false,
});

const APP_TITLE = "Rotom — Teach, Don't Tell";
const APP_DESCRIPTION =
  "Socratic AI learning companion grounded in the Binary Search Concept Card with guided trace input, interactive replay, editable Pomodoro focus tools, and server-enforced turn limits.";

export const metadata: Metadata = {
  title: APP_TITLE,
  description: APP_DESCRIPTION,
  openGraph: {
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${plusJakarta.variable} ${outfit.variable} ${jetbrainsMono.variable} ${shippori.variable}`}
      suppressHydrationWarning
    >
      <body>
        <JapaneseBackdrop />
        {children}
      </body>
    </html>
  );
}
