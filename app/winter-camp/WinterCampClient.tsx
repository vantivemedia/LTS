"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Clock, MapPin, Users } from "lucide-react";
import { trackEvent, getSessionId, getAttribution } from "@/lib/analytics";
import {
  ALL_DAYS, CAMPS, GROUPS, PACKAGES, WINTER_ADDRESS, WINTER_CAPACITY, WINTER_LOCATION, WINTER_MAP_URL,
  groupForGrade, packageById, type PackageId,
} from "@/lib/winter-camp";

// Midnight navy carries the page; snow-white is the type; cranberry is for actions; gold is for small highlights.
const NIGHT = "#0a1626";
const PANEL = "#10243a";
const LINE = "rgba(207,227,241,0.16)";
const SNOW = "#f5f8fb";
const MUTED = "#a9bfd1";
const RED = "#c0283d";
const GOLD = "#f0c66a";

const SERIF = { fontFamily: "var(--font-fraunces), Georgia, serif", fontStyle: "italic" } as const;
const DISPLAY = { fontFamily: "var(--font-anton), Anton, sans-serif" } as const;

const GRADES = [4, 5, 6, 7, 8, 9, 10, 11, 12];

const FIELD =
  "w-full rounded-md px-4 py-3 font-semibold text-[15px] outline-none transition-colors placeholder:text-[#7f97ab] bg-[#0a1626] border border-[rgba(207,227,241,0.22)] text-[#f5f8fb] focus:border-[#f0c66a]";
const LABEL = "block text-[11px] font-bold uppercase tracking-[0.2em] mb-2";

// ── Decoration ──────────────────────────────────────────────

// Deterministic so server and browser markup match.
const FLAKES = Array.from({ length: 44 }, (_, i) => ({
  x: `${(i * 37 + 11) % 100}%`,
  s: `${2 + ((i * 5) % 5)}px`,
  d: `${14 + ((i * 7) % 13)}s`,
  delay: `-${(i * 3) % 19}s`,
  sway: `${18 + ((i * 11) % 34)}px`,
  o: 0.35 + ((i * 13) % 6) / 10,
}));

function Snow() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="wc-flake"
          style={{ "--x": f.x, "--s": f.s, "--d": f.d, "--delay": f.delay, "--sway": f.sway, "--o": f.o } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

const BULB_COLORS = [RED, GOLD, "#3fae82", "#8fc8ef"];

function Lights() {
  const segments = Array.from({ length: 13 }, (_, i) => i);
  const bulbs: { x: number; y: number; c: string; i: number }[] = [];
  segments.forEach((i) => {
    [[25, 16.5], [50, 20], [75, 16.5]].forEach(([dx, y], j) => {
      bulbs.push({ x: i * 100 + dx, y, c: BULB_COLORS[(i * 3 + j) % BULB_COLORS.length], i: i * 3 + j });
    });
  });
  return (
    <svg viewBox="0 0 1200 60" preserveAspectRatio="xMidYMin slice" className="absolute top-0 left-0 w-full h-12 sm:h-14" aria-hidden="true">
      <path d={`M0 6 ${segments.map((i) => `Q${i * 100 + 50} 34 ${i * 100 + 100} 6`).join(" ")}`} fill="none" stroke="#2c4660" strokeWidth="1.6" />
      {bulbs.map((b) => (
        <g key={b.i} className="wc-bulb" style={{ animationDelay: `${(b.i % 7) * 0.37}s` }}>
          <rect x={b.x - 2} y={b.y - 1} width="4" height="4" fill="#2c4660" />
          <ellipse cx={b.x} cy={b.y + 8} rx="3.6" ry="5.4" fill={b.c} />
        </g>
      ))}
    </svg>
  );
}

function Eyebrow({ index, children }: { index?: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-xs font-bold tracking-[0.25em] uppercase mb-5" style={{ color: GOLD }}>
      {index && <span style={{ color: MUTED }}>{index}</span>}
      <span className="h-px w-8" style={{ background: GOLD }} />
      {children}
    </p>
  );
}

// ── Page ────────────────────────────────────────────────────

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

  const scrollToForm = (label: string) => trackEvent("button_click", "/winter-camp", label);

  // ── Confirmation ──────────────────────────────────────────
  if (done) {
    return (
      <main className="relative min-h-screen px-5 pt-32 pb-24 overflow-hidden" style={{ background: NIGHT, color: SNOW }}>
        <Snow />
        <div className="relative z-10 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6" style={{ background: GOLD }}>
            <Check className="w-8 h-8" style={{ color: NIGHT }} />
          </div>
          <h1 className="text-5xl sm:text-6xl mb-4">You&rsquo;re registered</h1>
          <p className="text-lg mb-8" style={{ color: MUTED }}>
            Thanks, {done.athlete}&rsquo;s spot is held. We&rsquo;ve emailed the details to <strong style={{ color: SNOW }}>{done.email}</strong>.
          </p>

          <div className="rounded-md p-6 mb-5" style={{ background: PANEL, border: `1px solid ${LINE}` }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-3" style={{ color: GOLD }}>Your registration</p>
            <p className="font-bold text-lg">{done.pkg}</p>
            <p className="text-sm mb-3" style={{ color: MUTED }}>
              {done.group.grades} · {done.group.time}{done.group.training ? " (training, not camp)" : ""} · {WINTER_LOCATION}, {WINTER_ADDRESS}
            </p>
            <ul className="text-sm space-y-1">
              {done.days.map((d) => (
                <li key={d} className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} />{d}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-md p-6 mb-8" style={{ background: "#0d1d31", border: `1px dashed ${GOLD}` }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-2" style={{ color: GOLD }}>To confirm your spot</p>
            <p className="leading-relaxed">
              E-transfer <strong>${done.price}</strong> to <strong>info@ltseliteprep.ca</strong> within 48 hours. Note: &ldquo;{done.athlete} &mdash; Winter Camp&rdquo;.
            </p>
          </div>

          <Link href="/" className="inline-flex items-center gap-2 font-bold underline underline-offset-4" style={{ color: MUTED }}>Back to home</Link>
        </div>
      </main>
    );
  }

  // ── Page ──────────────────────────────────────────────────
  return (
    <main className="relative overflow-hidden" style={{ background: NIGHT, color: SNOW }}>
      <Snow />

      {/* Hero */}
      <section ref={heroRef} className="relative z-10 pt-36 sm:pt-44 pb-20 sm:pb-28" style={{ background: `linear-gradient(180deg, #07101d 0%, ${NIGHT} 70%)` }}>
        <Lights />
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <Eyebrow>The Next Rep</Eyebrow>
          <h1 className="text-[3.4rem] leading-[0.92] sm:text-8xl lg:text-[9rem] mb-7">
            Winter<br />Performance<br />Camps
          </h1>
          <p className="text-3xl sm:text-4xl mb-8" style={{ ...SERIF, color: GOLD }}>Develop the skill. Build the athlete.</p>
          <p className="text-lg sm:text-xl max-w-2xl leading-relaxed mb-9" style={{ color: MUTED }}>
            This winter break, we&rsquo;re introducing an enhanced training experience that combines high-level basketball skill development with specialized strength and conditioning.
          </p>

          <div className="flex flex-wrap gap-x-7 gap-y-3 text-sm font-bold mb-10">
            <span className="flex items-center gap-2"><Clock className="w-4 h-4" style={{ color: GOLD }} /> Dec 21–23 &amp; Dec 27–29</span>
            <span className="flex items-center gap-2"><MapPin className="w-4 h-4" style={{ color: GOLD }} /> {WINTER_LOCATION} · {WINTER_ADDRESS}</span>
            <span className="flex items-center gap-2"><Users className="w-4 h-4" style={{ color: GOLD }} /> Grades 4–12</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href="#register"
              onClick={() => scrollToForm("winter_camp_cta_top")}
              className="group inline-flex items-center justify-center gap-2 font-bold tracking-wide px-9 py-4 rounded-sm text-white transition-colors hover:brightness-110"
              style={{ background: RED }}
            >
              Register now <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </a>
            <a href="#dates" className="inline-flex items-center justify-center font-bold tracking-wide px-9 py-4 rounded-sm transition-colors hover:bg-white/10" style={{ border: `1px solid ${LINE}`, color: SNOW }}>
              Dates &amp; pricing
            </a>
          </div>
        </div>
      </section>
      <div className="wc-candy relative z-10" aria-hidden="true" />

      {/* Letter + photo */}
      <section className="relative z-10 py-20 sm:py-28">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 grid lg:grid-cols-[1.25fr_1fr] gap-12 lg:gap-16 items-center">
          <div>
            <Eyebrow index="01">A note to parents</Eyebrow>
            <h2 className="text-4xl sm:text-6xl mb-7">Hi Parents,</h2>
            <div className="space-y-5 text-[17px] leading-relaxed" style={{ color: "#d7e4ee" }}>
              <p>We&rsquo;re excited to announce our upcoming <strong style={{ color: SNOW }}>The Next Rep: Winter Performance Camps</strong>!</p>
              <p>This winter break, we&rsquo;re introducing an enhanced training experience that combines high-level basketball skill development with specialized strength and conditioning.</p>
              <p className="text-2xl leading-snug" style={{ ...SERIF, color: GOLD }}>Our goal is to develop not only better basketball players, but better overall athletes.</p>
            </div>
          </div>
          <div className="relative aspect-[4/5] max-w-md w-full mx-auto lg:mx-0 overflow-hidden rounded-sm" style={{ border: `1px solid ${LINE}` }}>
            <Image src="/images/phase-2-training.jpg" alt="Athletes lined up on the court at The Hoop, listening to their coach" fill sizes="(max-width: 1024px) 90vw, 420px" className="object-cover" style={{ objectPosition: "50% 70%", filter: "saturate(0.8) contrast(1.05)" }} />
            {/* cool winter tint */}
            <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(180deg, rgba(10,22,38,0.35), rgba(16,50,84,0.55))", mixBlendMode: "multiply" }} />
            <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(180deg, transparent 55%, rgba(10,22,38,0.8))" }} />
            <p className="absolute left-5 bottom-4 text-xl" style={{ ...SERIF, color: SNOW }}>Back on the court.</p>
          </div>
        </div>
      </section>

      {/* What to expect */}
      <section className="relative z-10 py-20 sm:py-24" style={{ background: "#0c1b2e", borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <Eyebrow index="02">What to expect</Eyebrow>
          <h2 className="text-4xl sm:text-6xl mb-3">Each two-hour session</h2>
          <p className="text-lg mb-12 max-w-2xl" style={{ color: MUTED }}>Athletes rotate between basketball and athletic performance stations, maximizing their development throughout each session.</p>

          <div className="grid md:grid-cols-2" style={{ border: `1px solid ${LINE}` }}>
            {[
              { n: "50", t: "Basketball skill development", d: "Led by Coach Paolo Labrador." },
              { n: "50", t: "Strength & conditioning", d: "Age-specific, led by a dedicated performance coach." },
            ].map((b, i) => (
              <div key={b.t} className={`p-7 sm:p-10 ${i ? "border-t md:border-t-0 md:border-l" : ""}`} style={{ borderColor: LINE }}>
                <p className="leading-none mb-1" style={{ ...DISPLAY, fontSize: "6.5rem", color: i ? SNOW : GOLD }}>{b.n}</p>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-4" style={{ color: MUTED }}>minutes</p>
                <h3 className="text-3xl sm:text-4xl mb-2">{b.t}</h3>
                <p style={{ color: "#d7e4ee" }}>{b.d}</p>
              </div>
            ))}
          </div>

          <ul className="mt-8 grid sm:grid-cols-2 gap-x-10">
            {["Dynamic warm-ups, competitive drills and athlete development education.", "Small-group instruction and individualized feedback."].map((t) => (
              <li key={t} className="py-4 flex gap-3 items-start" style={{ borderTop: `1px solid ${LINE}` }}>
                <span className="mt-2 w-1.5 h-1.5 rotate-45 shrink-0" style={{ background: GOLD }} />
                <span style={{ color: "#d7e4ee" }}>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Dates + schedule */}
      <section id="dates" className="relative z-10 py-20 sm:py-28 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <Eyebrow index="03">Camp dates</Eyebrow>
          <h2 className="text-4xl sm:text-6xl mb-10">Two camps. Six days.</h2>

          <div className="grid md:grid-cols-2 gap-5 mb-16">
            {CAMPS.map((c) => (
              <div key={c.id} className="rounded-sm overflow-hidden" style={{ background: PANEL, border: `1px solid ${LINE}` }}>
                <div className="wc-candy" aria-hidden="true" />
                <div className="p-7 sm:p-8">
                  <h3 className="text-4xl sm:text-5xl mb-1">{c.name}</h3>
                  <p className="mb-6 font-bold" style={{ color: GOLD }}>{c.blurb}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {c.days.map((d) => (
                      <div key={d.id} className="rounded-sm text-center py-3" style={{ background: "#0a1626", border: `1px solid ${LINE}` }}>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: MUTED }}>{d.weekday}</p>
                        <p className="text-2xl leading-tight" style={DISPLAY}>{d.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Eyebrow index="04">Daily schedule</Eyebrow>
          <h2 className="text-4xl sm:text-6xl mb-10">Find your group</h2>
          <div className="grid md:grid-cols-3" style={{ border: `1px solid ${LINE}` }}>
            {GROUPS.map((g, i) => (
              <div key={g.id} className={`p-7 sm:p-8 ${i ? "border-t md:border-t-0 md:border-l" : ""}`} style={{ borderColor: LINE, background: g.training ? "#0d1d31" : undefined }}>
                {g.training ? (
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-3 inline-block px-2 py-1" style={{ background: GOLD, color: NIGHT }}>Training, not camp</p>
                ) : (
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-3" style={{ color: MUTED }}>Camp</p>
                )}
                <p className="text-5xl mb-3 leading-none" style={DISPLAY}>{g.grades}</p>
                <p className="flex items-center gap-2 font-bold text-lg"><Clock className="w-4 h-4" style={{ color: GOLD }} /> {g.time}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 flex flex-wrap items-center gap-x-2 font-bold"><MapPin className="w-4 h-4" style={{ color: GOLD }} /> {WINTER_LOCATION}, {WINTER_ADDRESS} <a href={WINTER_MAP_URL} target="_blank" rel="noopener noreferrer" className="text-sm underline underline-offset-4 ml-1" style={{ color: GOLD }}>Open in Maps</a></p>
        </div>
      </section>

      {/* Pricing */}
      <section className="relative z-10 py-20 sm:py-24" style={{ background: "#0c1b2e", borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <Eyebrow index="05">Registration &amp; pricing</Eyebrow>
          <h2 className="text-4xl sm:text-6xl mb-10">Pick your days</h2>

          <div className="grid md:grid-cols-3" style={{ border: `1px solid ${LINE}` }}>
            {PACKAGES.map((p, i) => (
              <div key={p.id} className={`p-7 sm:p-9 flex flex-col ${i ? "border-t md:border-t-0 md:border-l" : ""}`} style={{ borderColor: LINE, background: p.best ? PANEL : undefined, boxShadow: p.best ? `inset 0 3px 0 ${GOLD}` : undefined }}>
                {p.best ? (
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-4" style={{ color: GOLD }}>Best value</p>
                ) : (
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-4" style={{ color: MUTED }}>{p.days}</p>
                )}
                <h3 className="text-3xl mb-3">{p.name}</h3>
                <p className="leading-none mb-3" style={{ ...DISPLAY, fontSize: "4.5rem", color: p.best ? GOLD : SNOW }}>${p.price}</p>
                <p className="text-sm" style={{ color: MUTED }}>
                  {p.best ? "Save $145 compared to single-day registration." : p.blurb}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid sm:grid-cols-2 gap-x-10 text-[15px]" style={{ color: "#d7e4ee" }}>
            <p className="py-3" style={{ borderTop: `1px solid ${LINE}` }}>Both basketball training and strength and conditioning are included in every registration.</p>
            <p className="py-3" style={{ borderTop: `1px solid ${LINE}` }}>To maintain the quality of instruction, registration will initially be limited to {WINTER_CAPACITY} athletes per age group, per day.</p>
          </div>
        </div>
      </section>

      {/* Registration */}
      <section id="register" ref={formRef} className="relative z-10 py-20 sm:py-28 scroll-mt-16">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <Eyebrow index="06">Register</Eyebrow>
          <h2 className="text-4xl sm:text-6xl mb-3">Save your spot</h2>
          <p className="mb-10" style={{ color: MUTED }}>Fill this in and we&rsquo;ll hold your spot right away. Payment is by e-transfer within 48 hours.</p>

          <form onSubmit={handleSubmit} className="rounded-sm p-6 sm:p-9 space-y-9" style={{ background: PANEL, border: `1px solid ${LINE}` }}>
            {/* 1 grade */}
            <div>
              <label htmlFor="wc-grade" className={LABEL} style={{ color: GOLD }}>1. Athlete&rsquo;s grade</label>
              <select id="wc-grade" required value={grade} onChange={(e) => setGrade(e.target.value)} className={FIELD}>
                <option value="">Select grade</option>
                {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
              </select>
              {group && (
                <p className="mt-3 text-sm font-bold flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" style={{ color: GOLD }} /> {group.grades} · {group.time}</span>
                  {group.training && <span className="text-[11px] uppercase tracking-[0.15em] px-2 py-0.5" style={{ background: GOLD, color: NIGHT }}>Training, not camp</span>}
                </p>
              )}
            </div>

            {/* 2 option */}
            <fieldset>
              <legend className={LABEL} style={{ color: GOLD }}>2. Choose your option</legend>
              <div className="grid sm:grid-cols-3 gap-3">
                {PACKAGES.map((p) => {
                  const on = packageId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => { setPackageId(p.id); setError(""); }}
                      className="text-left rounded-sm px-4 py-4 transition-colors"
                      style={{ background: on ? SNOW : NIGHT, color: on ? NIGHT : SNOW, border: `1px solid ${on ? SNOW : "rgba(207,227,241,0.22)"}` }}
                    >
                      <span className="block font-bold text-sm leading-tight">{p.name}</span>
                      <span className="block text-3xl mt-1" style={DISPLAY}>${p.price}</span>
                      {p.best && <span className="block text-[10px] font-bold uppercase tracking-[0.15em] mt-1" style={{ color: on ? RED : GOLD }}>Best value</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* 3 days */}
            {packageId && (
              <fieldset>
                <legend className={LABEL} style={{ color: GOLD }}>3. {packageId === "single-day" ? "Choose your day" : packageId === "three-day" ? "Choose your camp" : "Your days"}</legend>

                {packageId === "single-day" && (
                  <div className="space-y-4">
                    {CAMPS.map((c) => (
                      <div key={c.id}>
                        <p className="text-xs font-bold mb-2" style={{ color: MUTED }}>{c.name}</p>
                        <div className="grid grid-cols-3 gap-2">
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
                                className="rounded-sm py-3 text-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{ background: on ? SNOW : NIGHT, color: on ? NIGHT : SNOW, border: `1px solid ${on ? SNOW : "rgba(207,227,241,0.22)"}` }}
                              >
                                <span className="block text-[11px] font-bold uppercase tracking-[0.15em]" style={{ color: on ? "#3b556d" : MUTED }}>{d.weekday}</span>
                                <span className="block text-xl leading-tight" style={DISPLAY}>{d.label}</span>
                                {group && l !== null && <span className="block text-[10px] font-bold mt-0.5" style={{ color: on ? "#3b556d" : MUTED }}>{full ? "Full" : `${l} left`}</span>}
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
                          className="text-left rounded-sm px-4 py-4 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          style={{ background: on ? SNOW : NIGHT, color: on ? NIGHT : SNOW, border: `1px solid ${on ? SNOW : "rgba(207,227,241,0.22)"}` }}
                        >
                          <span className="block font-bold">{c.name}</span>
                          <span className="block text-sm" style={{ color: on ? "#3b556d" : MUTED }}>{c.blurb}{anyFull ? " · Full" : ""}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {packageId === "all-access" && (
                  <div className="flex flex-wrap gap-2">
                    {ALL_DAYS.map((d) => (
                      <span key={d.id} className="rounded-sm px-3 py-2 text-sm font-bold" style={{ background: NIGHT, border: `1px solid ${left(d.id) === 0 ? RED : LINE}` }}>
                        {d.weekday} {d.label}{left(d.id) === 0 ? " (full)" : ""}
                      </span>
                    ))}
                  </div>
                )}

                {fullSelected.length > 0 && (
                  <p role="alert" className="mt-3 text-sm font-bold" style={{ color: "#ff8a98" }}>
                    {group?.grades} is full on {fullSelected.map((id) => ALL_DAYS.find((d) => d.id === id)?.label).join(", ")}. Choose another option, or email info@ltseliteprep.ca for the waitlist.
                  </p>
                )}
              </fieldset>
            )}

            {/* 4 details */}
            <div className="space-y-5">
              <p className={LABEL} style={{ color: GOLD }}>4. Your details</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wc-athlete" className={LABEL} style={{ color: MUTED }}>Athlete name</label>
                  <input id="wc-athlete" required type="text" autoComplete="off" placeholder="Jordan Smith" value={athleteName} onChange={(e) => setAthleteName(e.target.value)} className={FIELD} />
                </div>
                <div>
                  <label htmlFor="wc-school" className={LABEL} style={{ color: MUTED }}>School</label>
                  <input id="wc-school" required type="text" autoComplete="off" placeholder="Richmond Secondary" value={school} onChange={(e) => setSchool(e.target.value)} className={FIELD} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wc-parent" className={LABEL} style={{ color: MUTED }}>Parent name</label>
                  <input id="wc-parent" required type="text" autoComplete="name" placeholder="Michael Smith" value={parentName} onChange={(e) => setParentName(e.target.value)} className={FIELD} />
                </div>
                <div>
                  <label htmlFor="wc-phone" className={LABEL} style={{ color: MUTED }}>Parent phone</label>
                  <input id="wc-phone" required type="tel" autoComplete="tel" placeholder="604-000-0000" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className={FIELD} />
                </div>
              </div>
              <div>
                <label htmlFor="wc-email" className={LABEL} style={{ color: MUTED }}>Parent email</label>
                <input id="wc-email" required type="email" autoComplete="email" placeholder="parent@example.com" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className={FIELD} />
              </div>
              {/* honeypot */}
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
            </div>

            {error && <p role="alert" className="rounded-sm px-4 py-3 text-sm font-bold" style={{ background: "rgba(192,40,61,0.18)", border: `1px solid ${RED}`, color: "#ffb3bd" }}>{error}</p>}

            <div>
              <button
                type="submit"
                disabled={!canSubmit || loading}
                className="w-full inline-flex items-center justify-center gap-2 font-bold tracking-wide py-4 rounded-sm text-white transition-colors hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100"
                style={{ background: RED }}
              >
                {loading ? "Registering..." : pkg ? `Register for ${pkg.name} — $${pkg.price}` : "Register"}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
              {!canSubmit && !loading && (
                <p className="text-xs mt-3 text-center" style={{ color: MUTED }}>
                  {!group ? "Choose a grade first." : !pkg ? "Choose an option." : !daysReady ? "Choose your day or camp." : ""}
                </p>
              )}
              <p className="text-xs mt-3 text-center leading-relaxed" style={{ color: MUTED }}>
                Payment by e-transfer within 48 hours holds your spot. See our <Link href="/policies" className="underline">policies</Link>.
              </p>
            </div>
          </form>
        </div>
      </section>

      {/* Sign-off */}
      <section className="relative z-10 pb-28">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 text-center">
          <div className="wc-candy mb-12 mx-auto max-w-xs" aria-hidden="true" />
          <p className="text-lg mb-6 leading-relaxed" style={{ color: "#d7e4ee" }}>
            Whether your athlete is looking to build confidence, improve their basketball skills or gain a competitive advantage heading into the new year, this is an opportunity to make the most of their winter break.
          </p>
          <p className="text-lg mb-8" style={{ color: "#d7e4ee" }}>We look forward to seeing everyone back on the court!</p>
          <p className="text-3xl mb-6" style={{ ...SERIF, color: GOLD }}>Develop the skill. Build the athlete.</p>
          <p className="font-bold">Paolo Labrador</p>
          <p className="text-sm" style={{ color: MUTED }}>Founder &amp; Basketball Performance Coach</p>
        </div>
      </section>

      {/* Mobile register bar */}
      <div
        className={`fixed bottom-0 inset-x-0 z-40 lg:hidden px-4 py-3 transition-transform duration-300 ${showBar ? "translate-y-0" : "translate-y-full"}`}
        style={{ background: "rgba(7,16,29,0.96)", borderTop: `1px solid ${LINE}` }}
      >
        <a href="#register" onClick={() => scrollToForm("winter_camp_cta_bar")} className="flex items-center justify-center gap-2 w-full font-bold py-3.5 rounded-sm text-white" style={{ background: RED }}>
          Register now <ArrowRight className="w-5 h-5" />
        </a>
      </div>
    </main>
  );
}
