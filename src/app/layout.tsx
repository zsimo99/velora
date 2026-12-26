import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VELORA | Architectural Interiors & Living Sanctuaries",
  description:
    "Monolithic stone, smoked walnut, and calibrated twilight light. An architectural interior design atelier crafting private residences across Zurich, Milan, and New York.",
  keywords: [
    "luxury architectural interiors",
    "bespoke residential architecture",
    "minimalist stone interiors",
    "Zurich Milan New York interior studio",
    "spatial choreography",
  ],
  openGraph: {
    title: "VELORA | Architectural Interiors & Living Sanctuaries",
    description:
      "Spaces shaped by quiet light — monolithic stone, smoked timber, and calibrated dusk architecture.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#090807",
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
      className={`${instrumentSerif.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable} dark scroll-smooth`}
    >
      <body className="min-h-screen bg-obsidian text-ivory font-sans antialiased selection:bg-champagne/30 selection:text-ivory overflow-x-clip">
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
