"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { trackEvent, getSessionId, getAttribution } from "@/lib/analytics";
import {
  ALL_DAYS, CAMPS, GROUPS, PACKAGES, TRAINING_11_12, WINTER_ADDRESS, WINTER_CAPACITY, WINTER_LOCATION, WINTER_MAP_URL,
  groupForGrade, isTrainingGrade, money, packageById, withPercentOff, type PackageId,
} from "@/lib/winter-camp";

// A printed game-day program: warm paper, ink, brick red, evergreen, and one frosty blue for the photo.
const PAPER = "#efe8da";
const INK = "#15120f";
const RED = "#c7301f";
const GREEN = "#123f31";
const ICE = "#bcd3d8";

const D = { fontFamily: "var(--wc-display), Impact, sans-serif", fontStretch: "62%", textTransform: "uppercase" } as const;
const M = { fontFamily: "var(--wc-mono), ui-monospace, monospace", textTransform: "uppercase", letterSpacing: "0.14em" } as const;

const GRADES = [4, 5, 6, 7, 8, 9, 10];
const TRAINING_GRADES = [11, 12];

// Real athlete feedback and numbers already used on the LTS homepage.
const PROOF = [
  { quote: "Improved not just strict bag and skill work but both off ball movement and passing. Being able to read defenses while playing through contact.", author: "Andres Garcia", role: "UPREP Canada / Western University" },
  { quote: "Very high level skills training. \u2026 Conditioning at LTS has also been a key part of growth.", author: "Vincent Velasquez", role: "Vancouver College / University of the Fraser Valley" },
];

const FAQ: { q: string; a: React.ReactNode }[] = [
  { q: "How does payment work?", a: <>Reserve your spot online, then send an e-transfer to <strong>info@ltseliteprep.ca</strong> within 48 hours to confirm it. There is nothing to pay on this page and no card is needed.</> },
  { q: "Which group is my athlete in?", a: <>Groups are set by grade. Grades 4–7 train 9:00–11:00 AM and Grades 8–10 train 11:00 AM–1:00 PM. Pick the grade in the form and it shows the time.</> },
  { q: "What is included?", a: <>Every camp day is split half and half: basketball skill development led by Coach Paolo Labrador and guest coaches, and age-specific strength and conditioning led by Devin Thandi and guest coaches. It also includes dynamic warm-ups, competitive drills and athlete development education.</> },
  { q: "How big are the groups?", a: <>Registration is limited to {WINTER_CAPACITY} athletes per age group, per day, so athletes get small-group instruction and individualized feedback.</> },
  { q: "Where is it?", a: <>{WINTER_LOCATION}, {WINTER_ADDRESS}. <a href={WINTER_MAP_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">Open in Maps</a></> },
  { q: "My athlete is in Grade 11 or 12.", a: <>Grades 11 and 12 have open training, separate from the camp, {TRAINING_11_12.time} on every camp day. It&rsquo;s ${TRAINING_11_12.price} a day: choose Grade 11 or 12 in the <a href="#register" className="font-semibold underline underline-offset-4">form</a> and pick your days.</> },
  { q: "Need to change something?", a: <>Email <a href="mailto:info@ltseliteprep.ca" className="font-semibold underline underline-offset-4">info@ltseliteprep.ca</a> or see our <Link href="/policies" className="font-semibold underline underline-offset-4">policies</Link>.</> },
];

const FIELD =
  "w-full bg-transparent border-0 border-b-2 rounded-none px-0 py-2.5 text-lg font-medium outline-none transition-colors placeholder:opacity-40";
const fieldStyle = { borderColor: "rgba(21,18,15,0.35)", color: INK } as const;

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-[11px] mb-1" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>
      {children}
    </label>
  );
}

type Counts = Record<string, Record<string, number>>;
type Done = { athlete: string; email: string; price: number; kind: string; pkg: string; days: string[]; group: { grades: string; time: string } };

export default function WinterCampClient() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [grade, setGrade] = useState("");
  const [packageId, setPackageId] = useState<PackageId | "">("");
  const [pickedDay, setPickedDay] = useState(""); // single-day: a day id
  const [pickedCamp, setPickedCamp] = useState(""); // three-day: "session-1" | "session-2"
  const [trainingDays, setTrainingDays] = useState<string[]>([]); // Grades 11 & 12: any of the six days
  const [codeInput, setCodeInput] = useState("");
  const [applied, setApplied] = useState<{ code: string; percent: number; note?: string } | null>(null);
  const [codeError, setCodeError] = useState("");
  const [checkingCode, setCheckingCode] = useState(false);
  const [athleteName, setAthleteName] = useState("");
  const [school, setSchool] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [showBar, setShowBar] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLElement>(null);
  const startedRef = useRef(false);

  async function loadCounts() {
    try {
      const d = await (await fetch("/api/winter-camp", { cache: "no-store" })).json();
      if (d?.counts) setCounts(d.counts);
    } catch {
      /* the page still works without live counts */
    }
  }
  useEffect(() => { loadCounts(); }, []);

  // Sticky mobile register bar: only between the hero and the form.
  useEffect(() => {
    let heroOut = false;
    let formIn = false;
    const update = () => setShowBar(heroOut && !formIn);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === heroRef.current) heroOut = !e.isIntersecting;
        if (e.target === formRef.current) formIn = e.isIntersecting;
      }
      update();
    }, { rootMargin: "0px 0px -35% 0px" });
    if (heroRef.current) io.observe(heroRef.current);
    if (formRef.current) io.observe(formRef.current);
    return () => io.disconnect();
  }, []);

  const gradeNum = parseInt(grade, 10);
  const training = isTrainingGrade(gradeNum);
  const group = training ? TRAINING_11_12 : Number.isFinite(gradeNum) ? groupForGrade(gradeNum) : null;
  const pkg = !training && packageId ? packageById(packageId) : undefined;

  const selectedDayIds = useMemo(() => {
    if (training) return trainingDays;
    if (packageId === "all-access") return ALL_DAYS.map((d) => d.id);
    if (packageId === "single-day") return pickedDay ? [pickedDay] : [];
    if (packageId === "three-day") return CAMPS.find((c) => c.id === pickedCamp)?.days.map((d) => d.id) || [];
    return [];
  }, [training, trainingDays, packageId, pickedDay, pickedCamp]);

  const left = (dayId: string): number | null =>
    group && counts ? Math.max(0, WINTER_CAPACITY - (counts[String(group.id)]?.[dayId] ?? 0)) : null;
  const fullSelected = selectedDayIds.filter((id) => left(id) === 0);
  const daysReady = packageId === "all-access" || (packageId === "single-day" && !!pickedDay) || (packageId === "three-day" && !!pickedCamp);
  const canSubmit = !!group && fullSelected.length === 0 && (training ? trainingDays.length > 0 : !!pkg && daysReady);
  // What they pay, before and after a discount code.
  const basePrice = training ? TRAINING_11_12.price * trainingDays.length : pkg?.price ?? 0;
  const total = applied ? withPercentOff(basePrice, applied.percent) : basePrice;

  function toggleTrainingDay(id: string) {
    setTrainingDays((days) => (days.includes(id) ? days.filter((d) => d !== id) : [...days, id]));
    setError("");
  }

  async function applyCode() {
    if (!codeInput.trim()) return;
    setCheckingCode(true);
    setCodeError("");
    try {
      const res = await fetch("/api/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeInput, product: "winter-camp" }),
      });
      const d = await res.json();
      if (!d.valid) {
        setApplied(null);
        setCodeError(d.error || "That code isn't valid");
        return;
      }
      setApplied({ code: d.code, percent: d.percent, note: d.note });
      setCodeInput(d.code);
    } catch {
      setCodeError("Couldn't check that code. Please try again.");
    } finally {
      setCheckingCode(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || !group) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/winter-camp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          athleteName, grade, school, parentName, parentEmail, parentPhone, website,
          packageId: training ? "" : packageId,
          discountCode: codeInput.trim(),
          days: training ? trainingDays : packageId === "single-day" ? [pickedDay] : packageId === "three-day" ? CAMPS.find((c) => c.id === pickedCamp)?.days.map((d) => d.id) : [],
          sessionId: getSessionId(),
          attribution: getAttribution(),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        if (d.code === "DAY_FULL") loadCounts();
        throw new Error(d.error || "Registration failed");
      }
      trackEvent("button_click", "/winter-camp", "winter_camp_registered");
      setDone({ athlete: athleteName, email: parentEmail, price: d.price ?? total, kind: training ? "Open Training" : "Winter Camp", pkg: d.package ?? pkg?.name ?? TRAINING_11_12.name, days: d.days ?? [], group: d.group ?? { grades: group.grades, time: group.time } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please email info@ltseliteprep.ca");
    } finally {
      setLoading(false);
    }
  }

  const track = (label: string) => trackEvent("button_click", "/winter-camp", label);

  // Pricing-ticket and option buttons: preselect the package, then jump to the form.
  function choosePackage(id: PackageId, scroll = false) {
    if (training) setGrade("");
    setPackageId(id);
    setError("");
    track("winter_camp_pick_" + id);
    if (scroll) document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Only real scarcity: fewest spots left on any day for a group, shown once it is low.
  const minLeft = (gid: number): number | null =>
    counts ? Math.min(...ALL_DAYS.map((d) => Math.max(0, WINTER_CAPACITY - (counts[String(gid)]?.[d.id] ?? 0)))) : null;

  const root = { fontFamily: "var(--wc-body), system-ui, sans-serif", color: INK } as const;

  // ── Confirmation ──────────────────────────────────────────
  if (done) {
    return (
      <main className="wc-paper min-h-screen px-5 pt-32 pb-24" style={root}>
        <div className="max-w-2xl mx-auto">
          <p className="text-xs mb-4 flex items-center gap-2" style={{ ...M, color: RED }}><Check className="w-4 h-4" /> Registration received</p>
          <h1 className="leading-[0.85] text-[clamp(4.5rem,16vw,9rem)] mb-6" style={{ ...D, fontWeight: 900 }}>You&rsquo;re<br />in.</h1>
          <p className="text-lg mb-10 max-w-xl">
            {done.athlete}&rsquo;s spot is held. We&rsquo;ve emailed the details to <strong>{done.email}</strong>.
          </p>

          <div className="wc-ticket mb-6" style={{ background: GREEN, color: PAPER }}>
            <div className="p-7 sm:p-9">
              <p className="text-[11px] mb-3" style={{ ...M, opacity: 0.7 }}>{done.pkg}</p>
              <p className="text-3xl sm:text-4xl leading-none mb-2" style={{ ...D, fontWeight: 800 }}>{done.group.grades} · {done.group.time}</p>
              <p className="text-sm mb-5" style={{ opacity: 0.8 }}>{WINTER_LOCATION}, {WINTER_ADDRESS}</p>
              <div className="wc-perf mb-5" />
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-[15px]">
                {done.days.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </div>
          </div>

          <div className="p-6 sm:p-7 mb-10" style={{ border: `2px solid ${INK}` }}>
            <p className="text-[11px] mb-2" style={{ ...M, color: RED }}>To confirm your spot</p>
            <p className="text-lg leading-snug">
              E-transfer <strong>{money(done.price)}</strong> to <strong>info@ltseliteprep.ca</strong> within 48 hours. Note: &ldquo;{done.athlete}{" — "}{done.kind}&rdquo;.
            </p>
          </div>
          <Link href="/" className="font-semibold underline underline-offset-4">Back to home</Link>
        </div>
      </main>
    );
  }

  // ── Page ──────────────────────────────────────────────────

  return (
    <main className="overflow-x-clip" style={root}>
      {/* Hero: what / who / when / where / price / action, all on the first phone screen */}
      <section ref={heroRef} className="wc-paper relative pt-24 sm:pt-32 lg:pt-28 pb-14 sm:pb-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="wc-rise text-[11px] sm:text-xs flex flex-wrap gap-x-6 gap-y-1 mb-4 sm:mb-6" style={{ ...M, "--i": "0s" } as React.CSSProperties}>
            <span>The Next Rep</span>
            <span style={{ color: RED }}>Winter Break 2026</span>
          </p>

          <div className="relative grid lg:grid-cols-12 items-start">
            <h1 className="relative z-10 lg:col-span-9 leading-[0.8] text-[clamp(3.4rem,13vw,12.5rem)] lg:text-[clamp(5rem,9vw,8rem)]" style={{ ...D, fontWeight: 900, letterSpacing: "-0.01em" }}>
              <span className="wc-rise block" style={{ "--i": "0.05s" } as React.CSSProperties}>Winter</span>
              <span className="wc-rise block" style={{ "--i": "0.18s", color: RED } as React.CSSProperties}>Performance</span>
              <span className="wc-rise block" style={{ "--i": "0.31s" } as React.CSSProperties}>Camps</span>
            </h1>

            <div className="wc-rise relative z-10 mt-6 sm:mt-10 lg:mt-7 lg:col-span-6" style={{ "--i": "0.4s" } as React.CSSProperties}>
              <p className="text-xl sm:text-3xl font-semibold leading-tight mb-4">
                Basketball skills <span style={{ color: RED }}>+</span> strength training for Grades 4–10, over winter break.
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] sm:text-base font-semibold mb-6">
                <li>Dec 21–23 &amp; Dec 28–30</li>
                <li>Grades 4–10</li>
                <li>{WINTER_LOCATION}</li>
              </ul>
              <a
                href="#register"
                onClick={() => track("winter_camp_cta_top")}
                className="group flex sm:inline-flex w-full sm:w-auto items-center justify-center gap-3 px-9 py-4 text-white font-bold text-lg tracking-wide transition-transform hover:-translate-y-0.5"
                style={{ background: RED }}
              >
                Reserve my spot <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
              <p className="mt-3 text-sm sm:text-[15px]" style={{ color: "rgba(21,18,15,0.8)" }}>
                From <strong>$99</strong> a day. No payment today: pay by e-transfer within 48 hours.
              </p>
              <p className="mt-5 pt-4 border-t text-[11px]" style={{ ...M, borderColor: "rgba(21,18,15,0.25)" }}>
                200+ athletes trained · 4.9 rating · 5+ years
              </p>
            </div>

            <div className="wc-rise relative mt-10 lg:mt-0 lg:absolute lg:right-0 lg:top-2 lg:w-[30%] max-w-sm lg:max-w-none" style={{ "--i": "0.45s" } as React.CSSProperties}>
              <div className="relative aspect-[4/5] overflow-hidden" style={{ background: ICE }}>
                <Image
                  src="/images/winter-camp-hero-2.jpg"
                  alt="A coach talks with an athlete on the court at The Hoop"
                  fill
                  priority
                  sizes="(max-width: 1024px) 80vw, 400px"
                  className="object-cover"
                  style={{ objectPosition: "50% 50%", filter: "grayscale(1) contrast(1.15)", mixBlendMode: "multiply" }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What to expect */}
      <section className="py-14 sm:py-28" style={{ background: GREEN, color: PAPER }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-4 sm:mb-5" style={{ ...M, color: "#f3c1b6" }}>What to expect</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-4" style={{ ...D, fontWeight: 900 }}><span className="whitespace-nowrap">Every two-hour</span><br />camp day</h2>
          <p className="text-lg sm:text-xl max-w-2xl mb-8 sm:mb-12 font-semibold">
            This winter break, we&rsquo;re introducing an enhanced training experience that combines high-level basketball skill development with specialized strength and conditioning.
          </p>

          {/* A camp day split half and half */}
          <div className="grid grid-cols-2">
            <div className="p-4 sm:p-10" style={{ background: RED }}>
              <p className="leading-[0.8] text-[5.5rem] sm:text-[12rem]" style={{ ...D, fontWeight: 900 }}>&frac12;</p>
              <p className="text-[11px] mb-3" style={{ ...M, opacity: 0.85 }}>Of the day</p>
              <h3 className="text-2xl sm:text-4xl leading-none mb-2" style={{ ...D, fontWeight: 800 }}>Basketball skill development</h3>
              <p className="text-sm sm:text-base" style={{ opacity: 0.92 }}>Led by Coach Paolo Labrador and guest coaches.</p>
            </div>
            <div className="p-4 sm:p-10" style={{ background: PAPER, color: INK }}>
              <p className="leading-[0.8] text-[5.5rem] sm:text-[12rem]" style={{ ...D, fontWeight: 900 }}>&frac12;</p>
              <p className="text-[11px] mb-3" style={{ ...M, opacity: 0.6 }}>Of the day</p>
              <h3 className="text-2xl sm:text-4xl leading-none mb-2" style={{ ...D, fontWeight: 800 }}>Strength &amp; conditioning</h3>
              <p className="text-sm sm:text-base" style={{ opacity: 0.8 }}>Age-specific, led by Devin Thandi and guest coaches.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Dates */}
      <section id="dates" className="wc-paper py-14 sm:py-28 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-4 sm:mb-5" style={{ ...M, color: RED }}>Dates</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-8 sm:mb-16" style={{ ...D, fontWeight: 900 }}>Six days.<br />Two sessions.</h2>

          <div className="space-y-8 sm:space-y-14">
            {CAMPS.map((c, ci) => (
              <div key={c.id} className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-end">
                <div className="lg:col-span-4">
                  <h3 className="text-4xl sm:text-6xl leading-[0.9]" style={{ ...D, fontWeight: 800 }}>{c.name}</h3>
                  <p className="text-xs mt-2" style={{ ...M, color: ci ? GREEN : RED }}>{c.blurb}</p>
                </div>
                <div className="lg:col-span-8 grid grid-cols-3 gap-3 sm:gap-5">
                  {c.days.map((d, i) => (
                    <div
                      key={d.id}
                      className="wc-door p-3 sm:p-5 text-white"
                      style={{ background: ci ? GREEN : RED, transform: `rotate(${[-1.2, 0.8, -0.5][i]}deg)` }}
                    >
                      <p className="text-[10px] sm:text-xs flex justify-between" style={{ ...M, opacity: 0.85 }}><span>{d.weekday}</span><span>Dec</span></p>
                      <p className="leading-[0.85] text-[4.2rem] sm:text-[8rem] mt-1 sm:mt-3" style={{ ...D, fontWeight: 900 }}>{d.label.replace("Dec ", "")}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 sm:mt-28 grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10">
            <div className="lg:col-span-4">
              <p className="text-xs mb-4" style={{ ...M, color: RED }}>Daily schedule</p>
              <h3 className="leading-[0.88] text-5xl sm:text-7xl" style={{ ...D, fontWeight: 900 }}>Find your group</h3>
            </div>
            <div className="lg:col-span-8">
              {GROUPS.map((g) => (
                <div key={g.id} className="py-4 sm:py-6 border-t-2" style={{ borderColor: INK }}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-3">
                    <p className="text-5xl sm:text-6xl leading-none whitespace-nowrap" style={{ ...D, fontWeight: 800 }}>{g.grades}</p>
                    <span className="wc-leader hidden sm:block" aria-hidden="true" />
                    <p className="text-xl sm:text-3xl font-semibold whitespace-nowrap">{g.time}</p>
                  </div>
                  {(() => {
                    const ml = minLeft(g.id);
                    return ml !== null && ml <= 6 ? (
                      <p className="text-[11px] mt-2" style={{ ...M, color: RED }}>{ml === 0 ? "Full on some days" : `Only ${ml} spot${ml === 1 ? "" : "s"} left on some days`}</p>
                    ) : null;
                  })()}
                </div>
              ))}
              <div className="border-t-2 pt-5 sm:pt-6" style={{ borderColor: INK }}>
                <p className="text-[11px] mb-1" style={{ ...M, opacity: 0.6 }}>Location</p>
                <p className="text-xl sm:text-2xl font-semibold leading-snug">
                  {WINTER_LOCATION}, {WINTER_ADDRESS}{" "}
                  <a href={WINTER_MAP_URL} target="_blank" rel="noopener noreferrer" className="text-base underline underline-offset-4 ml-1" style={{ color: RED }}>Open in Maps</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Pricing */}
      <section id="pricing" className="wc-paper-dark py-14 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-4 sm:mb-5" style={{ ...M, color: RED }}>Registration &amp; pricing</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-8 sm:mb-14" style={{ ...D, fontWeight: 900 }}>Pick your<br />days</h2>

          <div className="grid md:grid-cols-3 gap-6 md:gap-5 items-start">
            {PACKAGES.map((p, i) => {
              const theme = p.best ? { bg: GREEN, fg: PAPER, btnBg: RED, btnFg: "#fff" } : i === 1 ? { bg: RED, fg: "#fff", btnBg: PAPER, btnFg: INK } : { bg: INK, fg: PAPER, btnBg: PAPER, btnFg: INK };
              const perDay = Math.round(p.price / p.count);
              const savings = p.count * 99 - p.price;
              return (
                <div key={p.id} className={`relative ${p.best ? "md:-translate-y-6" : ""}`}>
                  <div className="wc-ticket" style={{ background: theme.bg, color: theme.fg }}>
                    <div className="p-6 sm:p-8 pb-5 sm:pb-6">
                      <p className="text-[11px] mb-4 sm:mb-5" style={{ ...M, opacity: 0.75 }}>{p.days}</p>
                      <h3 className="text-3xl sm:text-4xl leading-[0.95] mb-4 sm:mb-6 md:min-h-[2.9em]" style={{ ...D, fontWeight: 800 }}>{p.name}</h3>
                      <p className="leading-[0.8] text-[5rem] sm:text-[7rem]" style={{ ...D, fontWeight: 900 }}><span className="text-3xl sm:text-4xl align-top mr-1">$</span>{p.price}</p>
                      <p className="mt-3 text-sm font-semibold" style={{ opacity: 0.9 }}>{p.count > 1 ? `$${perDay} a day` : "Pick any one day"}</p>
                    </div>
                    <div className="wc-perf mx-0" />
                    <div className="p-6 sm:p-8 pt-5">
                      <p className="text-sm leading-relaxed mb-4 sm:mb-5 md:min-h-[2.8rem]" style={{ opacity: 0.92 }}>
                        {p.count > 1 ? `Save $${savings} compared to ${p.count} single days. ` : ""}
                        {p.id === "three-day" ? "Session 1 or Session 2." : p.best ? "Every day of both sessions." : ""}
                      </p>
                      <button
                        type="button"
                        onClick={() => choosePackage(p.id, true)}
                        className="w-full py-3.5 font-bold tracking-wide transition-transform hover:-translate-y-0.5"
                        style={{ background: theme.btnBg, color: theme.btnFg }}
                      >
                        Reserve {p.name}
                      </button>
                    </div>
                  </div>
                  {p.best && (
                    <div className="absolute -top-5 -right-3 rotate-[8deg] px-4 py-2 text-white" style={{ background: RED }}>
                      <p className="text-2xl leading-none" style={{ ...D, fontWeight: 900 }}>Best value</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grades 11 & 12: training only, not part of the camp */}
      <section id="training" className="py-12 sm:py-28 scroll-mt-20" style={{ background: ICE }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs mb-3 sm:mb-5" style={{ ...M, color: RED }}>Separate from the camp</p>
            <h2 className="leading-[0.85] text-[clamp(3rem,9vw,7.5rem)] mb-4 sm:mb-6 whitespace-nowrap" style={{ ...D, fontWeight: 900 }}>{TRAINING_11_12.grades}</h2>
            <p className="text-xl sm:text-3xl font-semibold leading-tight max-w-xl">
              Open training for Grades 11 and 12. Drop in on any camp day. It is not part of the camp.
            </p>
          </div>
          <div className="lg:col-span-5">
            <p className="text-[11px] mb-1" style={{ ...M, opacity: 0.65 }}>Daily · same six days</p>
            <p className="leading-none text-4xl sm:text-5xl mb-2 whitespace-nowrap" style={{ ...D, fontWeight: 800 }}>{TRAINING_11_12.time}</p>
            <p className="text-xl font-semibold mb-5">${TRAINING_11_12.price} a day</p>
            <a href="#register" onClick={() => track("winter_camp_cta_training")} className="mb-6 flex sm:inline-flex items-center justify-center gap-2 px-8 py-4 font-bold text-white" style={{ background: RED }}>
              Drop in <ArrowRight className="w-5 h-5" />
            </a>
            <p className="text-[15px] leading-relaxed">
              {WINTER_LOCATION}, {WINTER_ADDRESS}. Questions? Email <a href="mailto:info@ltseliteprep.ca" className="font-semibold underline underline-offset-4">info@ltseliteprep.ca</a>.
            </p>
          </div>
        </div>
      </section>

      {/* Registration */}
      <section id="register" ref={formRef} className="py-20 sm:py-28 scroll-mt-16" style={{ background: INK, color: PAPER }}>
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-5" style={{ ...M, color: "#f3c1b6" }}>Register</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-4" style={{ ...D, fontWeight: 900 }}>Save your spot</h2>
          <p className="text-lg mb-10" style={{ opacity: 0.85 }}>Takes about a minute. <strong>No payment today.</strong> We hold your spot, then you pay by e-transfer within 48 hours.</p>

          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {PROOF.map((q, i) => (
              <figure key={q.author} className={`border-l-2 pl-5 ${i > 0 ? "hidden md:block" : ""}`} style={{ borderColor: RED }}>
                <blockquote className="text-lg leading-snug">&ldquo;{q.quote}&rdquo;</blockquote>
                <figcaption className="mt-3 text-[11px]" style={{ ...M, opacity: 0.7 }}>{q.author} · {q.role}</figcaption>
              </figure>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            onFocus={() => { if (!startedRef.current) { startedRef.current = true; track("winter_camp_form_start"); } }}
            className="wc-paper p-6 sm:p-10 space-y-10"
            style={{ color: INK }}
          >
            {/* 1 grade */}
            <div>
              <Label htmlFor="wc-grade">1 / Athlete&rsquo;s grade</Label>
              <select id="wc-grade" required value={grade} onChange={(e) => setGrade(e.target.value)} className={FIELD} style={fieldStyle}>
                <option value="">Select grade</option>
                <optgroup label="Camp">
                  {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
                </optgroup>
                <optgroup label="Open training">
                  {TRAINING_GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
                </optgroup>
              </select>
              <p className="mt-2 text-xs" style={{ opacity: 0.65 }}>
                Grades 4–10 join the camp. Grades 11 and 12 drop in for <a href="#training" className="underline">open training</a>.
              </p>
              {group && (
                <p className="mt-3 text-sm font-semibold flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{group.grades} · {group.time}</span>
                </p>
              )}
            </div>

            {/* 2 option */}
            <fieldset>
              <legend className="text-[11px] mb-3" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>2 / Choose your option</legend>
              {training && (
                <div className="px-4 py-4 border-2" style={{ background: INK, color: PAPER, borderColor: INK }}>
                  <span className="block font-semibold text-sm leading-tight">{TRAINING_11_12.name}</span>
                  <span className="block text-4xl leading-none mt-2" style={{ ...D, fontWeight: 900 }}>${TRAINING_11_12.price} <span className="text-xl">a day</span></span>
                </div>
              )}
              <div className={training ? "hidden" : "grid sm:grid-cols-3 gap-3"}>
                {PACKAGES.map((p) => {
                  const on = packageId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => choosePackage(p.id)}
                      className="text-left px-4 py-4 transition-colors border-2"
                      style={{ background: on ? INK : "transparent", color: on ? PAPER : INK, borderColor: INK }}
                    >
                      <span className="block font-semibold text-sm leading-tight">{p.name}</span>
                      <span className="block text-4xl leading-none mt-2" style={{ ...D, fontWeight: 900 }}>${p.price}</span>
                      {p.best && <span className="block text-[10px] mt-2" style={{ ...M, color: on ? "#f3c1b6" : RED }}>Best value</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* 3 days */}
            {!training && !packageId && (
              <div>
                <p className="text-[11px] mb-3" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>3 / Your days</p>
                <p className="text-sm" style={{ opacity: 0.7 }}>Choose an option above and your days show up here.</p>
              </div>
            )}
            {training && (
              <fieldset>
                <legend className="text-[11px] mb-3" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>3 / Choose your days (as many as you like)</legend>
                <div className="space-y-5">
                  {CAMPS.map((c) => (
                    <div key={c.id}>
                      <p className="text-xs font-semibold mb-2" style={{ opacity: 0.65 }}>{c.name}</p>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        {c.days.map((d) => {
                          const l = left(d.id);
                          const full = l === 0;
                          const on = trainingDays.includes(d.id);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              disabled={full}
                              aria-pressed={on}
                              onClick={() => toggleTrainingDay(d.id)}
                              className="py-3 text-center transition-colors border-2 disabled:opacity-35 disabled:cursor-not-allowed"
                              style={{ background: on ? INK : "transparent", color: on ? PAPER : INK, borderColor: INK }}
                            >
                              <span className="block text-[10px]" style={{ ...M, opacity: 0.7 }}>{d.weekday}</span>
                              <span className="block text-4xl leading-none" style={{ ...D, fontWeight: 900 }}>{d.label.replace("Dec ", "")}</span>
                              {l !== null && <span className="block text-[10px] mt-1" style={{ ...M, opacity: 0.75 }}>{full ? "Full" : `${l} left`}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {fullSelected.length > 0 && (
                  <p role="alert" className="mt-3 text-sm font-semibold" style={{ color: RED }}>
                    Open training is full on {fullSelected.map((id) => ALL_DAYS.find((d) => d.id === id)?.label).join(", ")}. Tap that day to remove it, or email info@ltseliteprep.ca for the waitlist.
                  </p>
                )}
              </fieldset>
            )}
            {!training && packageId && (
              <fieldset>
                <legend className="text-[11px] mb-3" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>
                  3 / {packageId === "single-day" ? "Choose your day" : packageId === "three-day" ? "Choose your session" : "Your days"}
                </legend>

                {packageId === "single-day" && (
                  <div className="space-y-5">
                    {CAMPS.map((c) => (
                      <div key={c.id}>
                        <p className="text-xs font-semibold mb-2" style={{ opacity: 0.65 }}>{c.name}</p>
                        <div className="grid grid-cols-3 gap-2 sm:gap-3">
                          {c.days.map((d) => {
                            const l = left(d.id);
                            const full = l === 0;
                            const on = pickedDay === d.id;
                            return (
                              <button
                                key={d.id}
                                type="button"
                                disabled={full}
                                aria-pressed={on}
                                onClick={() => { setPickedDay(d.id); setError(""); }}
                                className="py-3 text-center transition-colors border-2 disabled:opacity-35 disabled:cursor-not-allowed"
                                style={{ background: on ? INK : "transparent", color: on ? PAPER : INK, borderColor: INK }}
                              >
                                <span className="block text-[10px]" style={{ ...M, opacity: 0.7 }}>{d.weekday}</span>
                                <span className="block text-4xl leading-none" style={{ ...D, fontWeight: 900 }}>{d.label.replace("Dec ", "")}</span>
                                {group && l !== null && <span className="block text-[10px] mt-1" style={{ ...M, opacity: 0.75 }}>{full ? "Full" : `${l} left`}</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {packageId === "three-day" && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {CAMPS.map((c) => {
                      const on = pickedCamp === c.id;
                      const anyFull = c.days.some((d) => left(d.id) === 0);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={on}
                          disabled={anyFull}
                          onClick={() => { setPickedCamp(c.id); setError(""); }}
                          className="text-left px-4 py-4 transition-colors border-2 disabled:opacity-35 disabled:cursor-not-allowed"
                          style={{ background: on ? INK : "transparent", color: on ? PAPER : INK, borderColor: INK }}
                        >
                          <span className="block text-3xl leading-none" style={{ ...D, fontWeight: 800 }}>{c.name}</span>
                          <span className="block text-sm mt-1" style={{ opacity: 0.75 }}>{c.blurb}{anyFull ? " · Full" : ""}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {packageId === "all-access" && (
                  <div className="flex flex-wrap gap-2">
                    {ALL_DAYS.map((d) => (
                      <span key={d.id} className="px-3 py-2 text-sm font-semibold border-2" style={{ borderColor: left(d.id) === 0 ? RED : INK }}>
                        {d.weekday} {d.label}{left(d.id) === 0 ? " (full)" : ""}
                      </span>
                    ))}
                  </div>
                )}

                {fullSelected.length > 0 && (
                  <p role="alert" className="mt-3 text-sm font-semibold" style={{ color: RED }}>
                    {group?.grades} is full on {fullSelected.map((id) => ALL_DAYS.find((d) => d.id === id)?.label).join(", ")}. Choose another option, or email info@ltseliteprep.ca for the waitlist.
                  </p>
                )}
              </fieldset>
            )}

            {/* 4 details */}
            <div className="space-y-7">
              <p className="text-[11px]" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>4 / Your details</p>
              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-7">
                <div>
                  <Label htmlFor="wc-athlete">Athlete name</Label>
                  <input id="wc-athlete" required type="text" autoComplete="off" placeholder="Jordan Smith" value={athleteName} onChange={(e) => setAthleteName(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
                <div>
                  <Label htmlFor="wc-parent">Parent name</Label>
                  <input id="wc-parent" required type="text" autoComplete="name" placeholder="Michael Smith" value={parentName} onChange={(e) => setParentName(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
                <div>
                  <Label htmlFor="wc-email">Parent email (your confirmation goes here)</Label>
                  <input id="wc-email" required type="email" inputMode="email" autoComplete="email" placeholder="parent@example.com" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
                <div>
                  <Label htmlFor="wc-phone">Parent phone</Label>
                  <input id="wc-phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="604-000-0000" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
              </div>
              <div>
                <Label htmlFor="wc-school">School (optional)</Label>
                <input id="wc-school" type="text" autoComplete="off" placeholder="Richmond Secondary" value={school} onChange={(e) => setSchool(e.target.value)} className={FIELD} style={fieldStyle} />
              </div>
              {/* honeypot */}
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
            </div>

            {/* discount code */}
            <div>
              <Label htmlFor="wc-code">Discount code (optional)</Label>
              <div className="flex items-end gap-3">
                <input
                  id="wc-code"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={codeInput}
                  onChange={(e) => { setCodeInput(e.target.value); setApplied(null); setCodeError(""); setError(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCode(); } }}
                  className={FIELD + " uppercase"}
                  style={fieldStyle}
                />
                <button type="button" onClick={applyCode} disabled={!codeInput.trim() || checkingCode} className="shrink-0 px-6 py-3 font-bold border-2 disabled:opacity-40" style={{ borderColor: INK }}>
                  {checkingCode ? "Checking..." : "Apply"}
                </button>
              </div>
              <p role="status" className="mt-2 text-sm font-semibold" style={{ color: codeError ? RED : GREEN }}>
                {codeError || (applied ? `${applied.code} applied: ${applied.percent}% off${basePrice ? `. ${money(basePrice)} is now ${money(total)}.` : "."}` : "")}
              </p>
              {applied?.note && <p className="mt-1 text-xs" style={{ opacity: 0.7 }}>{applied.note}</p>}
            </div>

            {error && <p role="alert" className="px-4 py-3 text-sm font-semibold border-2" style={{ borderColor: RED, color: RED }}>{error}</p>}

            <div>
              <button
                type="submit"
                disabled={!canSubmit || loading}
                className="w-full inline-flex items-center justify-center gap-3 font-bold tracking-wide py-5 text-white transition-transform hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                style={{ background: RED }}
              >
                {loading ? "Reserving your spot..." : basePrice ? `Reserve my spot — ${money(total)}` : "Reserve my spot"}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
              {!canSubmit && !loading && (
                <p className="text-xs mt-3 text-center" style={{ opacity: 0.65 }}>
                  {!group ? "Choose a grade first." : training ? (trainingDays.length === 0 ? "Choose at least one day." : "") : !pkg ? "Choose an option." : !daysReady ? "Choose your day or session." : ""}
                </p>
              )}
              <p className="text-sm mt-4 text-center leading-relaxed font-semibold">
                No payment today. Pay by e-transfer within 48 hours to confirm.
              </p>
              <p className="text-xs mt-2 text-center leading-relaxed" style={{ opacity: 0.65 }}>
                We only use your details to run the camp. See our <Link href="/policies" className="underline">policies</Link>.
              </p>
            </div>
          </form>
        </div>
      </section>

      {/* FAQ: facts only */}
      <section className="wc-paper py-12 sm:py-24">
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-4" style={{ ...M, color: RED }}>Good to know</p>
          <h2 className="leading-[0.85] text-[clamp(3rem,9vw,6.5rem)] mb-6 sm:mb-10" style={{ ...D, fontWeight: 900 }}>Quick answers</h2>
          <div className="border-b-2" style={{ borderColor: INK }}>
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group border-t-2" style={{ borderColor: INK }}>
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 py-5 min-h-[56px] text-xl sm:text-2xl font-semibold">
                  <span>{q}</span>
                  <span aria-hidden="true" className="text-3xl leading-none transition-transform group-open:rotate-45">+</span>
                </summary>
                <div className="pb-6 text-[17px] leading-relaxed max-w-2xl" style={{ color: "rgba(21,18,15,0.85)" }}>{a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Sign-off */}
      <section className="wc-paper py-12 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-6 sm:gap-10">
          <p className="lg:col-span-8 leading-[0.85] text-[clamp(2.8rem,9.5vw,8rem)]" style={{ ...D, fontWeight: 900 }}>
            Develop the skill.<br /><span style={{ color: RED }}>Build the athlete.</span>
          </p>
          <div className="lg:col-span-4 lg:pt-4">
            <p className="hidden sm:block text-lg leading-relaxed mb-5" style={{ color: "rgba(21,18,15,0.82)" }}>
              Whether your athlete is looking to build confidence, improve their basketball skills or gain a competitive advantage heading into the new year, this is an opportunity to make the most of their winter break.
            </p>
            <p className="text-lg mb-5 sm:mb-8">We look forward to seeing everyone back on the court!</p>
            <p className="text-3xl leading-none" style={{ ...D, fontWeight: 800 }}>Paolo Labrador</p>
            <p className="text-[11px] mt-2" style={{ ...M, opacity: 0.65 }}>Founder &amp; Basketball Performance Coach</p>
            <a href="#register" onClick={() => track("winter_camp_cta_footer")} className="mt-8 hidden lg:inline-flex items-center justify-center gap-2 px-8 py-4 font-bold text-white" style={{ background: RED }}>
              Reserve my spot <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* Mobile register bar */}
      <div
        className={`fixed bottom-0 inset-x-0 z-40 lg:hidden px-4 py-3 transition-transform duration-300 ${showBar ? "translate-y-0" : "translate-y-full"}`}
        style={{ background: INK, borderTop: "1px solid rgba(239,232,218,0.2)" }}
      >
        <a href="#register" onClick={() => track("winter_camp_cta_bar")} className="flex items-center justify-center gap-2 w-full font-bold py-3.5 text-white" style={{ background: RED }}>
          Reserve my spot <ArrowRight className="w-5 h-5" />
        </a>
      </div>
    </main>
  );
}
