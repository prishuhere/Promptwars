"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const PREFERRED_SOFT_VOICES = [
  "samantha",
  "karen",
  "moira",
  "aria",
  "jenny",
  "serena",
  "martha",
  "google uk english female",
  "google us english",
  "victoria",
  "ava",
  "allison",
  "susan",
  "zira",
];

// Client-side session cache of already-synthesized soft Gemini WAV data URLs
const CLIENT_AUDIO_CACHE = new Map<string, string>();
const MAX_CLIENT_AUDIO_CACHE = 40;

/**
 * Converts compact Binary Search formulas and symbols into gentle, natural spoken English.
 */
export function formatForSoftSpeech(raw: string): string {
  return raw
    .replace(/O\(log\s*n\)/gi, "O of log n")
    .replace(/O\(1\)/gi, "O of 1")
    .replace(/O\(n\)/gi, "O of n")
    .replace(/array\[(\d+)\]/gi, "array at index $1")
    .replace(/floor\(\(([^)]+)\)\s*\/\s*2\)/gi, "floor of $1 divided by 2")
    .replace(/<=/g, " is less than or equal to ")
    .replace(/>=/g, " is greater than or equal to ")
    .replace(/==/g, " equals ")
    .replace(/\s*→\s*/g, ", so ")
    .replace(/\s*←\s*/g, ", ")
    .replace(/\s*·\s*/g, ", ")
    .replace(/\s*<\s*/g, " is less than ")
    .replace(/\s*>\s*/g, " is greater than ")
    .replace(/\s*=\s*/g, " equals ")
    .replace(/\s*\+\s*/g, " plus ")
    .replace(/\s*-\s*1\b/g, " minus 1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 580);
}

function pickSoftBrowserVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  for (const preferred of PREFERRED_SOFT_VOICES) {
    const match = voices.find((v) =>
      v.name.toLowerCase().includes(preferred)
    );
    if (match) return match;
  }

  return (
    voices.find((v) => v.lang.toLowerCase().startsWith("en") && v.localService) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    voices[0] ??
    null
  );
}

export interface SpeakOptions {
  onEnd?: () => void;
  force?: boolean;
}

export interface UseSoftVoiceResult {
  voiceEnabled: boolean;
  isSpeaking: boolean;
  isLoadingVoice: boolean;
  toggleVoice: () => void;
  setVoiceEnabled: (enabled: boolean) => void;
  speak: (text: string, options?: SpeakOptions) => void;
  stop: () => void;
}

/**
 * Provides soft, gentle voice narration using Gemini 3.8 TTS (/api/tts)
 * with a calm Web Speech API fallback so explanations always sound smooth.
 */
export function useSoftVoice(defaultEnabled = true): UseSoftVoiceResult {
  const [voiceEnabled, setVoiceEnabledState] = useState<boolean>(defaultEnabled);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState<boolean>(false);

  const voiceEnabledRef = useRef<boolean>(defaultEnabled);
  const speechSeqRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Warm up browser voices list in case fallback is used
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.getVoices();
  }, []);

  const stop = useCallback(() => {
    speechSeqRef.current += 1;

    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore media teardown errors
      }
      audioRef.current = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis cancel errors
      }
    }

    setIsLoadingVoice(false);
    setIsSpeaking(false);
  }, []);

  const setVoiceEnabled = useCallback(
    (enabled: boolean) => {
      voiceEnabledRef.current = enabled;
      setVoiceEnabledState(enabled);
      if (!enabled) {
        stop();
      }
    },
    [stop]
  );

  const toggleVoice = useCallback(() => {
    setVoiceEnabled(!voiceEnabledRef.current);
  }, [setVoiceEnabled]);

  const speakWithBrowserFallback = useCallback(
    (cleanText: string, seq: number, onEnd?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        if (seq === speechSeqRef.current) {
          setIsSpeaking(false);
          onEnd?.();
        }
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        const chosenVoice = pickSoftBrowserVoice();
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }
        // Soft, gentle, calm teaching tone
        utterance.rate = 0.89;
        utterance.pitch = 0.96;
        utterance.volume = 0.72;

        utterance.onstart = () => {
          if (seq === speechSeqRef.current) {
            setIsSpeaking(true);
          }
        };
        utterance.onend = () => {
          if (seq === speechSeqRef.current) {
            setIsSpeaking(false);
            onEnd?.();
          }
        };
        utterance.onerror = () => {
          if (seq === speechSeqRef.current) {
            setIsSpeaking(false);
            onEnd?.();
          }
        };

        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
      } catch {
        if (seq === speechSeqRef.current) {
          setIsSpeaking(false);
          onEnd?.();
        }
      }
    },
    []
  );

  const playWavDataUrl = useCallback(
    (dataUrl: string, cleanText: string, seq: number, onEnd?: () => void) => {
      if (seq !== speechSeqRef.current) return;

      const audio = new Audio(dataUrl);
      audio.volume = 0.78;
      audioRef.current = audio;

      audio.onended = () => {
        if (seq === speechSeqRef.current) {
          audioRef.current = null;
          setIsSpeaking(false);
          onEnd?.();
        }
      };

      audio.onerror = () => {
        if (seq === speechSeqRef.current) {
          audioRef.current = null;
          speakWithBrowserFallback(cleanText, seq, onEnd);
        }
      };

      setIsSpeaking(true);
      void audio.play().catch(() => {
        if (seq === speechSeqRef.current) {
          audioRef.current = null;
          speakWithBrowserFallback(cleanText, seq, onEnd);
        }
      });
    },
    [speakWithBrowserFallback]
  );

  const speak = useCallback(
    (rawText: string, options?: SpeakOptions) => {
      const shouldSpeak = options?.force ? true : voiceEnabledRef.current;
      if (!shouldSpeak) return;

      const cleanText = formatForSoftSpeech(rawText);
      if (!cleanText) return;

      stop();
      const seq = speechSeqRef.current;

      const cachedDataUrl = CLIENT_AUDIO_CACHE.get(cleanText);
      if (cachedDataUrl) {
        playWavDataUrl(cachedDataUrl, cleanText, seq, options?.onEnd);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsLoadingVoice(true);

      void fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText }),
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) return { mode: "browser" as const };
          return (await res.json()) as {
            mode: "gemini" | "browser";
            mimeType?: string;
            audioBase64?: string;
          };
        })
        .then((payload) => {
          if (seq !== speechSeqRef.current) return;
          abortRef.current = null;
          setIsLoadingVoice(false);

          if (payload.mode === "gemini" && payload.audioBase64) {
            const mime = payload.mimeType || "audio/wav";
            const dataUrl = `data:${mime};base64,${payload.audioBase64}`;
            if (CLIENT_AUDIO_CACHE.size >= MAX_CLIENT_AUDIO_CACHE) {
              const oldest = CLIENT_AUDIO_CACHE.keys().next().value;
              if (oldest) CLIENT_AUDIO_CACHE.delete(oldest);
            }
            CLIENT_AUDIO_CACHE.set(cleanText, dataUrl);
            playWavDataUrl(dataUrl, cleanText, seq, options?.onEnd);
            return;
          }

          speakWithBrowserFallback(cleanText, seq, options?.onEnd);
        })
        .catch(() => {
          if (seq !== speechSeqRef.current) return;
          abortRef.current = null;
          setIsLoadingVoice(false);
          speakWithBrowserFallback(cleanText, seq, options?.onEnd);
        });
    },
    [playWavDataUrl, speakWithBrowserFallback, stop]
  );

  // Cleanup any running audio on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    voiceEnabled,
    isSpeaking,
    isLoadingVoice,
    toggleVoice,
    setVoiceEnabled,
    speak,
    stop,
  };
}
