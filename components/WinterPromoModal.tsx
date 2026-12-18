"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

const SEEN_KEY = "lts_winter_promo_seen";
const SHOW_DELAY_MS = 2000;

export default function WinterPromoModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(SEEN_KEY)) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(SEEN_KEY, "1");
      setOpen(true);
      trackEvent("button_click", "/", "winter_promo_shown");
    }, SHOW_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm px-5"
      onClick={() => setOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#111] border border-white/10 rounded-md p-8 sm:p-10 animate-fade-up"
      >
        <button
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="absolute top-5 right-5 text-white/50 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.25em] uppercase text-white/60 mb-5"><span className="h-px w-8 bg-white/35" />Dec 21–23 &amp; Dec 28–30</p>

        <h2
          className="text-4xl sm:text-5xl uppercase tracking-tighter leading-none mb-4"
          style={{ fontFamily: '"Vanguard CF Heavy Oblique", sans-serif' }}
        >
          Winter <span className="text-white">Performance Camps</span>
        </h2>

        <p className="text-white/70 leading-relaxed mb-6">
          Basketball skill development plus strength and conditioning every day, for Grades 4–10 at
          The Hoop. Pick one day, three days, or all six.
        </p>

        <div className="flex items-center gap-3 mb-8 text-sm">
          <span className="font-black text-white">From $99 a day</span>
          <span className="text-white/40">·</span>
          <span className="font-black text-white">All six days $449</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/winter-camp"
            onClick={() => {
              trackEvent("button_click", "/", "winter_promo_click");
              setOpen(false);
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-white text-black font-black text-sm uppercase tracking-wide px-6 py-3.5 rounded-md hover:bg-white/90 transition-all active:scale-95"
          >
            Reserve My Spot
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setOpen(false)}
            className="px-6 py-3.5 rounded-md text-sm font-bold text-white/60 hover:text-white transition-colors"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
