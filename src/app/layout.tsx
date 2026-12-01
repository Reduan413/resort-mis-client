import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";

// Headings: an elegant serif
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

// Body text: a clean geometric sans
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nila Coral Resort — Saint Martin's Island, Bangladesh",
  description:
    "A small beachfront resort on Saint Martin's Island (Narikel Jinjira), Bangladesh's only coral island. Book sea-view rooms, beach cottages and suites online.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable} antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
};

export default RootLayout;
