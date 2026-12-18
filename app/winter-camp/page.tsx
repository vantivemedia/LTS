import type { Metadata } from "next";
import { Archivo, DM_Mono, Instrument_Sans } from "next/font/google";
import WinterCampClient from "./WinterCampClient";

// Extra-condensed grotesk for headlines, a mono for stamps and labels, and a warm grotesk for reading.
const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--wc-display", display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--wc-mono", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--wc-body", display: "swap" });

const TITLE = "The Next Rep: Winter Performance Camps";
const DESCRIPTION =
  "Basketball skill development plus strength and conditioning every day. Two sessions: Dec 21–23 and Dec 28–30 at The Hoop Vancouver. Grades 4–10 (Winter Sessions for Grades 11 & 12 offered separately). 16 athletes per age group, per day.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ltseliteprep.ca"),
  title: `${TITLE} | LTS Elite Prep`,
  description: DESCRIPTION,
  alternates: { canonical: "/winter-camp" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/winter-camp",
    siteName: "LTS Elite Prep",
    type: "website",
    locale: "en_CA",
    images: [{ url: "/images/winter-camp-og-2.jpg", width: 1200, height: 630, alt: "The Next Rep: Winter Performance Camps. Two sessions: Dec 21–23 and Dec 28–30." }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/images/winter-camp-og-2.jpg"],
  },
};

export default function WinterCampPage() {
  return (
    <div className={`${display.variable} ${mono.variable} ${body.variable}`}>
      <WinterCampClient />
    </div>
  );
}
