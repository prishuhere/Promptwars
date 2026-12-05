"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageCircleQuestion,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  COMPANION_STARTER_PROMPTS,
  CompanionResponse,
} from "@/lib/tutor/companion";
import { RotomMood } from "@/lib/tutor/types";
import { BinarySearchLoader } from "./BinarySearchLoader";
import { Rotom3DAvatar } from "./Rotom3DAvatar";

export type RotomModelVariant = "plasma" | "dex";

interface CompanionMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  spoilerShieldTriggered?: boolean;
  suggestedFollowUps?: string[];
}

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
  activeProblemId: string;
  isRunActive: boolean;
  popoverOpen?: boolean;
  onPopoverOpenChange?: (open: boolean) => void;
  onDismissNudge?: () => void;
}

const MOOD_META: Record<
  RotomMood,
  { label: string; borderClass: string; auraColor: string }
> = {
  idle: {
    label: "Click to ask a concept",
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
    label: "Hint ready · Ask me why",
    borderClass: "border-[var(--accent-orange)]",
    auraColor: "#F97316",
  },
  guardrail: {
    label: "Stay on Binary Search",
    borderClass: "border-[var(--accent-rose)]",
    auraColor: "#F43F5E",
  },
  complete_mastered: {
    label: "Trace verified!",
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
  excited,
}: {
  auraColor: string;
  pupilX: number;
  pupilY: number;
  effectiveMood: RotomMood;
  excited: boolean;
}) {
  return (
    <svg
      viewBox="0 0 160 130"
      className={`relative h-full w-full drop-shadow-sm animate-rotom-float transition-transform duration-200 ${
        excited ? "scale-110" : "group-hover:scale-105"
      }`}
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
        opacity="0.76"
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
        cx={71.5 + pupilX * 0.65}
        cy={57 + pupilY * 0.65}
        rx="2.6"
        ry="4.2"
        fill="#1565C0"
      />
      <circle
        cx={70.7 + pupilX * 0.65}
        cy={55.3 + pupilY * 0.65}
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
        cx={88.5 + pupilX * 0.65}
        cy={57 + pupilY * 0.65}
        rx="2.6"
        ry="4.2"
        fill="#1565C0"
      />
      <circle
        cx={87.7 + pupilX * 0.65}
        cy={55.3 + pupilY * 0.65}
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
        <path d="M73.5 66.5 Q80 71.5 86.5 66.5 Z" fill="#FFFFFF" />
      )}
    </svg>
  );
}

function DexRotomSvg({
  pupilX,
  pupilY,
  effectiveMood,
  excited,
}: {
  pupilX: number;
  pupilY: number;
  effectiveMood: RotomMood;
  excited: boolean;
}) {
  return (
    <svg
      viewBox="0 0 160 130"
      className={`relative h-full w-full drop-shadow-sm animate-rotom-float transition-transform duration-200 ${
        excited ? "scale-110" : "group-hover:scale-105"
      }`}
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
        cx={64 + pupilX * 0.72}
        cy={58 + pupilY * 0.72}
        rx="3.3"
        ry="5.2"
        fill="#1565C0"
      />
      <circle
        cx={63 + pupilX * 0.72}
        cy={56 + pupilY * 0.72}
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
        cx={96 + pupilX * 0.72}
        cy={58 + pupilY * 0.72}
        rx="3.3"
        ry="5.2"
        fill="#1565C0"
      />
      <circle
        cx={95 + pupilX * 0.72}
        cy={56 + pupilY * 0.72}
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
  activeProblemId,
  isRunActive,
  popoverOpen,
  onPopoverOpenChange,
  onDismissNudge,
}: RotomCompanionProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = popoverOpen ?? internalOpen;
  const setIsOpen = useCallback(
    (next: boolean) => {
      if (onPopoverOpenChange) {
        onPopoverOpenChange(next);
      } else {
        setInternalOpen(next);
      }
    },
    [onPopoverOpenChange]
  );

  const [messages, setMessages] = useState<CompanionMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(
    null
  );
  const [sparkActive, setSparkActive] = useState(false);
  const [eyeOffset, setEyeOffset] = useState<{ x: number; y: number }>({
    x: -1.2,
    y: -0.9,
  });

  const mascotButtonRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const sparkTimerRef = useRef<number | null>(null);
  const chatSeqRef = useRef(0);

  // Subtle cursor-aware eye tracking (disabled under prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    let frameId: number | null = null;
    const handlePointerMove = (event: PointerEvent) => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        const btn = mascotButtonRef.current;
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = event.clientX - cx;
        const dy = event.clientY - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const maxShift = 2.6;
        const scale = Math.min(1, dist / 240);
        setEyeOffset({
          x: (dx / dist) * maxShift * scale,
          y: (dy / dist) * maxShift * scale,
        });
      });
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, []);

  // Close popover on Escape and focus input when opened
  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, setIsOpen]);

  // Auto-scroll Q&A feed on new messages
  useEffect(() => {
    if (!isOpen) return;
    feedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    return () => {
      if (sparkTimerRef.current !== null) {
        window.clearTimeout(sparkTimerRef.current);
      }
    };
  }, []);

  const triggerSpark = useCallback(() => {
    if (sparkTimerRef.current !== null) {
      window.clearTimeout(sparkTimerRef.current);
    }
    setSparkActive(true);
    sparkTimerRef.current = window.setTimeout(() => {
      setSparkActive(false);
      sparkTimerRef.current = null;
    }, 320);
  }, []);

  const togglePopover = () => {
    triggerSpark();
    setIsOpen(!isOpen);
  };

  const askQuestion = async (rawQuestion: string) => {
    const cleaned = rawQuestion.trim();
    if (!cleaned || isSending) return;

    const seq = ++chatSeqRef.current;
    setErrorMsg(null);
    setLastFailedQuestion(null);
    setDraft("");

    const userMsg: CompanionMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      text: cleaned,
    };

    const historyForApi = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev.slice(-11), userMsg]);
    setIsSending(true);
    triggerSpark();

    try {
      const response = await fetch("/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: cleaned,
          history: historyForApi,
          activeProblemId,
          isRunActive,
        }),
      });

      const payload = (await response.json()) as CompanionResponse & {
        error?: string;
      };

      if (seq !== chatSeqRef.current) return;

      if (!response.ok) {
        throw new Error(
          payload.error || "Could not reach Rotom right now. Please try again."
        );
      }

      const assistantMsg: CompanionMessage = {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "assistant",
        text: payload.reply,
        spoilerShieldTriggered: payload.spoilerShieldTriggered,
        suggestedFollowUps: payload.suggestedFollowUps,
      };
      setMessages((prev) => [...prev.slice(-11), assistantMsg]);
    } catch (err) {
      if (seq !== chatSeqRef.current) return;
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to get a response."
      );
      setLastFailedQuestion(cleaned);
    } finally {
      if (seq === chatSeqRef.current) {
        setIsSending(false);
      }
    }
  };

  const effectiveMood: RotomMood = focusNudge
    ? "guardrail"
    : isLoading || isSending
    ? "scanning"
    : mood;
  const meta = MOOD_META[effectiveMood];

  const pupilShiftX =
    isLoading || isSending ? 0 : isTyping ? -2.2 : eyeOffset.x;
  const pupilShiftY =
    isLoading || isSending ? -0.9 : isTyping ? -1.8 : eyeOffset.y;

  const statusText = focusNudge
    ? focusNudge
    : isSending
    ? "Thinking about Binary Search..."
    : isTyping
    ? "Following your trace..."
    : focusModeOn
    ? `Deep Focus · ${meta.label}`
    : meta.label;

  return (
    <aside
      aria-label="Rotom interactive learning companion"
      className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2.5 pointer-events-none"
    >
      {/* Anchored Concept Q&A Popover */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Rotom Binary Search Concept Q&A"
          className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[368px] max-h-[72vh] flex flex-col rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-xl overflow-hidden animate-scale-pop"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/70 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]" />
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                  Ask Rotom
                </h2>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Binary Search Concept Q&amp;A · Doesn&apos;t use turns
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    chatSeqRef.current += 1;
                    setIsSending(false);
                    setMessages([]);
                    setErrorMsg(null);
                    setLastFailedQuestion(null);
                  }}
                  aria-label="Clear Q&A chat"
                  title="Clear Q&A chat"
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Rotom Q&A"
                title="Close (Esc)"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Popover Message Feed */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 min-h-[210px] max-h-[340px]">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Stuck on a Binary Search rule? Ask me any conceptual question
                  below. I keep a spoiler shield up during active runs so your
                  practice stays fair.
                </p>

                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Quick concept questions
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {COMPANION_STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isSending}
                        onClick={() => void askQuestion(prompt)}
                        className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/70 px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-cyan)] hover:bg-[var(--bg-card-soft)] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => {
                  const isLatestAssistant =
                    msg.role === "assistant" && idx === messages.length - 1;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-1.5 animate-fade-slide-up ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                          msg.role === "user"
                            ? "bg-[var(--accent-cyan-soft)] border border-[var(--accent-cyan)]/35 text-[var(--text-primary)]"
                            : "bg-[var(--bg-card-soft)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                        }`}
                      >
                        {msg.spoilerShieldTriggered && (
                          <div className="mb-1.5 inline-flex items-center gap-1 text-[10px] font-mono font-semibold uppercase tracking-wide text-[var(--accent-amber)]">
                            <ShieldCheck className="h-3 w-3" />
                            <span>Spoiler Shield</span>
                          </div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>

                      {isLatestAssistant &&
                        !isSending &&
                        msg.suggestedFollowUps &&
                        msg.suggestedFollowUps.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {msg.suggestedFollowUps.map((followUp) => (
                              <button
                                key={followUp}
                                type="button"
                                onClick={() => void askQuestion(followUp)}
                                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                              >
                                {followUp}
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })}

                {isSending && (
                  <div className="flex items-start">
                    <BinarySearchLoader
                      variant="compact"
                      label="Rotom is thinking..."
                    />
                  </div>
                )}
              </>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-rose)]/40 bg-[var(--accent-rose-soft)] px-3 py-2 text-xs text-[var(--accent-rose)]"
              >
                <span className="leading-snug">{errorMsg}</span>
                {lastFailedQuestion && (
                  <button
                    type="button"
                    onClick={() => void askQuestion(lastFailedQuestion)}
                    className="inline-flex items-center gap-1 font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={feedEndRef} />
          </div>

          {/* Popover Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askQuestion(draft);
            }}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-3"
          >
            <label htmlFor="rotom-companion-input" className="sr-only">
              Ask a Binary Search concept question
            </label>
            <input
              ref={inputRef}
              id="rotom-companion-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={isSending}
              maxLength={600}
              placeholder="Ask a Binary Search concept..."
              className="flex-1 min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending || !draft.trim()}
              aria-label="Send question to Rotom"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-cyan)] text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Dock Row: Clickable Status Bubble + Reactive Mascot Trigger */}
      <div className="pointer-events-auto flex items-end gap-2.5 select-none">
        {(!isOpen || Boolean(focusNudge)) && (
          <div
            role="status"
            aria-live="polite"
            className={`${
              focusNudge ? "block" : "hidden md:block"
            } max-w-[230px] rounded-xl border bg-[var(--bg-card)] px-3 py-2 text-xs shadow-[var(--shadow-card)] transition-colors ${meta.borderClass}`}
          >
            <button
              type="button"
              onClick={togglePopover}
              className="w-full text-left cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3 mb-0.5">
                <span className="inline-flex items-center gap-1 font-display font-semibold text-[var(--text-primary)]">
                  <span>Rotom</span>
                  <MessageCircleQuestion className="h-3 w-3 text-[var(--accent-cyan)]" />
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
            </button>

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
          ref={mascotButtonRef}
          type="button"
          onClick={togglePopover}
          aria-expanded={isOpen}
          aria-label={
            isOpen
              ? "Close Rotom concept Q&A"
              : "Ask Rotom a Binary Search question"
          }
          title={isOpen ? "Close Rotom Q&A" : "Click to ask Rotom a question"}
          className={`group relative flex h-16 w-18 sm:h-18 sm:w-20 items-center justify-center rounded-full cursor-pointer transition-transform ${
            isOpen
              ? "ring-2 ring-[var(--accent-cyan)]/60 bg-[var(--bg-card)]/90"
              : ""
          }`}
        >
          <span
            className="absolute inset-1 rounded-full blur-md animate-rotom-pulse"
            style={{ backgroundColor: `${meta.auraColor}38` }}
          />
          <Rotom3DAvatar
            auraColor={meta.auraColor}
            excited={sparkActive || isOpen}
            isScanning={effectiveMood === "scanning"}
            isMastered={effectiveMood === "complete_mastered"}
            variant={variant}
            fallback={
              variant === "plasma" ? (
                <PlasmaRotomSvg
                  auraColor={meta.auraColor}
                  pupilX={pupilShiftX}
                  pupilY={pupilShiftY}
                  effectiveMood={effectiveMood}
                  excited={sparkActive || isOpen}
                />
              ) : (
                <DexRotomSvg
                  pupilX={pupilShiftX}
                  pupilY={pupilShiftY}
                  effectiveMood={effectiveMood}
                  excited={sparkActive || isOpen}
                />
              )
            }
          />
        </button>
      </div>
    </aside>
  );
}
