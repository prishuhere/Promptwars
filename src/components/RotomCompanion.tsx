"use client";

import React, { useState } from "react";
import { RotomMood } from "@/lib/tutor/types";

export type RotomModelVariant = "plasma" | "dex";

interface RotomCompanionProps {
  variant: RotomModelVariant;
  mood: RotomMood;
  isLoading: boolean;
  isTyping: boolean;
  focusModeOn: boolean;
  focusNudge: string | null;
  turnCount: number;
  hintCount: number;
  maxAllowedHints: number;
  onDismissNudge?: () => void;
}

const MOOD_META: Record<
  RotomMood,
  { label: string; borderClass: string; auraColor: string }
> = {
  idle: {
    label: "Ready for your trace",
    borderClass: "border-[var(--border-strong)]",
    auraColor: "#38BDF8",
  },
  scanning: {
    label: "Checking checkpoints...",
    borderClass: "border-[var(--accent-cyan)]",
    auraColor: "#0284C7",
  },
  clarifying: {
    label: "Need one more detail",
    borderClass: "border-[var(--accent-amber)]",
    auraColor: "#F59E0B",
  },
  guiding: {
    label: "Hint ready",
    borderClass: "border-[var(--accent-orange)]",
    auraColor: "#F97316",
  },
  guardrail: {
    label: "Stay on Binary Search",
    borderClass: "border-[var(--accent-rose)]",
    auraColor: "#F43F5E",
  },
  complete_mastered: {
    label: "Trace verified",
    borderClass: "border-[var(--accent-emerald)]",
    auraColor: "#10B981",
  },
  complete_developing: {
    label: "Strong recovery",
    borderClass: "border-[var(--accent-cyan)]",
    auraColor: "#38BDF8",
  },
  complete_started: {
    label: "Review the replay",
    borderClass: "border-[var(--accent-amber)]",
    auraColor: "#FBBF24",
  },
};

function PlasmaRotomSvg({
  auraColor,
  pupilX,
  pupilY,
  effectiveMood,
}: {
  auraColor: string;
  pupilX: number;
  pupilY: number;
  effectiveMood: RotomMood;
}) {
  return (
    <svg
      viewBox="0 0 160 130"
      className="relative h-full w-full drop-shadow-sm animate-rotom-float"
      aria-hidden="true"
    >
      <path
        d="M58 67 L32 60 L41 72 L12 69 L36 85 L27 76 L58 80 Z"
        fill="#E8FCFF"
        stroke={auraColor}
        strokeWidth="3"
        strokeLinejoin="round"
        className="animate-rotom-spark"
      />
      <path
        d="M102 67 L128 60 L119 72 L148 69 L124 85 L133 76 L102 80 Z"
        fill="#E8FCFF"
        stroke={auraColor}
        strokeWidth="3"
        strokeLinejoin="round"
        className="animate-rotom-spark"
      />
      <path
        d="M80 7 C84 26 95 39 98 54 C100 66 93 77 86 81 C89 86 87 93 83 96 L80 118 L77 96 C73 93 71 86 74 81 C67 77 60 66 62 54 C65 39 76 26 80 7 Z"
        fill={auraColor}
        opacity="0.72"
      />
      <path
        d="M80 12 C83 28 92 40 94 54 C95 66 89 76 80 77 C71 76 65 66 66 54 C68 40 77 28 80 12 Z"
        fill="#EA580C"
      />
      <ellipse
        cx="74"
        cy="42"
        rx="4"
        ry="7"
        transform="rotate(-14 74 42)"
        fill="#FFFFFF"
        opacity="0.26"
      />
      <circle cx="80" cy="87" r="7.5" fill="#EA580C" />

      <ellipse
        cx="71.5"
        cy="57"
        rx="4.8"
        ry="6.8"
        transform="rotate(-8 71.5 57)"
        fill="#FFFFFF"
      />
      <ellipse
        cx={71.5 + pupilX * 0.6}
        cy={57 + pupilY * 0.6}
        rx="2.6"
        ry="4.2"
        fill="#1565C0"
      />
      <circle
        cx={70.7 + pupilX * 0.6}
        cy={55.3 + pupilY * 0.6}
        r="0.9"
        fill="#FFFFFF"
      />

      <ellipse
        cx="88.5"
        cy="57"
        rx="4.8"
        ry="6.8"
        transform="rotate(8 88.5 57)"
        fill="#FFFFFF"
      />
      <ellipse
        cx={88.5 + pupilX * 0.6}
        cy={57 + pupilY * 0.6}
        rx="2.6"
        ry="4.2"
        fill="#1565C0"
      />
      <circle
        cx={87.7 + pupilX * 0.6}
        cy={55.3 + pupilY * 0.6}
        r="0.9"
        fill="#FFFFFF"
      />

      {effectiveMood === "guardrail" ? (
        <path
          d="M74 68 L77 66 L80 68.5 L83 66 L86 68"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      ) : (
        <path d="M73.5 66.5 Q80 71 86.5 66.5 Z" fill="#FFFFFF" />
      )}
    </svg>
  );
}

function DexRotomSvg({
  pupilX,
  pupilY,
  effectiveMood,
}: {
  pupilX: number;
  pupilY: number;
  effectiveMood: RotomMood;
}) {
  return (
    <svg
      viewBox="0 0 160 130"
      className="relative h-full w-full drop-shadow-sm animate-rotom-float"
      aria-hidden="true"
    >
      <path
        d="M44 65 L35 65 L27 56 L10 59 L14 89 L42 86 L46 76 Z"
        fill="#DF3D26"
        stroke="#22252A"
        strokeWidth="2"
        strokeLinejoin="round"
        className="animate-rotom-spark"
      />
      <ellipse
        cx="25"
        cy="73"
        rx="7.5"
        ry="4.5"
        transform="rotate(-14 25 73)"
        fill="none"
        stroke="#22252A"
        strokeWidth="1.6"
      />
      <path
        d="M116 65 L125 65 L133 56 L150 59 L146 89 L118 86 L114 76 Z"
        fill="#DF3D26"
        stroke="#22252A"
        strokeWidth="2"
        strokeLinejoin="round"
        className="animate-rotom-spark"
      />
      <ellipse
        cx="135"
        cy="73"
        rx="7.5"
        ry="4.5"
        transform="rotate(14 135 73)"
        fill="none"
        stroke="#22252A"
        strokeWidth="1.6"
      />
      <ellipse
        cx="65"
        cy="111"
        rx="9"
        ry="5.5"
        transform="rotate(-18 65 111)"
        fill="#D63720"
        stroke="#22252A"
        strokeWidth="1.8"
      />
      <ellipse
        cx="95"
        cy="111"
        rx="9"
        ry="5.5"
        transform="rotate(18 95 111)"
        fill="#D63720"
        stroke="#22252A"
        strokeWidth="1.8"
      />
      <path
        d="M80 7 C84 7 87 19 88 30 L114 44 C119 47 119 54 114 58 L112 96 C111 104 104 109 80 109 C56 109 49 104 48 96 L46 58 C41 54 41 47 46 44 L72 30 C73 19 76 7 80 7 Z"
        fill="#DF3D26"
        stroke="#22252A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse
        cx="78"
        cy="20"
        rx="1.8"
        ry="6.5"
        fill="#FF9B87"
        opacity="0.7"
      />
      <circle cx="52" cy="48" r="1.4" fill="#1F242B" />
      <circle cx="51" cy="56" r="1.4" fill="#1F242B" />
      <circle cx="108" cy="48" r="1.4" fill="#1F242B" />
      <circle cx="109" cy="56" r="1.4" fill="#1F242B" />
      <path d="M58 55 Q80 46 102 55 L100 66 Q80 57 60 66 Z" fill="#2B2E34" />
      <rect
        x="57"
        y="64"
        width="46"
        height="38"
        rx="8"
        fill="#F4FAFF"
        stroke="#22252A"
        strokeWidth="1.8"
      />
      <circle cx="78" cy="80" r="14" fill="#72C6EB" opacity="0.9" />
      <path d="M87 89 L98 100 L93 102 L83 92 Z" fill="#72C6EB" />

      <ellipse
        cx="64"
        cy="58"
        rx="6.2"
        ry="8.5"
        fill="#FFFFFF"
        stroke="#22252A"
        strokeWidth="1.5"
      />
      <ellipse
        cx={64 + pupilX * 0.7}
        cy={58 + pupilY * 0.7}
        rx="3.3"
        ry="5.2"
        fill="#1565C0"
      />
      <circle
        cx={63 + pupilX * 0.7}
        cy={56 + pupilY * 0.7}
        r="1.1"
        fill="#FFFFFF"
      />

      <ellipse
        cx="96"
        cy="58"
        rx="6.2"
        ry="8.5"
        fill="#FFFFFF"
        stroke="#22252A"
        strokeWidth="1.5"
      />
      <ellipse
        cx={96 + pupilX * 0.7}
        cy={58 + pupilY * 0.7}
        rx="3.3"
        ry="5.2"
        fill="#1565C0"
      />
      <circle
        cx={95 + pupilX * 0.7}
        cy={56 + pupilY * 0.7}
        r="1.1"
        fill="#FFFFFF"
      />

      {effectiveMood === "guardrail" ? (
        <path
          d="M71 76 L75 73.5 L80 76.5 L85 73.5 L89 76"
          fill="none"
          stroke="#22252A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M71 72 Q80 78 89 72 Q87 80 80 80 Q73 80 71 72 Z"
          fill="#FFFFFF"
          stroke="#22252A"
          strokeWidth="1.4"
        />
      )}
    </svg>
  );
}

export function RotomCompanion({
  variant,
  mood,
  isLoading,
  isTyping,
  focusModeOn,
  focusNudge,
  turnCount,
  hintCount,
  maxAllowedHints,
  onDismissNudge,
}: RotomCompanionProps) {
  const [minimized, setMinimized] = useState(false);

  const effectiveMood: RotomMood = focusNudge
    ? "guardrail"
    : isLoading
    ? "scanning"
    : mood;
  const meta = MOOD_META[effectiveMood];

  // Pupils look slightly up-left toward the main workspace from bottom-right dock
  const pupilShiftX = isLoading ? 0 : isTyping ? -2.2 : -1.2;
  const pupilShiftY = isLoading ? -0.8 : isTyping ? -1.8 : -0.9;

  const statusText = focusNudge
    ? focusNudge
    : isTyping
    ? "Following your trace..."
    : focusModeOn
    ? `Deep Focus · ${meta.label}`
    : meta.label;

  return (
    <aside
      aria-label="Rotom learning companion"
      className="fixed bottom-4 right-4 z-40 flex items-end gap-2.5 pointer-events-none select-none"
    >
      <div className="pointer-events-auto flex items-end gap-2.5">
        {(!minimized || Boolean(focusNudge)) && (
          <div
            role="status"
            aria-live="polite"
            className={`${
              focusNudge ? "block" : "hidden md:block"
            } max-w-[220px] rounded-xl border bg-[var(--bg-card)]/95 px-3 py-2 text-xs shadow-[var(--shadow-card)] backdrop-blur-md transition-colors ${meta.borderClass}`}
          >
            <div className="flex items-center justify-between gap-3 mb-0.5">
              <span className="font-display font-semibold text-[var(--text-primary)]">
                Rotom
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                T{turnCount}/3 · H{hintCount}/{maxAllowedHints}
              </span>
            </div>
            <p
              className={`text-xs leading-snug text-[var(--text-secondary)] ${
                focusNudge ? "whitespace-normal" : "truncate"
              }`}
            >
              {statusText}
            </p>
            {focusNudge && onDismissNudge && (
              <button
                type="button"
                onClick={onDismissNudge}
                className="mt-1.5 text-xs font-semibold text-[var(--accent-orange)] hover:underline cursor-pointer"
              >
                Back on track
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMinimized((v) => !v)}
          aria-label={minimized ? "Show Rotom status" : "Hide Rotom status"}
          title={minimized ? "Show Rotom status" : "Hide Rotom status"}
          className="group relative flex h-12 w-14 sm:h-14 sm:w-16 items-center justify-center rounded-full cursor-pointer"
        >
          <span
            className="absolute inset-1.5 rounded-full blur-md animate-rotom-pulse"
            style={{ backgroundColor: `${meta.auraColor}30` }}
          />
          {variant === "plasma" ? (
            <PlasmaRotomSvg
              auraColor={meta.auraColor}
              pupilX={pupilShiftX}
              pupilY={pupilShiftY}
              effectiveMood={effectiveMood}
            />
          ) : (
            <DexRotomSvg
              pupilX={pupilShiftX}
              pupilY={pupilShiftY}
              effectiveMood={effectiveMood}
            />
          )}
        </button>
      </div>
    </aside>
  );
}
