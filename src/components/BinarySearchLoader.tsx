"use client";

import React, { useEffect, useState } from "react";

interface BinarySearchLoaderProps {
  label?: string;
  sublabel?: string;
  variant?: "card" | "compact";
}

export const LOADER_PREVIEW_ARRAY = [4, 9, 15, 22, 28, 35, 41, 49, 63] as const;
const ARR = LOADER_PREVIEW_ARRAY;
// Illustrative live binary search for 35 (distinct from the official practice problem):
const FRAMES = [
  { lo: 0, hi: 8, mid: 4, found: false, jp: "探索中" },
  { lo: 5, hi: 8, mid: 6, found: false, jp: "半分に絞る" },
  { lo: 5, hi: 5, mid: 5, found: false, jp: "あと少し" },
  { lo: 5, hi: 5, mid: 5, found: true, jp: "見つけた！" },
  { lo: 0, hi: 8, mid: -1, found: false, jp: "もう一度" },
] as const;

function Enso({ size, glyph }: { size: number; glyph: string }) {
  return (
    <div className="enso" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 48 48" className="enso-spin">
        <circle cx="24" cy="24" r="20" className="enso-track" />
        <circle cx="24" cy="24" r="20" className="enso-brush" />
      </svg>
      <span className="enso-glyph font-display" style={{ fontSize: size * 0.42 }}>{glyph}</span>
    </div>
  );
}

export function BinarySearchLoader({
  label = "Analyzing Binary Search trace",
  sublabel,
  variant = "card",
}: BinarySearchLoaderProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % FRAMES.length), 850);
    return () => window.clearInterval(id);
  }, []);

  const f = FRAMES[step];

  if (variant === "compact") {
    return (
      <div role="status" aria-live="polite" className="loader-shell inline-flex items-center gap-3 rounded-2xl px-3.5 py-2.5 animate-scale-pop">
        <Enso size={30} glyph="考" />
        <div className="leading-tight">
          <span className="block text-xs font-medium text-[var(--text-primary)]">{label}</span>
          <span className="block text-[10px] tracking-widest text-[var(--accent-orange)] font-display">{f.jp}</span>
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="loader-shell relative overflow-hidden rounded-2xl px-5 py-4 animate-fade-slide-up">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden">
        <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-[var(--accent-orange)] to-transparent animate-shimmer-slide" />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <Enso size={64} glyph="探" />
        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">{label}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {sublabel ?? "Halving the search space"}
              <span className="ml-2 font-display tracking-widest text-[var(--accent-orange)]">{f.jp}</span>
            </p>
          </div>
          <div aria-hidden="true" className="flex gap-1.5 overflow-hidden pb-5">
            {ARR.map((v, i) => {
              const inRange = i >= f.lo && i <= f.hi;
              const isMid = i === f.mid;
              const cls = f.found && isMid ? "tile-found" : isMid ? "tile-mid" : inRange ? "tile-on" : "tile-off";
              return (
                <div key={v} className={`bsl-tile font-mono ${cls}`}>
                  {v}
                  {isMid && <em className="bsl-tag">{f.found ? "発" : "中"}</em>}
                  {!isMid && i === f.lo && inRange && <em className="bsl-tag bsl-dim">低</em>}
                  {!isMid && i === f.hi && inRange && <em className="bsl-tag bsl-dim">高</em>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
