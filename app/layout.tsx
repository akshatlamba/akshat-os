import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Inter,
  Playfair_Display,
  Raleway,
  Spline_Sans_Mono,
} from "next/font/google";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const raleway = Raleway({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AKSHAT OS",
    template: "%s | AKSHAT OS",
  },
  description:
    "Personal life management and accountability operating system for engineering, academics, fitness, finance, and daily execution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${playfairDisplay.variable} ${raleway.variable} ${splineSansMono.variable} ${inter.variable}`}
    >
      <body>
        <div className="app-background" aria-hidden="true" />

        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
