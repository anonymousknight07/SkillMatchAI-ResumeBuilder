import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  Inter,
  Nunito,
  Plus_Jakarta_Sans,
  Source_Serif_4,
} from "next/font/google";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "@/components/ui/toaster";
import { ClerkProvider } from "@clerk/nextjs";
import Providers from "@/components/common/ProgressBarProvider";
import CommandMenu from "@/components/command/CommandMenu";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const accent = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["italic", "normal"],
  variable: "--font-accent",
});
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif" });
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "SkillMatch — Resumes built for the job you want",
  description:
    "Build ATS-ready resumes with free, open-source AI: job-match scoring, bullet enhancer, cover letters, interview prep and beautiful templates.",
  icons: {
    icon: "/icons/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      afterSignOutUrl="/"
      appearance={{
        variables: {
          colorPrimary: "#1a1a19",
          colorBackground: "#ffffff",
          colorText: "#1a1a19",
          colorTextSecondary: "#7d776d",
          colorInputBackground: "#f7f6f3",
          borderRadius: "0.75rem",
          fontFamily: "var(--font-geist-sans)",
        },
        // The page shows its own logo above the card.
        elements: { logoBox: { display: "none" } },
        layout: {
          socialButtonsPlacement: "bottom",
        },
      }}
    >
      <html lang="en">
        <body className={`${GeistSans.variable} ${GeistMono.variable} ${inter.variable} ${sans.variable} ${accent.variable} ${nunito.variable} ${serif.variable} ${mono.variable} font-display bg-cream text-slate-900 antialiased`}>
          <Providers>
            {children}
            <CommandMenu />
          </Providers>
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
