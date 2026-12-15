import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import WinterCampClient from "./WinterCampClient";

// Warm italic serif for the tagline and sign-off; everything else uses the site fonts.
const fraunces = Fraunces({ subsets: ["latin"], style: ["italic"], weight: ["400", "600"], variable: "--font-fraunces", display: "swap" });

const TITLE = "The Next Rep: Winter Performance Camps";
const DESCRIPTION =
  "Basketball skill development plus strength and conditioning in every two-hour session. Christmas Camp Dec 21–23 and New Year’s Camp Dec 27–29 at The Hoop Vancouver. Grades 4–12. 16 athletes per age group, per day.";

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
    images: [{ url: "/images/winter-camp-og.jpg", width: 1200, height: 630, alt: "The Next Rep: Winter Performance Camps. Christmas Camp Dec 21–23, New Year’s Camp Dec 27–29." }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/images/winter-camp-og.jpg"],
  },
};

export default function WinterCampPage() {
  return (
    <div className={fraunces.variable}>
      <WinterCampClient />
    </div>
  );
}
