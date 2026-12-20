import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Browser speech synthesis (the "speaker") for the kiosk.
 *
 * Kiosks are noisy and many citizens prefer hearing the answer, so once the
 * speaker is enabled each assistant message (routing advice or a
 * backward-chaining question) is spoken aloud. Muted by default: browsers block
 * speech before a user gesture, and auto-talking on load would be startling.
 */
export function useSpeech() {
  const [enabled, setEnabledState] = useState<boolean>(false);
  const enabledRef = useRef<boolean>(false);
  const supported =
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined";

  useEffect(() => {
    return () => {
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [supported]);

  const speak = useCallback(
    (text: string) => {
      const clean = text.replace(/\s+/g, " ").trim();
      if (!clean || !supported || !enabledRef.current) return;
      if (typeof window.SpeechSynthesisUtterance === "undefined") return;

      const synth = window.speechSynthesis;
      synth.cancel(); // don't queue stale messages
      const utter = new window.SpeechSynthesisUtterance(clean);
      utter.lang = "en-KE";
      utter.rate = 0.95;
      utter.pitch = 1;
      utter.volume = 1;
      synth.speak(utter);
    },
    [supported],
  );

  const setEnabled = useCallback(
    (on: boolean) => {
      enabledRef.current = on;
      setEnabledState(on);
      if (!on && supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    },
    [supported],
  );

  const toggle = useCallback(() => {
    setEnabled(!enabledRef.current);
  }, [setEnabled]);

  return { supported, enabled, setEnabled, toggle, speak };
}
