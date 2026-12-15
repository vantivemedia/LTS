"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { trackEvent, getSessionId, getAttribution } from "@/lib/analytics";
import {
  ALL_DAYS, CAMPS, GROUPS, PACKAGES, WINTER_ADDRESS, WINTER_CAPACITY, WINTER_LOCATION, WINTER_MAP_URL,
  groupForGrade, packageById, type PackageId,
} from "@/lib/winter-camp";

// A printed game-day program: warm paper, ink, brick red, evergreen, and one frosty blue for the photo.
const PAPER = "#efe8da";
const INK = "#15120f";
const RED = "#c7301f";
const GREEN = "#123f31";
const ICE = "#bcd3d8";

const D = { fontFamily: "var(--wc-display), Impact, sans-serif", textTransform: "uppercase" } as const;
const M = { fontFamily: "var(--wc-mono), ui-monospace, monospace", textTransform: "uppercase", letterSpacing: "0.14em" } as const;

const GRADES = [4, 5, 6, 7, 8, 9, 10, 11, 12];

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
type Done = { athlete: string; email: string; price: number; pkg: string; days: string[]; group: { grades: string; time: string; training: boolean } };

export default function WinterCampClient() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [grade, setGrade] = useState("");
  const [packageId, setPackageId] = useState<PackageId | "">("");
  const [pickedDay, setPickedDay] = useState(""); // single-day: a day id
  const [pickedCamp, setPickedCamp] = useState(""); // three-day: "christmas" | "newyear"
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
  const group = Number.isFinite(gradeNum) ? groupForGrade(gradeNum) : null;
  const pkg = packageId ? packageById(packageId) : undefined;

  const selectedDayIds = useMemo(() => {
    if (packageId === "all-access") return ALL_DAYS.map((d) => d.id);
    if (packageId === "single-day") return pickedDay ? [pickedDay] : [];
    if (packageId === "three-day") return CAMPS.find((c) => c.id === pickedCamp)?.days.map((d) => d.id) || [];
    return [];
  }, [packageId, pickedDay, pickedCamp]);

  const left = (dayId: string): number | null =>
    group && counts ? Math.max(0, WINTER_CAPACITY - (counts[String(group.id)]?.[dayId] ?? 0)) : null;
  const fullSelected = selectedDayIds.filter((id) => left(id) === 0);
  const daysReady = packageId === "all-access" || (packageId === "single-day" && !!pickedDay) || (packageId === "three-day" && !!pickedCamp);
  const canSubmit = !!group && !!pkg && daysReady && fullSelected.length === 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || !pkg) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/winter-camp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          athleteName, grade, school, parentName, parentEmail, parentPhone, website,
          packageId,
          days: packageId === "single-day" ? [pickedDay] : packageId === "three-day" ? CAMPS.find((c) => c.id === pickedCamp)?.days.map((d) => d.id) : [],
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
      setDone({ athlete: athleteName, email: parentEmail, price: d.price ?? pkg.price, pkg: d.package ?? pkg.name, days: d.days ?? [], group: d.group ?? { grades: group!.grades, time: group!.time, training: group!.training } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please email info@ltseliteprep.ca");
    } finally {
      setLoading(false);
    }
  }

  const track = (label: string) => trackEvent("button_click", "/winter-camp", label);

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
              {done.group.training && <p className="text-[11px] mb-2" style={{ ...M, color: "#f3c1b6" }}>Training, not camp</p>}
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
              E-transfer <strong>${done.price}</strong> to <strong>info@ltseliteprep.ca</strong> within 48 hours. Note: &ldquo;{done.athlete} &mdash; Winter Camp&rdquo;.
            </p>
          </div>
          <Link href="/" className="font-semibold underline underline-offset-4">Back to home</Link>
        </div>
      </main>
    );
  }

  // ── Page ──────────────────────────────────────────────────
  const strip = ["Christmas Camp · Dec 21 / 22 / 23", "New Year’s Camp · Dec 27 / 28 / 29", "Grades 4–12", "16 athletes per group, per day"];

  return (
    <main className="overflow-x-clip" style={root}>
      {/* Hero */}
      <section ref={heroRef} className="wc-paper relative pt-28 sm:pt-36 pb-16 sm:pb-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="wc-rise text-[11px] sm:text-xs flex flex-wrap gap-x-6 gap-y-1 mb-6 sm:mb-8" style={{ ...M, "--i": "0s" } as React.CSSProperties}>
            <span>The Next Rep</span>
            <span style={{ color: RED }}>Winter Break 2026</span>
            <span className="hidden sm:inline" style={{ opacity: 0.6 }}>{WINTER_LOCATION}</span>
          </p>

          <div className="relative grid lg:grid-cols-12 items-start">
            <h1 className="relative z-10 lg:col-span-9 leading-[0.8] text-[clamp(3.6rem,13.2vw,12.5rem)]" style={{ ...D, fontWeight: 900, letterSpacing: "-0.01em" }}>
              <span className="wc-rise block" style={{ "--i": "0.05s" } as React.CSSProperties}>Winter</span>
              <span className="wc-rise block" style={{ "--i": "0.18s", color: RED } as React.CSSProperties}>Performance</span>
              <span className="wc-rise block" style={{ "--i": "0.31s" } as React.CSSProperties}>Camps</span>
            </h1>

            <div className="wc-rise relative lg:absolute lg:right-0 lg:top-2 lg:w-[38%] mt-10 lg:mt-0 max-w-sm lg:max-w-none" style={{ "--i": "0.4s" } as React.CSSProperties}>
              <div className="relative aspect-[4/5] overflow-hidden" style={{ background: ICE }}>
                <Image
                  src="/images/phase-2-training.jpg"
                  alt="Athletes lined up on the court at The Hoop, listening to their coach"
                  fill
                  priority
                  sizes="(max-width: 1024px) 80vw, 480px"
                  className="object-cover"
                  style={{ objectPosition: "50% 72%", filter: "grayscale(1) contrast(1.15)", mixBlendMode: "multiply" }}
                />
              </div>
              <div className="absolute -bottom-5 -left-3 sm:-left-6 px-4 py-3 text-white rotate-[-4deg]" style={{ background: RED }}>
                <p className="text-[10px]" style={{ ...M, opacity: 0.85 }}>Two camps</p>
                <p className="text-3xl sm:text-4xl leading-none" style={{ ...D, fontWeight: 800 }}>Dec 21–23<br />Dec 27–29</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-12 sm:mt-16 lg:mt-14 grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 wc-rise" style={{ "--i": "0.5s" } as React.CSSProperties}>
              <p className="text-2xl sm:text-3xl leading-tight font-semibold mb-4">Develop the skill. Build the athlete.</p>
              <p className="text-lg leading-relaxed max-w-xl mb-8" style={{ color: "rgba(21,18,15,0.78)" }}>
                This winter break, we&rsquo;re introducing an enhanced training experience that combines high-level basketball skill development with specialized strength and conditioning.
              </p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <a
                  href="#register"
                  onClick={() => track("winter_camp_cta_top")}
                  className="group inline-flex items-center gap-3 px-8 py-4 text-white font-bold tracking-wide transition-transform hover:-translate-y-0.5"
                  style={{ background: RED }}
                >
                  Register now <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </a>
                <a href="#dates" className="font-semibold underline underline-offset-[6px] decoration-2">Dates &amp; pricing</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden py-3" style={{ background: INK, color: PAPER }} aria-hidden="true">
        <div className="wc-marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {[...strip, ...strip].map((t, i) => (
                <span key={`${k}-${i}`} className="flex items-center text-2xl sm:text-3xl whitespace-nowrap" style={{ ...D, fontWeight: 700 }}>
                  <span className="px-6 sm:px-8">{t}</span>
                  <span style={{ color: RED }}>/</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Letter */}
      <section className="wc-paper py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-8 lg:gap-12">
          <p className="lg:col-span-3 text-xs pt-3" style={{ ...M, color: RED }}>A note to parents</p>
          <div className="lg:col-span-8">
            <p className="text-3xl sm:text-5xl leading-[1.05] font-semibold tracking-tight mb-8">
              Hi Parents, we&rsquo;re excited to announce our upcoming <span style={{ color: RED }}>The Next Rep: Winter Performance Camps</span>!
            </p>
            <p className="text-lg sm:text-xl leading-relaxed max-w-2xl mb-12" style={{ color: "rgba(21,18,15,0.8)" }}>
              This winter break, we&rsquo;re introducing an enhanced training experience that combines high-level basketball skill development with specialized strength and conditioning.
            </p>
            <p className="leading-[0.9] text-[clamp(2.6rem,7vw,5.5rem)] max-w-4xl" style={{ ...D, fontWeight: 800 }}>
              Our goal is to develop not only better basketball players, but better overall <span style={{ color: RED }}>athletes.</span>
            </p>
          </div>
        </div>
      </section>

      {/* What to expect */}
      <section className="py-20 sm:py-28" style={{ background: GREEN, color: PAPER }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-5" style={{ ...M, color: "#f3c1b6" }}>What to expect</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-4" style={{ ...D, fontWeight: 900 }}>Each two-hour<br />session</h2>
          <p className="text-lg max-w-2xl mb-12" style={{ opacity: 0.85 }}>
            Athletes rotate between basketball and athletic performance stations, maximizing their development throughout each session.
          </p>

          {/* The session as a proportional bar: 50 + 50 */}
          <div className="grid md:grid-cols-2">
            <div className="p-7 sm:p-10" style={{ background: RED }}>
              <p className="leading-[0.8] text-[9rem] sm:text-[12rem]" style={{ ...D, fontWeight: 900 }}>50</p>
              <p className="text-[11px] mb-3" style={{ ...M, opacity: 0.85 }}>Minutes</p>
              <h3 className="text-3xl sm:text-4xl leading-none mb-2" style={{ ...D, fontWeight: 800 }}>Basketball skill development</h3>
              <p style={{ opacity: 0.92 }}>Led by Coach Paolo Labrador.</p>
            </div>
            <div className="p-7 sm:p-10" style={{ background: PAPER, color: INK }}>
              <p className="leading-[0.8] text-[9rem] sm:text-[12rem]" style={{ ...D, fontWeight: 900 }}>50</p>
              <p className="text-[11px] mb-3" style={{ ...M, opacity: 0.6 }}>Minutes</p>
              <h3 className="text-3xl sm:text-4xl leading-none mb-2" style={{ ...D, fontWeight: 800 }}>Strength &amp; conditioning</h3>
              <p style={{ opacity: 0.8 }}>Age-specific, led by a dedicated performance coach.</p>
            </div>
          </div>

          <ul className="mt-10 grid md:grid-cols-2 gap-x-12 text-lg">
            {["Dynamic warm-ups, competitive drills and athlete development education.", "Small-group instruction and individualized feedback."].map((t) => (
              <li key={t} className="py-4 border-t" style={{ borderColor: "rgba(239,232,218,0.3)" }}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Dates */}
      <section id="dates" className="wc-paper py-20 sm:py-28 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-5" style={{ ...M, color: RED }}>Camp dates</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-12 sm:mb-16" style={{ ...D, fontWeight: 900 }}>Six days.<br />Two camps.</h2>

          <div className="space-y-12 sm:space-y-14">
            {CAMPS.map((c, ci) => (
              <div key={c.id} className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-end">
                <div className="lg:col-span-4">
                  <h3 className="text-5xl sm:text-6xl leading-[0.9]" style={{ ...D, fontWeight: 800 }}>{c.name}</h3>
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

          <div className="mt-24 sm:mt-28 grid lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-4">
              <p className="text-xs mb-4" style={{ ...M, color: RED }}>Daily schedule</p>
              <h3 className="leading-[0.88] text-6xl sm:text-7xl" style={{ ...D, fontWeight: 900 }}>Find your group</h3>
            </div>
            <div className="lg:col-span-8">
              {GROUPS.map((g) => (
                <div key={g.id} className="py-5 sm:py-6 border-t-2" style={{ borderColor: INK }}>
                  <div className="flex items-baseline gap-3">
                    <p className="text-4xl sm:text-6xl leading-none" style={{ ...D, fontWeight: 800 }}>{g.grades}</p>
                    <span className="wc-leader" aria-hidden="true" />
                    <p className="text-xl sm:text-3xl font-semibold whitespace-nowrap">{g.time}</p>
                  </div>
                  {g.training && <p className="text-[11px] mt-2" style={{ ...M, color: RED }}>Training, not camp</p>}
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
      <section className="wc-paper-dark py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-5" style={{ ...M, color: RED }}>Registration &amp; pricing</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-14" style={{ ...D, fontWeight: 900 }}>Pick your<br />days</h2>

          <div className="grid md:grid-cols-3 gap-6 md:gap-5 items-start">
            {PACKAGES.map((p, i) => {
              const theme = p.best ? { bg: GREEN, fg: PAPER } : i === 1 ? { bg: RED, fg: "#fff" } : { bg: INK, fg: PAPER };
              return (
                <div key={p.id} className={`relative ${p.best ? "md:-translate-y-6" : ""}`}>
                  <div className="wc-ticket" style={{ background: theme.bg, color: theme.fg }}>
                    <div className="p-7 sm:p-8 pb-6">
                      <p className="text-[11px] mb-5" style={{ ...M, opacity: 0.75 }}>{p.days}</p>
                      <h3 className="text-3xl sm:text-4xl leading-[0.95] mb-6 min-h-[2.9em]" style={{ ...D, fontWeight: 800 }}>{p.name}</h3>
                      <p className="leading-[0.8] text-[7rem]" style={{ ...D, fontWeight: 900 }}><span className="text-4xl align-top mr-1">$</span>{p.price}</p>
                    </div>
                    <div className="wc-perf mx-0" />
                    <p className="p-7 sm:p-8 pt-5 text-sm leading-relaxed min-h-[5.5rem]" style={{ opacity: 0.92 }}>
                      {p.best ? "Save $145 compared to single-day registration." : p.blurb}
                    </p>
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

          <div className="mt-14 grid md:grid-cols-2 gap-x-12 text-[15px]">
            <p className="py-4 border-t-2" style={{ borderColor: INK }}>Both basketball training and strength and conditioning are included in every registration.</p>
            <p className="py-4 border-t-2" style={{ borderColor: INK }}>To maintain the quality of instruction, registration will initially be limited to {WINTER_CAPACITY} athletes per age group, per day.</p>
          </div>
        </div>
      </section>

      {/* Registration */}
      <section id="register" ref={formRef} className="py-20 sm:py-28 scroll-mt-16" style={{ background: INK, color: PAPER }}>
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <p className="text-xs mb-5" style={{ ...M, color: "#f3c1b6" }}>Register</p>
          <h2 className="leading-[0.85] text-[clamp(3.2rem,10vw,8rem)] mb-4" style={{ ...D, fontWeight: 900 }}>Save your spot</h2>
          <p className="text-lg mb-12" style={{ opacity: 0.8 }}>Fill this in and we&rsquo;ll hold your spot right away. Payment is by e-transfer within 48 hours.</p>

          <form onSubmit={handleSubmit} className="wc-paper p-6 sm:p-10 space-y-10" style={{ color: INK }}>
            {/* 1 grade */}
            <div>
              <Label htmlFor="wc-grade">1 / Athlete&rsquo;s grade</Label>
              <select id="wc-grade" required value={grade} onChange={(e) => setGrade(e.target.value)} className={FIELD} style={fieldStyle}>
                <option value="">Select grade</option>
                {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
              </select>
              {group && (
                <p className="mt-3 text-sm font-semibold flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{group.grades} · {group.time}</span>
                  {group.training && <span className="text-[10px] px-2 py-0.5 text-white" style={{ ...M, background: RED }}>Training, not camp</span>}
                </p>
              )}
            </div>

            {/* 2 option */}
            <fieldset>
              <legend className="text-[11px] mb-3" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>2 / Choose your option</legend>
              <div className="grid sm:grid-cols-3 gap-3">
                {PACKAGES.map((p) => {
                  const on = packageId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => { setPackageId(p.id); setError(""); }}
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
            {packageId && (
              <fieldset>
                <legend className="text-[11px] mb-3" style={{ ...M, color: "rgba(21,18,15,0.6)" }}>
                  3 / {packageId === "single-day" ? "Choose your day" : packageId === "three-day" ? "Choose your camp" : "Your days"}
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
                  <Label htmlFor="wc-school">School</Label>
                  <input id="wc-school" required type="text" autoComplete="off" placeholder="Richmond Secondary" value={school} onChange={(e) => setSchool(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
                <div>
                  <Label htmlFor="wc-parent">Parent name</Label>
                  <input id="wc-parent" required type="text" autoComplete="name" placeholder="Michael Smith" value={parentName} onChange={(e) => setParentName(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
                <div>
                  <Label htmlFor="wc-phone">Parent phone</Label>
                  <input id="wc-phone" required type="tel" autoComplete="tel" placeholder="604-000-0000" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className={FIELD} style={fieldStyle} />
                </div>
              </div>
              <div>
                <Label htmlFor="wc-email">Parent email</Label>
                <input id="wc-email" required type="email" autoComplete="email" placeholder="parent@example.com" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className={FIELD} style={fieldStyle} />
              </div>
              {/* honeypot */}
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
            </div>

            {error && <p role="alert" className="px-4 py-3 text-sm font-semibold border-2" style={{ borderColor: RED, color: RED }}>{error}</p>}

            <div>
              <button
                type="submit"
                disabled={!canSubmit || loading}
                className="w-full inline-flex items-center justify-center gap-3 font-bold tracking-wide py-5 text-white transition-transform hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                style={{ background: RED }}
              >
                {loading ? "Registering..." : pkg ? `Register for ${pkg.name} — $${pkg.price}` : "Register"}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
              {!canSubmit && !loading && (
                <p className="text-xs mt-3 text-center" style={{ opacity: 0.65 }}>
                  {!group ? "Choose a grade first." : !pkg ? "Choose an option." : !daysReady ? "Choose your day or camp." : ""}
                </p>
              )}
              <p className="text-xs mt-3 text-center leading-relaxed" style={{ opacity: 0.65 }}>
                Payment by e-transfer within 48 hours holds your spot. See our <Link href="/policies" className="underline">policies</Link>.
              </p>
            </div>
          </form>
        </div>
      </section>

      {/* Sign-off */}
      <section className="wc-paper py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
          <p className="lg:col-span-8 leading-[0.85] text-[clamp(3.4rem,9.5vw,8rem)]" style={{ ...D, fontWeight: 900 }}>
            Develop the skill.<br /><span style={{ color: RED }}>Build the athlete.</span>
          </p>
          <div className="lg:col-span-4 lg:pt-4">
            <p className="text-lg leading-relaxed mb-5" style={{ color: "rgba(21,18,15,0.82)" }}>
              Whether your athlete is looking to build confidence, improve their basketball skills or gain a competitive advantage heading into the new year, this is an opportunity to make the most of their winter break.
            </p>
            <p className="text-lg mb-8">We look forward to seeing everyone back on the court!</p>
            <p className="text-3xl leading-none" style={{ ...D, fontWeight: 800 }}>Paolo Labrador</p>
            <p className="text-[11px] mt-2" style={{ ...M, opacity: 0.65 }}>Founder &amp; Basketball Performance Coach</p>
          </div>
        </div>
      </section>

      {/* Mobile register bar */}
      <div
        className={`fixed bottom-0 inset-x-0 z-40 lg:hidden px-4 py-3 transition-transform duration-300 ${showBar ? "translate-y-0" : "translate-y-full"}`}
        style={{ background: INK, borderTop: "1px solid rgba(239,232,218,0.2)" }}
      >
        <a href="#register" onClick={() => track("winter_camp_cta_bar")} className="flex items-center justify-center gap-2 w-full font-bold py-3.5 text-white" style={{ background: RED }}>
          Register now <ArrowRight className="w-5 h-5" />
        </a>
      </div>
    </main>
  );
}
