"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Loader2 } from "lucide-react";
import { trackEvent, getSessionId, getAttribution } from "@/lib/analytics";
import {
  PRO_PRODUCTS, PRO_PRODUCT_IDS, formatTime, longDate, slotInfo, startsFor,
  type ProProductId, type ProTaken, type ProWindow,
} from "@/lib/pro-slots";

const INPUT =
  "w-full bg-[#0a0a0a] border border-white/5 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-white/20 transition-colors";
const LABEL = "text-[10px] font-black text-white/30 uppercase tracking-widest mb-2 block";

type Data = { windows: ProWindow[]; taken: ProTaken[]; now: { date: string; minutes: number } };
type Option = { windowId: string; start: number; end: number; booked: number; left: number; capacity: number };
type Done = { athlete: string; email: string; date: string; label: string; sessionType: string; length: number; price: number; hasPass: boolean; sessionsLeft: number | null };

export default function ProBooking() {
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState("");
  const [productId, setProductId] = useState<ProProductId>("private-60");
  const [date, setDate] = useState("");
  const [start, setStart] = useState<number | null>(null);

  const [hasPass, setHasPass] = useState(false);
  const [athleteName, setAthleteName] = useState("");
  const [school, setSchool] = useState("");
  const [grade, setGrade] = useState("");
  const [parentName, setParentName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [details, setDetails] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [applied, setApplied] = useState<{ code: string; label: string; percent: number; price: number } | null>(null);
  const [codeMsg, setCodeMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/pro-slots", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setData(await res.json());
      setLoadError("");
    } catch {
      setLoadError("We couldn't load available times. Please refresh, or use the request form below.");
    }
  }
  useEffect(() => { load(); }, []);

  const product = PRO_PRODUCTS[productId];
  const { length, price, kind, name: sessionType } = product;

  // Every bookable start time for the chosen session, grouped by date.
  const byDate = useMemo(() => {
    const map = new Map<string, Option[]>();
    if (!data) return map;
    for (const w of data.windows) {
      for (const s of startsFor(w, length)) {
        const e = s + length;
        if (w.date === data.now.date && s <= data.now.minutes) continue; // already started today
        const info = slotInfo(w.date, s, e, kind, data.taken);
        if (!info.available) continue;
        const list = map.get(w.date) || [];
        list.push({ windowId: w.id, start: s, end: e, booked: info.booked, left: info.left, capacity: info.capacity });
        map.set(w.date, list);
      }
    }
    for (const list of map.values()) list.sort((a, b) => a.start - b.start);
    return new Map([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
  }, [data, length, kind]);

  const dates = [...byDate.keys()];
  const options = byDate.get(date) || [];
  const picked = options.find((o) => o.start === start) || null;

  // Drop a chosen date/time that no longer exists (e.g. after switching session type or a refresh).
  useEffect(() => {
    if (date && !byDate.has(date)) { setDate(""); setStart(null); }
    else if (start !== null && !options.some((o) => o.start === start)) setStart(null);
  }, [byDate, date, start, options]);

  async function applyCode(forProduct: ProProductId = productId) {
    setChecking(true);
    setCodeMsg("");
    setApplied(null);
    try {
      const res = await fetch("/api/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeInput, product: forProduct }),
      });
      const d = await res.json();
      if (d.valid) setApplied({ code: d.code, label: d.label, percent: d.percent, price: d.price });
      else setCodeMsg(d.error || "That code isn't valid");
    } catch {
      setCodeMsg("Couldn't check that code. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  // Switching session type changes the price, so re-check any code that's been entered.
  useEffect(() => {
    if (codeInput.trim()) applyCode(productId);
    else setApplied(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const codePending = !hasPass && !!codeInput.trim() && !applied;
  const shownPrice = !hasPass && applied ? applied.price : price;
  const canSubmit = !!picked && !!email && !codePending && (hasPass || (athleteName && school && grade && parentName && phone));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/pro-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date, start: picked.start, product: productId, hasPass, athleteName, school, grade, parentName, email, phone, details,
          discountCode: hasPass ? "" : codeInput.trim(),
          sessionId: getSessionId(), attribution: getAttribution(),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        if (d.code === "NO_PASS_FOUND") { setHasPass(false); setError(d.error); return; }
        if (d.code === "BAD_CODE") { setApplied(null); setCodeMsg(d.error); }
        if (d.code === "SLOT_TAKEN") { setStart(null); await load(); }
        throw new Error(d.error || "Booking failed");
      }
      trackEvent("button_click", "/pro", "pro_booked");
      setDone({
        athlete: athleteName || "your athlete", email, date: d.date, label: d.label,
        sessionType: d.sessionType, length: d.length, price: d.price, hasPass: d.hasPass, sessionsLeft: d.sessionsLeft,
      });
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please email info@ltseliteprep.ca");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="bg-[#111] border border-white/5 rounded-md p-8 sm:p-10 text-center">
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-5">
          <Check className="w-8 h-8 text-black" />
        </div>
        <h3 className="text-3xl font-black uppercase mb-3">You&rsquo;re booked</h3>
        <p className="text-white/60 leading-relaxed mb-1">
          <strong className="text-white">{longDate(done.date)}</strong>
        </p>
        <p className="text-white/60 mb-5">{done.label} &middot; {done.sessionType}, {done.length} min &middot; The Hoop, Richmond</p>
        {done.hasPass ? (
          <p className="text-white/70 text-sm">1 session taken from your LTS PRO pass{done.sessionsLeft !== null ? ` (${done.sessionsLeft} left)` : ""}.</p>
        ) : (
          <div className="bg-black border border-white/10 rounded-md p-5 text-sm text-left max-w-sm mx-auto">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-2">{done.price === 0 ? "Payment" : "To confirm your time"}</p>
            <p className="text-white/80 leading-relaxed">
              {done.price === 0 ? (
                <>No payment needed. Your code covers this session.</>
              ) : (
                <>E-transfer <strong className="text-white">${done.price}</strong> to <strong className="text-white">info@ltseliteprep.ca</strong> within 48 hours. Note: &ldquo;{done.athlete} &mdash; LTS PRO&rdquo;.</>
              )}
            </p>
          </div>
        )}
        <p className="text-white/50 text-xs mt-4">Details are on their way to {done.email}.</p>
        <Link href="/" className="inline-block mt-6 text-white/70 hover:text-white text-xs font-bold uppercase underline underline-offset-4">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="bg-[#111] border border-white/5 rounded-md p-6 sm:p-10">
      {/* 1. session type */}
      <p className={LABEL}>1. Session type</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        {PRO_PRODUCT_IDS.map((id) => {
          const p = PRO_PRODUCTS[id];
          const on = id === productId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setProductId(id)}
              className={`rounded-2xl px-5 py-4 text-left border transition-all ${on ? "bg-white text-black border-white" : "bg-[#0a0a0a] text-white border-white/5 hover:border-white/20"}`}
            >
              <span className="block font-black uppercase text-sm">{p.name}</span>
              <span className={`block text-xs font-bold ${on ? "text-black/60" : "text-white/50"}`}>
                {p.length} min &middot; ${p.price}
              </span>
              <span className={`block text-[11px] mt-1 ${on ? "text-black/50" : "text-white/30"}`}>{p.blurb}</span>
            </button>
          );
        })}
      </div>

      {/* 2. date */}
      <p className={LABEL}>2. Pick a day</p>
      {!data && !loadError && (
        <p className="flex items-center gap-2 text-white/60 text-sm mb-8"><Loader2 className="w-4 h-4 animate-spin" /> Loading times...</p>
      )}
      {loadError && <p className="text-red-400 text-sm font-bold mb-8">{loadError}</p>}
      {data && dates.length === 0 && (
        <p className="text-white/70 text-sm mb-8">No open times right now for a {sessionType.toLowerCase()} {length} minute session. Try another session type, or send us your availability with the request form below.</p>
      )}
      {dates.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mb-8">
          {dates.map((d) => {
            const on = d === date;
            const dt = new Date(d + "T12:00:00");
            return (
              <button
                key={d}
                type="button"
                onClick={() => { setDate(d); setStart(null); trackEvent("button_click", "/pro", "pro_pick_date"); }}
                className={`rounded-2xl py-3 text-center border transition-all ${on ? "bg-white text-black border-white" : "bg-[#0a0a0a] text-white border-white/5 hover:border-white/20"}`}
              >
                <span className={`block text-[10px] font-black uppercase tracking-widest ${on ? "text-black/50" : "text-white/40"}`}>
                  {dt.toLocaleDateString("en-US", { weekday: "short" })}
                </span>
                <span className="block text-lg font-black leading-tight">{dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. time */}
      {date && (
        <>
          <p className={LABEL}>3. Pick a time &middot; {longDate(date)}</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mb-2">
            {options.map((o) => {
              const on = o.start === start;
              return (
                <button
                  key={o.start}
                  type="button"
                  onClick={() => { setStart(o.start); setError(""); }}
                  className={`rounded-2xl py-3 px-2 text-center border transition-all ${on ? "bg-white text-black border-white" : "bg-[#0a0a0a] text-white border-white/5 hover:border-white/20"}`}
                >
                  <span className="block font-black text-sm">{formatTime(o.start)}</span>
                  {o.booked > 0 && (
                    <span className={`block text-[10px] font-bold mt-0.5 ${on ? "text-black/50" : "text-white/40"}`}>
                      {o.left} spot{o.left === 1 ? "" : "s"} left
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {picked && (
            <p className="flex items-center gap-2 text-white/70 text-xs mb-8">
              <Clock className="w-3.5 h-3.5" /> {formatTime(picked.start)} &ndash; {formatTime(picked.end)} &middot; {sessionType}, {length} min
              {picked.capacity > 1 ? (picked.booked > 0 ? ` · small group, ${picked.booked} of ${picked.capacity} spots taken` : ` · small group, up to ${picked.capacity} athletes`) : " · just your athlete"}
            </p>
          )}
          {!picked && <div className="mb-8" />}
        </>
      )}

      {/* 4. details */}
      {picked && (
        <form onSubmit={submit} className="space-y-5 border-t border-white/5 pt-8">
          <p className={LABEL}>4. Your info</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { v: true, title: "I Have a PRO Pass", sub: "Just need your email" },
              { v: false, title: "Single Session", sub: `$${price} · ${sessionType.toLowerCase()}` },
            ].map((o) => (
              <button
                key={o.title}
                type="button"
                onClick={() => { setHasPass(o.v); setError(""); }}
                className={`rounded-2xl px-5 py-4 text-left border transition-all ${hasPass === o.v ? "bg-white text-black border-white" : "bg-[#0a0a0a] text-white border-white/5 hover:border-white/20"}`}
              >
                <span className="block font-black uppercase text-sm">{o.title}</span>
                <span className={`block text-xs font-bold ${hasPass === o.v ? "text-black/50" : "text-white/40"}`}>{o.sub}</span>
              </button>
            ))}
          </div>

          {hasPass ? (
            <div>
              <label className={LABEL}>Email Address</label>
              <input required type="email" placeholder="PARENT@EXAMPLE.COM" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
              <p className="text-[10px] text-white/25 mt-2 leading-relaxed">
                Use the email you bought your pass with. One session is taken from your pass when you book.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className={LABEL}>Athlete Name</label>
                <input required type="text" placeholder="JORDAN SMITH" value={athleteName} onChange={(e) => setAthleteName(e.target.value)} className={INPUT} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL}>School</label>
                  <input required type="text" placeholder="RICHMOND SECONDARY" value={school} onChange={(e) => setSchool(e.target.value)} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL}>Grade</label>
                  <input required type="text" placeholder="GRADE 10" value={grade} onChange={(e) => setGrade(e.target.value)} className={INPUT} />
                </div>
              </div>
              <div>
                <label className={LABEL}>Parent Name</label>
                <input required type="text" placeholder="MICHAEL SMITH" value={parentName} onChange={(e) => setParentName(e.target.value)} className={INPUT} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL}>Email Address</label>
                  <input required type="email" placeholder="PARENT@EXAMPLE.COM" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL}>Parent Phone Number</label>
                  <input required type="tel" placeholder="604-000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} className={INPUT} />
                </div>
              </div>
            </>
          )}

          <div>
            <label className={LABEL}>Anything we should know? (Optional)</label>
            <textarea rows={2} placeholder="POSITION, GOALS, SKILLS TO WORK ON" value={details} onChange={(e) => setDetails(e.target.value)} className={`${INPUT} resize-none`} />
          </div>

          {!hasPass && (
            <div>
              <label className={LABEL}>Discount code (optional)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  autoComplete="off"
                  placeholder="ENTER CODE"
                  value={codeInput}
                  onChange={(e) => { setCodeInput(e.target.value); setApplied(null); setCodeMsg(""); }}
                  className={`${INPUT} uppercase`}
                />
                <button
                  type="button"
                  onClick={() => applyCode()}
                  disabled={!codeInput.trim() || checking}
                  className="shrink-0 border border-white/40 text-white font-black text-sm px-6 rounded-md hover:bg-white hover:text-black transition-colors disabled:opacity-30"
                >
                  {checking ? "..." : "APPLY"}
                </button>
              </div>
              {applied && (
                <p className="text-emerald-400 text-xs font-bold mt-2">
                  {applied.label}: {applied.percent}% off applied. Your total is {applied.price === 0 ? "free" : `${applied.price}`}.
                </p>
              )}
              {codeMsg && !applied && <p className="text-red-400 text-xs font-bold mt-2">{codeMsg}</p>}
              {codePending && !codeMsg && !checking && <p className="text-white/50 text-xs mt-2">Press Apply to use this code, or clear the field.</p>}
            </div>
          )}

          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold p-4 rounded-sm text-center">{error}</div>}

          <button
            type="submit"
            disabled={!canSubmit || submitting}
            className="w-full bg-white text-black font-black py-5 rounded-md flex items-center justify-center gap-2 disabled:opacity-30 mt-2"
          >
            {submitting ? "BOOKING..." : hasPass ? "BOOK WITH MY PASS" : shownPrice === 0 ? "CONFIRM BOOKING — FREE" : `CONFIRM BOOKING — ${shownPrice}`}
            {!submitting && <ArrowRight className="w-5 h-5" />}
          </button>
          <p className="text-center text-xs text-white/40 leading-relaxed">
            Single sessions are paid by e-transfer after booking. No-shows without 24 hours&rsquo; notice are still charged a session. See our{" "}
            <Link href="/policies" className="underline hover:text-white/60">cancellation policy</Link>.
          </p>
        </form>
      )}
    </div>
  );
}
