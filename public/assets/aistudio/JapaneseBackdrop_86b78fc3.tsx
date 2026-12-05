"use client";

import React, { useEffect, useRef } from "react";

const PETALS = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 41 + 7) % 100,
  delay: -(i * 1.9),
  dur: 15 + (i % 5) * 3,
  size: 7 + (i % 4) * 3,
}));

/** Fixed, non-interactive Japanese-inspired background: sun, seigaiha waves,
 *  torii, vertical kanji, drifting sakura and a pointer-following glow. */
export function JapaneseBackdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = window.innerWidth / 2, ty = window.innerHeight / 3, x = tx, y = ty, raf = 0;
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; };
    const tick = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="jp-backdrop">
      <div className="jp-spot" />
      <div className="jp-sun" />
      <span className="jp-kanji" style={{ right: "3vw", top: "12vh", fontSize: "clamp(70px,13vw,190px)" }}>二分探索</span>
      <span className="jp-kanji" style={{ left: "1.5vw", top: "46vh", fontSize: "clamp(28px,4vw,56px)", animationDelay: "-5s" }}>ロトム先生</span>
      <span className="jp-kanji" style={{ right: "17vw", bottom: "20vh", fontSize: "clamp(40px,7vw,100px)", animationDelay: "-9s" }}>学</span>
      <svg className="jp-torii" viewBox="0 0 120 100">
        <path fill="currentColor" d="M6 14Q60 26 114 14L118 6Q60 18 2 6ZM16 30H104V37H16ZM28 30V98H36V30ZM84 30V98H92V30ZM56 20H64V30H56Z" />
      </svg>
      <div className="jp-waves"><i /></div>
      {PETALS.map((p, i) => (
        <span key={i} className="jp-petal" style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}
