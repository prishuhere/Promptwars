"use client";

import React, { useState } from "react";
import { Box, Layers } from "lucide-react";
import { BinarySearch3DStage } from "./BinarySearch3DStage";

export type ArrowStageDirection = "go-right" | "go-left" | "found" | "absent";

export interface BinarySearchArrowStageProps {
  array: readonly number[];
  target: number;
  low: number;
  high: number;
  mid: number | null;
  direction: ArrowStageDirection;
  ariaLabel?: string;
  compact?: boolean;
  defaultView?: "3d" | "2d";
}

/**
 * Arrow-driven Binary Search array visualizer supporting:
 * - Interactive 3D WebGL Arena (orbit, zoom, camera presets, spring-gliding 3D L/M/H arrows & curved 3D jump arrows)
 * - Classic 2D animated SVG arrow diagram
 */
export function BinarySearchArrowStage({
  array,
  target,
  low,
  high,
  mid,
  direction,
  ariaLabel = "Animated Binary Search pointers and directional arrows",
  compact = false,
  defaultView = "3d",
}: BinarySearchArrowStageProps) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">(defaultView);
  const n = array.length;
  if (n === 0) return null;

  const hasRange = direction !== "absent" && low <= high && low >= 0 && high < n;
  const clampedLow = Math.max(0, Math.min(n - 1, low));
  const clampedHigh = Math.max(0, Math.min(n - 1, high));
  const hasMid = mid !== null && mid >= 0 && mid < n;

  // Percentage center of a tile at index i across n equal columns
  const centerPct = (idx: number) => ((idx + 0.5) / n) * 100;

  const lowPct = hasRange ? centerPct(clampedLow) : centerPct(clampedLow);
  const highPct = hasRange ? centerPct(clampedHigh) : centerPct(clampedHigh);
  const midPct = hasMid ? centerPct(mid) : 50;

  // Avoid overlapping L / M / H arrow labels when two pointers share the same index
  const sameLowMid = hasRange && hasMid && clampedLow === mid;
  const sameHighMid = hasRange && hasMid && clampedHigh === mid;
  const sameLowHigh = hasRange && clampedLow === clampedHigh;

  const lowOffsetX = sameLowMid && sameHighMid ? -18 : sameLowMid || sameLowHigh ? -13 : 0;
  const highOffsetX = sameLowMid && sameHighMid ? 18 : sameHighMid || sameLowHigh ? 13 : 0;

  // SVG viewBox coordinates (0..1000 horizontal) for crisp curved jump arrows
  const toSvgX = (idx: number) => ((idx + 0.5) / n) * 1000;
  const midX = hasMid ? toSvgX(mid) : 500;
  const nextLowIdx = hasMid ? Math.min(n - 1, mid + 1) : clampedLow;
  const nextHighIdx = hasMid ? Math.max(0, mid - 1) : clampedHigh;
  const nextLowX = toSvgX(nextLowIdx);
  const nextHighX = toSvgX(nextHighIdx);

  // Range beam geometry in %
  const rangeLeftPct = hasRange ? (clampedLow / n) * 100 : 0;
  const rangeWidthPct = hasRange ? ((clampedHigh - clampedLow + 1) / n) * 100 : 0;

  const midVal = hasMid ? array[mid] : null;

  const captionBar = (
    <div className="flex items-center justify-center pt-1">
      {direction === "go-right" && hasMid && midVal !== null && (
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--accent-cyan)] animate-fade-slide-up">
          <span>
            {target} &gt; {midVal}
          </span>
          <span aria-hidden="true" className="animate-arrow-nudge-right inline-block">
            →
          </span>
          <span>
            Discard left half · Jump <strong>low = {mid + 1}</strong>
          </span>
        </span>
      )}
      {direction === "go-left" && hasMid && midVal !== null && (
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--accent-amber)] animate-fade-slide-up">
          <span>
            Jump <strong>high = {mid - 1}</strong> · Discard right half
          </span>
          <span aria-hidden="true" className="animate-arrow-nudge-left inline-block">
            ←
          </span>
          <span>
            {target} &lt; {midVal}
          </span>
        </span>
      )}
      {direction === "found" && hasMid && midVal !== null && (
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] font-bold text-[var(--accent-emerald)] animate-fade-slide-up">
          <span>↑</span>
          <span>
            Exact match! array[{mid}] = {midVal} = target ({target})
          </span>
        </span>
      )}
      {direction === "absent" && (
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] font-bold text-[var(--accent-rose)] animate-fade-slide-up">
          <span>
            Pointers crossed (low {low} &gt; high {high}) · 0 slots left · Return -1
          </span>
        </span>
      )}
    </div>
  );

  return (
    <div role="region" aria-label={ariaLabel} className="space-y-2 select-none">
      {/* Compact 3D / 2D Stage Switcher */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          {viewMode === "3d" ? "Interactive 3D Arena" : "2D Arrow Diagram"}
        </span>
        <div
          role="group"
          aria-label="Visualizer dimension"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            aria-pressed={viewMode === "3d"}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
              viewMode === "3d"
                ? "bg-[var(--accent-orange)] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Box className="h-3 w-3" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            aria-pressed={viewMode === "2d"}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
              viewMode === "2d"
                ? "bg-[var(--accent-cyan)] text-[#041824]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Layers className="h-3 w-3" />
            <span>2D</span>
          </button>
        </div>
      </div>

      {viewMode === "3d" ? (
        <div className="space-y-1.5">
          <BinarySearch3DStage
            array={array}
            target={target}
            low={low}
            high={high}
            mid={mid}
            direction={direction}
            heightClassName={compact ? "h-[250px] sm:h-[285px]" : "h-[275px] sm:h-[315px]"}
          />
          {captionBar}
        </div>
      ) : (
        <div className="space-y-1.5">
          {/* 1. Top Gliding Pointer Arrows Track (L, M, H) */}
          <div className="relative h-10 w-full" aria-hidden="true">
            {hasRange && (
              <>
                {/* LOW gliding pointer arrow */}
                <div
                  className="absolute top-0 flex flex-col items-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{
                left: `${lowPct}%`,
                transform: `translateX(calc(-50% + ${lowOffsetX}px))`,
              }}
            >
              <span className="font-mono text-[10px] font-bold tracking-tight text-[var(--accent-cyan)] leading-none">
                L={clampedLow}
              </span>
              <svg
                width="14"
                height="20"
                viewBox="0 0 14 20"
                className="mt-0.5 text-[var(--accent-cyan)]"
              >
                <line
                  x1="7"
                  y1="1"
                  x2="7"
                  y2="14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M3 11L7 16.5L11 11"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* HIGH gliding pointer arrow */}
            <div
              className="absolute top-0 flex flex-col items-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{
                left: `${highPct}%`,
                transform: `translateX(calc(-50% + ${highOffsetX}px))`,
              }}
            >
              <span className="font-mono text-[10px] font-bold tracking-tight text-[var(--accent-amber)] leading-none">
                H={clampedHigh}
              </span>
              <svg
                width="14"
                height="20"
                viewBox="0 0 14 20"
                className="mt-0.5 text-[var(--accent-amber)]"
              >
                <line
                  x1="7"
                  y1="1"
                  x2="7"
                  y2="14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M3 11L7 16.5L11 11"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </>
        )}

        {/* MID gliding pointer arrow */}
        {hasMid && (
          <div
            className="absolute top-0 z-10 flex flex-col items-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            style={{
              left: `${midPct}%`,
              transform: "translateX(-50%)",
            }}
          >
            <span
              className={`font-mono text-[10px] font-extrabold tracking-tight leading-none ${
                direction === "found"
                  ? "text-[var(--accent-emerald)]"
                  : "text-[var(--accent-orange)]"
              }`}
            >
              M={mid}
            </span>
            <svg
              width="16"
              height="22"
              viewBox="0 0 16 22"
              className={`mt-0.5 animate-pointer-bounce ${
                direction === "found"
                  ? "text-[var(--accent-emerald)]"
                  : "text-[var(--accent-orange)]"
              }`}
            >
              <line
                x1="8"
                y1="1"
                x2="8"
                y2="15"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M3.5 11.5L8 17.5L12.5 11.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

        {/* Absent crossed pointers indicator */}
        {direction === "absent" && (
          <div className="absolute inset-x-0 top-1 flex items-center justify-center gap-2 font-mono text-[11px] font-bold text-[var(--accent-rose)] animate-fade-slide-up">
            <span>← high={high}</span>
            <span className="opacity-60">×</span>
            <span>low={low} →</span>
          </div>
        )}
      </div>

      {/* 2. Active Search Range Bracket Beam */}
      <div className="relative h-2 w-full" aria-hidden="true">
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--border-subtle)]/70" />
        {hasRange && (
          <div
            className="absolute top-0 h-2 border-x-2 border-t-2 border-[var(--accent-cyan)]/75 rounded-t-sm transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              left: `calc(${rangeLeftPct}% + 3px)`,
              width: `calc(${rangeWidthPct}% - 6px)`,
            }}
          />
        )}
      </div>

      {/* 3. Array Tiles Grid */}
      <div
        className="grid gap-1.5 sm:gap-2"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {array.map((value, idx) => {
          const inRange = hasRange && idx >= low && idx <= high;
          const isMid = hasMid && idx === mid;
          const isFound = isMid && direction === "found";
          const isLow = hasRange && idx === low;
          const isHigh = hasRange && idx === high;

          const willBeDiscardedLeft =
            direction === "go-right" && hasMid && inRange && idx <= mid;
          const willBeDiscardedRight =
            direction === "go-left" && hasMid && inRange && idx >= mid;

          let tileClasses =
            "border-[var(--border-subtle)] bg-[var(--bg-tile)] text-[var(--text-primary)]";
          if (isFound) {
            tileClasses =
              "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] ring-2 ring-[var(--accent-emerald)]/35 -translate-y-1 scale-[1.04] shadow-sm";
          } else if (isMid) {
            tileClasses =
              "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] ring-2 ring-[var(--accent-orange)]/25 -translate-y-1 scale-[1.04]";
          } else if (!inRange) {
            tileClasses =
              "border-[var(--border-subtle)]/55 bg-[var(--bg-card)]/25 text-[var(--text-muted)] opacity-25 scale-[0.94]";
          } else if (isLow || isHigh) {
            tileClasses =
              "border-[var(--accent-cyan)]/75 bg-[var(--bg-tile)] text-[var(--text-primary)]";
          }

          return (
            <div
              key={idx}
              className={`relative flex flex-col items-center justify-between rounded-xl border transition-all duration-400 ${
                compact ? "px-1 py-2" : "px-1 py-2.5"
              } ${tileClasses}`}
            >
              <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                [{idx}]
              </span>
              <span
                className={`font-mono font-bold tabular-nums leading-tight my-0.5 ${
                  compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"
                } ${!inRange ? "line-through decoration-1" : ""}`}
              >
                {value}
              </span>
              <span
                className={`h-3 font-mono text-[9px] font-semibold tracking-tight ${
                  isFound
                    ? "text-[var(--accent-emerald)]"
                    : willBeDiscardedLeft || willBeDiscardedRight
                    ? "text-[var(--accent-orange)]/80"
                    : inRange
                    ? "text-[var(--accent-cyan)]/75"
                    : "text-transparent"
                }`}
              >
                {isFound
                  ? "HIT"
                  : isMid
                  ? "MID"
                  : !inRange
                  ? "·"
                  : willBeDiscardedLeft
                  ? "drop"
                  : willBeDiscardedRight
                  ? "drop"
                  : "keep"}
              </span>
            </div>
          );
        })}
      </div>

      {/* 4. Bottom Animated SVG Curved Flow & Jump Arrow */}
      <div className="relative pt-0.5" aria-hidden="true">
        <svg
          viewBox="0 0 1000 58"
          className="w-full h-11 overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <marker
              id="bs-arrow-right"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M0,1.5 L8.5,5 L0,8.5 Z" fill="var(--accent-cyan)" />
            </marker>
            <marker
              id="bs-arrow-left"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M0,1.5 L8.5,5 L0,8.5 Z" fill="var(--accent-amber)" />
            </marker>
            <marker
              id="bs-arrow-found"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M0,1.5 L8.5,5 L0,8.5 Z" fill="var(--accent-emerald)" />
            </marker>
            <marker
              id="bs-arrow-rose"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0,1.5 L8.5,5 L0,8.5 Z" fill="var(--accent-rose)" />
            </marker>
          </defs>

          {/* GO RIGHT: Curved jump arrow from mid -> mid + 1 + left discard bar */}
          {direction === "go-right" && hasMid && (
            <g>
              {/* Discarded left half subtle bar */}
              <line
                x1={Math.max(12, toSvgX(clampedLow) - 24)}
                y1="14"
                x2={midX}
                y2="14"
                stroke="var(--accent-orange)"
                strokeOpacity="0.4"
                strokeWidth="3"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
              {/* Animated curved jump arrow from mid to mid+1 */}
              <path
                d={`M ${midX} 6 Q ${(midX + nextLowX) / 2} 46 ${nextLowX} 12`}
                fill="none"
                stroke="var(--accent-cyan)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="10 6"
                className="animate-arrow-flow"
                markerEnd="url(#bs-arrow-right)"
              />
            </g>
          )}

          {/* GO LEFT: Curved jump arrow from mid -> mid - 1 + right discard bar */}
          {direction === "go-left" && hasMid && (
            <g>
              {/* Discarded right half subtle bar */}
              <line
                x1={midX}
                y1="14"
                x2={Math.min(988, toSvgX(clampedHigh) + 24)}
                y2="14"
                stroke="var(--accent-orange)"
                strokeOpacity="0.4"
                strokeWidth="3"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
              {/* Animated curved jump arrow from mid to mid-1 */}
              <path
                d={`M ${midX} 6 Q ${(midX + nextHighX) / 2} 46 ${nextHighX} 12`}
                fill="none"
                stroke="var(--accent-amber)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="10 6"
                className="animate-arrow-flow"
                markerEnd="url(#bs-arrow-left)"
              />
            </g>
          )}

          {/* FOUND: Crisp upward target-lock arrow pointing right into matched index */}
          {direction === "found" && hasMid && (
            <g>
              <line
                x1={midX}
                y1="44"
                x2={midX}
                y2="12"
                stroke="var(--accent-emerald)"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeDasharray="8 5"
                className="animate-arrow-flow"
                markerEnd="url(#bs-arrow-found)"
              />
            </g>
          )}

          {/* ABSENT: Crossing arrows illustrating low > high */}
          {direction === "absent" && (
            <g>
              <path
                d="M 555 28 L 415 28"
                fill="none"
                stroke="var(--accent-rose)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="8 5"
                className="animate-arrow-flow"
                markerEnd="url(#bs-arrow-rose)"
              />
              <path
                d="M 445 42 L 585 42"
                fill="none"
                stroke="var(--accent-rose)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="8 5"
                className="animate-arrow-flow"
                markerEnd="url(#bs-arrow-rose)"
              />
            </g>
          )}
        </svg>

        {captionBar}
      </div>
        </div>
      )}
    </div>
  );
}
