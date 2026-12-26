import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VELORA | Architectural Interior Design Studio",
  description:
    "An architectural interior design studio crafting timeless residences, spatial sanctuaries, and bespoke architectural environments across Zurich, Milan, and New York.",
  keywords: [
    "luxury interior design studio",
    "futuristic architectural interiors",
    "spatial architecture",
    "bespoke residences",
    "minimalist luxury architecture",
  ],
  openGraph: {
    title: "VELORA | Architectural Interior Design Studio",
    description:
      "We design timeless interiors that blend architectural stillness, materiality, and human comfort.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0908",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} dark scroll-smooth`}
    >
      <body className="min-h-screen bg-obsidian text-ivory font-sans antialiased selection:bg-champagne/25 selection:text-ivory overflow-x-clip">
        <a
          href="#main-content"
          className="visually-hidden fixed top-4 left-4 z-[200] rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-obsidian shadow-lg"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
