"use client";

import { useState, useEffect, Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatTime } from "@/lib/time";
import { TRAINING_11_12 } from "@/lib/winter-camp";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Zap,
} from "lucide-react";

// Session focus, by date, for Fall Academy Phase 1 — mirrors the schedule on /fall-programming.
const FALL_ACADEMY_FOCUS: Record<string, string> = {
  "2026-09-11": "Handle Under Pressure",
  "2026-09-12": "Finishing School",
  "2026-09-13": "Complete Player",
  "2026-09-14": "Creating Separation",
  "2026-09-16": "Paint Decisions",
  "2026-09-18": "Complete Player",
  "2026-09-19": "Off Ball Scoring",
  "2026-09-20": "Handle Under Pressure",
  "2026-09-25": "Complete Player",
  "2026-09-26": "Pick & Roll Reads",
  "2026-09-27": "Transition Offense",
  "2026-10-02": "Scoring Under Pressure",
  "2026-10-03": "Complete Player",
};

// Session focus, by date, for Fall Academy Phase 2 — mirrors the schedule on /phase-2.
const PHASE_2_FOCUS: Record<string, string> = {
  "2026-10-09": "Shooting",
  "2026-10-10": "Finishing",
  "2026-10-11": "1-on-1 Scoring",
  "2026-10-16": "Shooting Off the Dribble",
  "2026-10-17": "Finishing Through Contact",
  "2026-10-18": "Passing & Playmaking",
  "2026-10-23": "Pick-and-Roll Reads",
  "2026-10-24": "Defense",
  "2026-10-25": "Offensive Actions",
  "2026-10-30": "Pick-and-Roll Reads",
};

// ── Calendar ─────────────────────────────────────────────────

function Calendar({
  selectedDate,
  onSelect,
  availableDates,
}: {
  selectedDate: string;
  onSelect: (date: string) => void;
  availableDates: string[];
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (selectedDate) {
      const sel = new Date(selectedDate + "T00:00:00");
      setCurrentMonth(new Date(sel.getFullYear(), sel.getMonth(), 1));
    }
  }, [selectedDate]);

  const daysInMonth = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const date = new Date(year, month, 1);
    const days: (Date | null)[] = [];
    for (let i = 0; i < date.getDay(); i++) days.push(null);
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  }, [currentMonth]);

  const toStr = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const monthName = currentMonth.toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="bg-[#111] border border-white/5 rounded-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-white uppercase tracking-widest text-xs">{monthName}</h3>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
            className="p-2 hover:bg-white/5 rounded-lg text-white/60 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
            className="p-2 hover:bg-white/5 rounded-lg text-white/60 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="text-[10px] font-black text-white/40 py-2">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {daysInMonth.map((date, i) => {
          if (!date) return <div key={`e${i}`} className="aspect-square" />;
          const ds = toStr(date);
          const sel = selectedDate === ds;
          const active = availableDates.includes(ds);
          return (
            <button
              key={ds}
              type="button"
              onClick={() => onSelect(ds)}
              className={`aspect-square rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center relative
                ${sel ? "bg-white text-black" : "text-white hover:bg-white/5"}
                ${!active && !sel ? "opacity-20 cursor-default" : ""}`}
            >
              {date.getDate()}
              {active && !sel && <span className="absolute bottom-2 w-1 h-1 rounded-full bg-white" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────

export default function BookPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <BookPageInner />
    </Suspense>
  );
}

type ProgramType = "session" | "pro" | "fall-academy" | "phase-2" | "winter-sessions";

function BookPageInner() {
  const searchParams = useSearchParams();
  const requestedProgram = searchParams.get("program");
  const initialProgram: ProgramType =
    requestedProgram === "pro" ? "pro"
    : requestedProgram === "winter-sessions" || requestedProgram === "fall-academy" || requestedProgram === "phase-2" ? "winter-sessions"
    : "session";

  const [step, setStep] = useState<1 | 2 | 3>(initialProgram === "session" ? 1 : 2);
  const [programType, setProgramType] = useState<ProgramType>(initialProgram);
  const [classes, setClasses] = useState<any[]>([]);
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  // Winter Sessions are drop-in only, so there is no pass question for them.
  const [hasPass, setHasPass] = useState<boolean | null>(initialProgram === "winter-sessions" ? false : null);
  const [name, setName] = useState("");
  const [parentName, setParentName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [grade, setGrade] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function getClasses() {
      const { data } = await supabase.from("classes").select("*");
      if (!data) return;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const future = data.filter((c) => new Date(c.class_date + "T00:00:00") >= today);
      const seen = new Set<string>();
      setClasses(
        future.filter((c) => {
          const key = `${c.title}|${c.class_date}|${c.start_time}|${c.end_time}|${c.program}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
      );
    }
    getClasses();
  }, []);

  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      if (programType === "pro") return c.program === "pro" || c.program === "private";
      if (programType === "fall-academy") return c.program === "fall-academy";
      if (programType === "phase-2") return c.program === "phase-2";
      if (programType === "winter-sessions") return c.program === "winter-sessions";
      return c.program === "micro-academy" || c.program === "futures" || c.program === "high";
    });
  }, [classes, programType]);

  const availableDates = useMemo(() => filteredClasses.map((c) => c.class_date), [filteredClasses]);

  const sessionsForDate = useMemo(() => {
    if (!preferredDate) return [];
    return filteredClasses
      .filter((c) => c.class_date === preferredDate)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [filteredClasses, preferredDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimedHasPass: hasPass,
          name,
          parentName,
          email,
          phone,
          school,
          grade,
          program: programType === "pro" ? "pro" : programType === "fall-academy" ? "fall-academy" : programType === "phase-2" ? "phase-2" : programType === "winter-sessions" ? "winter-sessions" : "micro-academy",
          preferred_date: preferredDate || null,
          preferred_time: preferredTime || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        if (d.code === "NO_PASS_FOUND") {
          // They said they had a pass but we couldn't find one for that email — drop
          // them into the drop-in form (email stays filled in) instead of failing outright.
          setHasPass(false);
          setError(d.error || "We couldn't find an active pass for that email. Please fill in the rest of your info to book as a drop-in.");
          setLoading(false);
          return;
        }
        throw new Error(d.error || "Booking failed");
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed. Please contact info@ltseliteprep.ca");
      setLoading(false);
    }
  }

  // ── Submitted ─────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-5">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-8">
            <Check className="w-10 h-10 text-black" />
          </div>
          <h2 className="text-4xl font-black mb-4 uppercase">You're Booked</h2>
          <p className="text-white/60 mb-10 leading-relaxed">
            {programType === "winter-sessions"
              ? "Check your email for the payment instructions. Your spot is held once the e-transfer is received within 48 hours."
              : "Check your email — if you have an active pass, 1 session was deducted automatically. Otherwise, you'll receive payment instructions for your drop-in."}
          </p>
          <Link href="/" className="bg-white text-black font-bold px-10 py-4 rounded-md">
            BACK TO HOME
          </Link>
        </div>
      </div>
    );
  }

  // ── Step 1: Program Type ──────────────────────────────────
  if (step === 1) {
    return (
      <div className="min-h-screen bg-black pt-32 pb-20 px-5">
        <div className="max-w-xl mx-auto">
          <div className="mb-12 text-center">
            <Link href="/" className="inline-flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold uppercase mb-10 transition-all">
              <ArrowLeft className="w-3 h-3" /> Back
            </Link>
            <h1 className="text-5xl font-black mb-3 uppercase tracking-tighter">
              Book <span className="text-white/40">Session</span>
            </h1>
            <p className="text-white/60 text-sm">Choose your session type, then pick a date.</p>
          </div>

          <div className="space-y-3">
            {/* Winter Sessions — Grades 11 & 12 drop-in */}
            <button
              type="button"
              onClick={() => { setProgramType("winter-sessions"); setHasPass(false); setStep(2); }}
              className="w-full text-left p-6 rounded-md border bg-white text-black border-white transition-all group flex items-center justify-between"
            >
              <div>
                <h3 className="font-black text-xl uppercase mb-1">Winter Sessions — Grades 11 &amp; 12</h3>
                <p className="text-sm text-black/50">${TRAINING_11_12.price}/session · Drop in on any day · Dec 21–23 &amp; 28–30</p>
              </div>
              <ArrowRight className="w-5 h-5 text-black/40 group-hover:text-black transition-colors" />
            </button>

            {/* LTS PRO — book a time slot */}
            <Link
              href="/pro#book"
              className="w-full text-left p-6 rounded-md border bg-[#111] border-white/5 hover:border-white/20 transition-all group flex items-center justify-between"
            >
              <div>
                <h3 className="font-black text-xl uppercase text-white mb-1">LTS PRO — Book a Session</h3>
                <p className="text-sm text-white/60">Private training · click into an open time · PRO pass holders book here too</p>
              </div>
              <ArrowRight className="w-5 h-5 text-white/50 group-hover:text-white transition-colors" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 2: Schedule ─────────────────────────────────────
  if (step === 2) {
    return (
      <div className="min-h-screen bg-black pt-32 pb-20 px-5">
        <div className="max-w-xl mx-auto">
          <div className="mb-10 text-center">
            <button onClick={() => setStep(1)} className="inline-flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold uppercase mb-10 transition-all">
              <ArrowLeft className="w-3 h-3" /> Back
            </button>
            <h1 className="text-4xl font-black mb-2 uppercase tracking-tighter">
              {programType === "pro" ? "LTS PRO" : programType === "fall-academy" ? "Fall Academy" : programType === "phase-2" ? "Fall Academy — Phase 2" : programType === "winter-sessions" ? "Winter Sessions" : "Choose Session"}
            </h1>
            <p className="text-white/60 text-sm">Select a date and session from the schedule below.</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-3 flex items-center gap-2">
                <CalendarIcon className="w-3 h-3" /> Available Dates
              </label>
              <Calendar
                selectedDate={preferredDate}
                onSelect={(d) => { setPreferredDate(d); setPreferredTime(""); }}
                availableDates={availableDates}
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-4 block">
                {preferredDate
                  ? `Sessions — ${new Date(preferredDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", weekday: "short" })}`
                  : "Sessions"}
              </label>
              {!preferredDate ? (
                <div className="text-center py-12 border border-dashed border-white/10 rounded-md">
                  <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Select a date above to see available times</p>
                </div>
              ) : sessionsForDate.length > 0 ? (
                <div className="space-y-2">
                  {sessionsForDate.map((c) => {
                    const timeLabel = `${formatTime(c.start_time)} - ${formatTime(c.end_time)}`;
                    const isSel = preferredTime === timeLabel;
                    const focus = c.program === "fall-academy" ? FALL_ACADEMY_FOCUS[c.class_date]
                      : c.program === "phase-2" ? PHASE_2_FOCUS[c.class_date]
                      : null;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setPreferredTime(timeLabel)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all
                          ${isSel ? "bg-white text-black border-white" : "bg-[#111] text-white/60 border-white/5 hover:border-white/15"}`}
                      >
                        {focus ? (
                          <>
                            <div className="flex items-center justify-between mb-1">
                              <span className={`text-xs font-black uppercase tracking-wide ${isSel ? "text-black/50" : "text-white/30"}`}>{c.title}</span>
                              <span className={`text-xs font-bold ${isSel ? "text-black/50" : "text-white/30"}`}>
                                {formatTime(c.start_time)} – {formatTime(c.end_time)}
                              </span>
                            </div>
                            <p className={`font-bold text-base leading-snug ${isSel ? "text-black" : "text-white"}`}>{focus}</p>
                          </>
                        ) : (
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm uppercase">{c.title}</span>
                            <span className={`text-xs font-black ${isSel ? "text-black/60" : "text-white/30"}`}>
                              {formatTime(c.start_time)} – {formatTime(c.end_time)}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 border border-dashed border-white/10 rounded-md">
                  <p className="text-white/40 text-xs font-bold uppercase tracking-widest">No sessions on this date</p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setStep(1)} className="w-1/3 bg-[#111] text-white/70 font-bold py-5 rounded-md border border-white/5">
                BACK
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={!preferredDate || !preferredTime}
                className="flex-1 bg-white text-black font-black py-5 rounded-md flex items-center justify-center gap-2 disabled:opacity-30"
              >
                YOUR INFO <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 3: Info Form ────────────────────────────────────
  return (
    <div className="min-h-screen bg-black pt-32 pb-20 px-5">
      <div className="max-w-xl mx-auto">
        <div className="mb-10 text-center">
          <button onClick={() => setStep(2)} className="inline-flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold uppercase mb-10 transition-all">
            <ArrowLeft className="w-3 h-3" /> Back
          </button>
          <h1 className="text-4xl font-black mb-2 uppercase tracking-tighter">Your Info</h1>
          {preferredDate && (
            <p className="text-white/60 text-sm mt-2">
              {new Date(preferredDate + "T00:00:00").toLocaleDateString("en-US", {
                weekday: "long", month: "long", day: "numeric",
              })}
              {preferredTime ? ` · ${preferredTime}` : ""}
            </p>
          )}
        </div>

        {/* Pass vs. drop-in toggle (not for Winter Sessions, which are drop-in only) */}
        <div className={programType === "winter-sessions" ? "hidden" : "grid grid-cols-2 gap-3 mb-6"}>
          <button
            type="button"
            onClick={() => setHasPass(true)}
            className={`p-4 rounded-2xl border text-left transition-all ${
              hasPass === true ? "bg-white text-black border-white" : "bg-[#111] text-white border-white/10 hover:border-white/25"
            }`}
          >
            <p className="font-black text-sm uppercase">I Have A Pass</p>
            <p className={`text-xs mt-0.5 ${hasPass === true ? "text-black/50" : "text-white/30"}`}>Just need your email</p>
          </button>
          <button
            type="button"
            onClick={() => setHasPass(false)}
            className={`p-4 rounded-2xl border text-left transition-all ${
              hasPass === false ? "bg-white text-black border-white" : "bg-[#111] text-white border-white/10 hover:border-white/25"
            }`}
          >
            <p className="font-black text-sm uppercase">New / Drop-In</p>
            <p className={`text-xs mt-0.5 ${hasPass === false ? "text-black/50" : "text-white/30"}`}>
              ${programType === "pro" ? "85" : programType === "fall-academy" || programType === "phase-2" ? "55" : programType === "winter-sessions" ? TRAINING_11_12.price : "70"} per session
            </p>
          </button>
        </div>

        {hasPass === null && (
          <p className="text-center text-white/40 text-xs font-bold uppercase tracking-widest py-8 border border-dashed border-white/10 rounded-md mb-6">
            Choose an option above to continue
          </p>
        )}

        {hasPass !== null && (
          <form onSubmit={handleSubmit} className="space-y-5">
            {hasPass ? (
              <div>
                <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">Email Address</label>
                <input
                  required
                  type="email"
                  placeholder="JORDAN@EXAMPLE.COM"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                />
                <p className="text-[10px] text-white/25 mt-2 leading-relaxed">
                  Use the same email you bought your pass with — we'll match it automatically and deduct 1 session.
                </p>
                {programType === "phase-2" && (
                  <p className="text-[10px] text-white/60 mt-1.5 leading-relaxed">
                    Sessions left over from your Fall Academy Phase 1 pass carry over automatically, and are used first.
                  </p>
                )}
              </div>
            ) : (
              <>
                <div>
                  <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">Athlete Full Name</label>
                  <input
                    required
                    type="text"
                    placeholder="JORDAN SMITH"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">School</label>
                    <input
                      required
                      type="text"
                      placeholder="RICHMOND SECONDARY"
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                      className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">Grade</label>
                    {programType === "winter-sessions" ? (
                      <select
                        required
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                      >
                        <option value="">SELECT GRADE</option>
                        <option value="Grade 11">GRADE 11</option>
                        <option value="Grade 12">GRADE 12</option>
                      </select>
                    ) : (
                      <input
                        required
                        type="text"
                        placeholder="GRADE 10"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                      />
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">Parent Name</label>
                  <input
                    required
                    type="text"
                    placeholder="MICHAEL SMITH"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">Parent Phone Number</label>
                  <input
                    required
                    type="tel"
                    placeholder="604-000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2 block">Email Address</label>
                  <input
                    required
                    type="email"
                    placeholder="JORDAN@EXAMPLE.COM"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#111] border border-white/5 rounded-md px-6 py-5 text-white font-bold outline-none focus:border-white/20 transition-colors"
                  />
                </div>
              </>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold p-4 rounded-sm text-center">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setStep(2)} className="w-1/3 bg-[#111] text-white/70 font-bold py-5 rounded-md border border-white/5">
                BACK
              </button>
              <button
                type="submit"
                disabled={hasPass ? !email || loading : !name || !parentName || !email || !phone || !school || !grade || loading}
                className="flex-1 bg-white text-black font-black py-5 rounded-md flex items-center justify-center gap-2 disabled:opacity-30"
              >
                {loading ? "BOOKING..." : "CONFIRM BOOKING"}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-center text-xs text-white/40 pt-1">
              No-shows without 24 hours&rsquo; notice are still charged. See our{" "}
              <Link href="/policies" className="underline hover:text-white/60">cancellation policy</Link>.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
