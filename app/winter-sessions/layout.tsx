import type { Metadata } from "next";

const TITLE = "Winter Sessions: Grades 11 & 12 Open Training";
const DESCRIPTION =
  "Open basketball training for Grades 11 and 12 on every day of winter break (Dec 21–23 and Dec 28–30, 1:30–3:30 PM) at The Hoop in Richmond. Drop in for $65 a session.";

export const metadata: Metadata = {
  title: `${TITLE} | LTS Elite Prep`,
  description: DESCRIPTION,
  alternates: { canonical: "/winter-sessions" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/winter-sessions", siteName: "LTS Elite Prep", type: "website", locale: "en_CA" },
};

export default function WinterSessionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
