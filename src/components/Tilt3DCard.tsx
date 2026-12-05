"use client";

import React, { useEffect, useRef, useState } from "react";

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees (kept subtle by default so text stays effortless to read). */
  maxTilt?: number;
}

/**
 * Lightweight mouse-reactive 3D perspective card surface.
 * Uses GPU-composited CSS `perspective` + `rotateX/Y` with a soft specular sheen.
 * Automatically disables motion on coarse/touch pointers and `prefers-reduced-motion`.
 */
export function Tilt3DCard({
  children,
  className = "",
  maxTilt = 3.2,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    setEnabled(!reduced && finePointer);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 2 * maxTilt;
    const rotateX = -(py - 0.5) * 2 * maxTilt;

    el.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`;
    el.style.setProperty("--sheen-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--sheen-y", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--sheen-o", "1");
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0)";
    el.style.setProperty("--sheen-o", "0");
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`tilt-3d-card relative will-change-transform ${className}`}
    >
      {children}
      {enabled && <div className="tilt-3d-sheen pointer-events-none" aria-hidden="true" />}
    </div>
  );
}
