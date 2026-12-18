"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Mail, MapPin } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { ALL_DAYS, CAMPS, TRAINING_11_12, WINTER_ADDRESS, WINTER_LOCATION, WINTER_MAP_URL } from "@/lib/winter-camp";

const BOOK = "/book?program=winter-sessions";

export default function WinterSessionsPage() {
  const track = (label: string) => trackEvent("button_click", "/winter-sessions", label);

  return (
    <div className="min-h-screen bg-black pt-32 pb-24 px-5">
      <div className="max-w-4xl mx-auto">
        {/* Hero */}
        <div className="mb-14">
          <Link href="/" className="inline-flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold uppercase mb-10 transition-all">
            <ArrowLeft className="w-3 h-3" /> Back
          </Link>

          <div className="lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:items-center">
            <div>
              <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.3em] mb-3">{TRAINING_11_12.grades}</p>
              <h1
                className="text-6xl sm:text-7xl mb-4 uppercase tracking-tighter leading-none"
                style={{ fontFamily: '"Vanguard CF Heavy Oblique", sans-serif' }}
              >
                Winter Sessions
              </h1>
              <p className="text-white/70 text-sm font-bold uppercase tracking-widest mb-4">
                December 21–23 &amp; 28–30, 2026
              </p>
              <p className="text-white/60 text-lg leading-relaxed mb-2">
                Open training for Grades 11 and 12 on every day of winter break. Drop in on the days that work for you.
              </p>
              <p className="text-white/80 text-lg font-bold mb-2">
                {TRAINING_11_12.time} · ${TRAINING_11_12.price} a session
              </p>
              <p className="flex items-center gap-1.5 text-white/60 text-sm mb-8">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <a href={WINTER_MAP_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white underline underline-offset-4">
                  {WINTER_LOCATION}, {WINTER_ADDRESS}
                </a>
              </p>

              <Link
                href={BOOK}
                onClick={() => track("winter_sessions_book_top")}
                className="inline-flex items-center justify-center gap-2 bg-white text-black font-black text-sm uppercase tracking-wide px-6 py-3.5 rounded-md hover:bg-white/90 transition-all active:scale-95"
              >
                Book a Session
                <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="text-white/40 text-xs mt-3">No payment today. Pay by e-transfer within 48 hours to hold your spot.</p>
            </div>

            <div className="mt-10 lg:mt-0 relative rounded-md overflow-hidden aspect-[4/5] lg:aspect-[3/4] border border-white/5">
              <Image
                src="/images/phase-2-training.jpg"
                alt="LTS Elite Prep athletes lined up on the court at The Hoop"
                fill
                className="object-cover object-[center_35%]"
                sizes="(max-width: 1024px) 100vw, 40vw"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Schedule */}
        <div className="mb-14">
          <p className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-4">Schedule</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {CAMPS.map((c) => (
              <div key={c.id}>
                <p className="text-xs font-black text-white/70 uppercase tracking-widest mb-3">{c.name}</p>
                <div className="divide-y divide-white/5 bg-[#111] border border-white/5 rounded-md overflow-hidden">
                  {c.days.map((d) => (
                    <div key={d.id} className="px-4 py-3 flex items-center justify-between">
                      <span className="text-white font-bold text-base">{d.long}</span>
                      <span className="text-white/50 text-xs font-bold">{TRAINING_11_12.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="text-white/25 text-xs mt-4">{ALL_DAYS.length} sessions · 2 hours each · All times Pacific.</p>
        </div>

        {/* Pricing */}
        <div className="mb-14">
          <p className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-4">Pricing</p>
          <Link
            href={BOOK}
            onClick={() => track("winter_sessions_book_pricing")}
            className="block sm:max-w-sm rounded-2xl p-6 bg-white text-black hover:bg-white/90 transition-all active:scale-95"
          >
            <p className="text-xs uppercase tracking-widest font-bold mb-2 text-black/50">Drop-In</p>
            <p className="text-3xl font-black mb-2">${TRAINING_11_12.price}</p>
            <p className="text-xs leading-relaxed text-black/60">Per session. Attend any one day or as many as you like.</p>
          </Link>
        </div>

        {/* Camp cross-link */}
        <div className="bg-[#111] border border-white/5 rounded-md p-6 mb-14">
          <p className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-2">Younger athlete?</p>
          <p className="text-white/70 text-sm leading-relaxed mb-4">
            Winter Sessions are separate from the Winter Performance Camps, which are for Grades 4–10.
          </p>
          <Link
            href="/winter-camp"
            onClick={() => track("winter_sessions_to_camp")}
            className="inline-flex items-center gap-2 text-white font-black text-xs uppercase tracking-wide hover:text-white/70 transition-colors"
          >
            See the Winter Performance Camps
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* CTA */}
        <div className="text-center">
          <p className="text-white/50 text-sm mb-5">Pick your days and lock in your spot.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={BOOK}
              onClick={() => track("winter_sessions_book_bottom")}
              className="inline-flex items-center justify-center gap-2 bg-white text-black font-black text-sm uppercase tracking-wide px-8 py-4 rounded-md hover:bg-white/90 transition-all active:scale-95"
            >
              Book a Session
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="mailto:info@ltseliteprep.ca?subject=Winter%20Sessions%20question"
              onClick={() => track("winter_sessions_email")}
              className="inline-flex items-center justify-center gap-2 bg-[#111] border border-white/10 text-white font-black text-sm uppercase tracking-wide px-8 py-4 rounded-md hover:border-white/30 transition-all active:scale-95"
            >
              <Mail className="w-4 h-4" />
              Email Us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
