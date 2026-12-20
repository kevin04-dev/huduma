import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, RotateCcw } from 'lucide-react';

export interface SampleQuery {
  label: string;
  query: string;
}

export const SAMPLE_QUERIES: SampleQuery[] = [
  {
    label: 'Lost ID (Code-Switched)',
    query: 'Nataka ku-renew ID yangu imepotea, nina OB abstract na number 34891204',
  },
  {
    label: 'Lost ID (Missing OB)',
    query: 'Kitambulisho changu kimeibiwa jana, sina OB abstract bado',
  },
  {
    label: 'First-Time ID (18+)',
    query: 'Naomba kuapply national ID mara ya kwanza niko 19 years na nina birth certificate',
  },
  {
    label: 'KRA PIN & Returns',
    query: 'Nataka kusajili KRA PIN mpya na kufile nil returns, niko na ID',
  },
  {
    label: 'NTSA Smart DL',
    query: 'Leseni yangu ya udreva imeisha muda nataka ku-renew smart DL kwa NTSA',
  },
  {
    label: 'DCI Good Conduct',
    query: 'Nahitaji certificate of good conduct kwa ajira, nina ID na eCitizen',
  },
  {
    label: 'SHA Health Desk',
    query: 'Nataka kusajili bima ya afya ya SHA na nina kitambulisho',
  },
];

// SpeechRecognitionErrorEvent.error codes mapped to honest, actionable text.
// Previously every failure (silence, offline, no device, denied permission) showed
// the same "capture failed or permission was denied" line, which was usually wrong.
const SPEECH_ERROR_MESSAGES: Record<string, string> = {
  'not-allowed':
    'Microphone access was blocked. Click the padlock/mic icon in the address bar, allow the microphone, then try again.',
  'service-not-allowed':
    'This browser has blocked the speech recognition service. Try Chrome or Edge, or type your query.',
  'audio-capture': 'No microphone was found. Connect a microphone (or enable it) and try again.',
  network:
    'Speech recognition needs an internet connection (Chrome streams audio to its speech service). Check your connection, or type your query instead.',
  'no-speech': "I didn't catch that — tap the mic and speak a little louder.",
  aborted: '', // user stopped it deliberately — not an error
  'language-not-supported': 'Your browser does not support the selected language. Try English.',
  'bad-grammar': 'Speech grammar error. Please try again.',
};

// Errors after which the session cannot continue and must stop listening.
const SPEECH_HARD_FAILURES = new Set([
  'not-allowed',
  'service-not-allowed',
  'audio-capture',
  'network',
  'language-not-supported',
]);

interface KioskInputBarProps {
  queryText: string;
  onQueryChange: (val: string) => void;
  onSubmitQuery: (text: string) => void;
  inputNotice?: string | null;
  speakerEnabled: boolean;
  speakerSupported: boolean;
  onToggleSpeaker: () => void;
  onReplayAnswer: () => void;
  hasAnswer: boolean;
}

export const KioskInputBar: React.FC<KioskInputBarProps> = ({
  queryText,
  onQueryChange,
  onSubmitQuery,
  inputNotice = null,
  speakerEnabled,
  speakerSupported,
  onToggleSpeaker,
  onReplayAnswer,
  hasAnswer,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [speechNote, setSpeechNote] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  // Guards the async getUserMedia round-trip so a quick second tap cancels the
  // pending start instead of launching two recognizers.
  const startingRef = useRef(false);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (!speechSupported) {
      setSpeechNote('Web Speech API is unavailable in this browser; type or select a preset query.');
      return;
    }

    if (isListening && recognitionRef.current) {
      // Mark as deliberate so onend does not auto-restart.
      (recognitionRef.current as any).__stop = true;
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    // A start request is already in flight (waiting on the mic permission).
    if (startingRef.current) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    // Pick a locale the recognizer actually offers; fall back to English.
    // (Chrome's en-KE support is unreliable, which can surface as a network
    // or language-not-supported error.)
    const offeredLangs: string[] = (SpeechRecognition as any).available?.() ?? [];
    recognition.lang = ['en-KE', 'en-GB', 'en-US', 'sw-KE', 'sw'].find((l) =>
      offeredLangs.includes(l)
    ) ?? 'en-US';
    (recognition as any).__stop = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      startingRef.current = false;
      setIsListening(true);
      setSpeechNote(null);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        onQueryChange(transcript);
        onSubmitQuery(transcript);
      }
      // Keep listening: onend will restart so the citizen can continue.
    };

    recognition.onerror = (event: any) => {
      startingRef.current = false;
      const code: string = event?.error ?? 'unknown';
      if (code === 'aborted') {
        // The user (or we) stopped it deliberately.
        setSpeechNote(null);
        return;
      }
      if (SPEECH_HARD_FAILURES.has(code)) {
        // Cannot continue (denied, offline, no device, blocked service).
        (recognition as any).__stop = true;
        setIsListening(false);
        setSpeechNote(SPEECH_ERROR_MESSAGES[code]);
        return;
      }
      // Transient (e.g. no-speech): tell the citizen, keep the mic armed.
      setSpeechNote(SPEECH_ERROR_MESSAGES[code] ?? null);
    };

    recognition.onend = () => {
      startingRef.current = false;
      // Chrome ends a session after a few seconds of silence and after each
      // result. Restart transparently so a citizen can keep speaking without
      // tapping again — unless they stopped it or a hard error occurred.
      if ((recognition as any).__stop) {
        setIsListening(false);
        return;
      }
      try {
        recognition.start();
      } catch {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;

    const beginRecognition = () => {
      try {
        recognition.start();
      } catch {
        // start() throws if it is already running; ignore.
      }
    };

    // Enter the listening state immediately on tap instead of waiting for the
    // (sometimes slow) permission probe, so the button gives instant feedback.
    startingRef.current = true;
    setIsListening(true);
    setSpeechNote(null);

    // Ask for the microphone explicitly first. This gives an exact permission /
    // device error instead of the recognizer's generic one, and is what makes
    // capture work inside iframes that require a user-gesture permission grant.
    const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (mediaDevices?.getUserMedia) {
      mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          // Release the probe stream so the recognizer can open the device.
          stream.getTracks().forEach((track) => track.stop());
          beginRecognition();
        })
        .catch((err: any) => {
          startingRef.current = false;
          setIsListening(false);
          const name: string = err?.name ?? '';
          if (name === 'NotAllowedError' || name === 'SecurityError') {
            setSpeechNote(SPEECH_ERROR_MESSAGES['not-allowed']);
          } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
            setSpeechNote(SPEECH_ERROR_MESSAGES['audio-capture']);
          } else if (name === 'NotReadableError' || name === 'TrackStartError') {
            setSpeechNote('The microphone is in use by another app. Close it and try again.');
          } else {
            setSpeechNote(`Microphone unavailable (${name || 'unknown'}). Please type your query.`);
          }
        });
    } else {
      // No Permissions/MediaDevices API (e.g. insecure origin): let the recognizer try.
      beginRecognition();
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitQuery(queryText);
  };

  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/85 p-3 backdrop-blur-md">
      <div className="mb-2 flex items-center gap-2 overflow-x-auto pb-1">
        <span className="shrink-0 text-xs font-medium text-slate-400">Presets:</span>
        {SAMPLE_QUERIES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => {
              onQueryChange(sample.query);
              onSubmitQuery(sample.query);
            }}
            className="shrink-0 whitespace-nowrap rounded-md border border-white/10 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-emerald-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={queryText}
          onChange={(e) => onQueryChange(e.target.value)}
          maxLength={500}
          placeholder='Ask in Kiswahili, English, or Sheng (e.g. "Nataka ku-renew ID yangu imepotea")'
          aria-label="Citizen service query input"
          aria-describedby="query-limit input-notice"
          className="h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900/90 px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
        />

        <button
          type="button"
          onClick={toggleVoiceInput}
          title={speechSupported ? 'Voice input (Web Speech API)' : 'Voice input unsupported'}
          aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            isListening
              ? 'border-red-500/60 bg-red-500/20 text-red-200'
              : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleSpeaker}
          title={
            speakerSupported
              ? speakerEnabled
                ? 'Speaker on — answers are read aloud'
                : 'Speaker off — click to read answers aloud'
              : 'Text-to-speech unsupported in this browser'
          }
          aria-label={speakerEnabled ? 'Turn speaker off' : 'Turn speaker on'}
          aria-pressed={speakerEnabled}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            speakerEnabled
              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-100'
              : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {speakerEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onReplayAnswer}
          disabled={!speakerEnabled || !hasAnswer}
          title="Replay the last answer aloud"
          aria-label="Replay the last answer aloud"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-900 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="submit"
          className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Analyze</span>
        </button>
      </form>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        {inputNotice ? (
          <p id="input-notice" role="alert" className="text-xs text-amber-300">
            {inputNotice}
          </p>
        ) : speechNote ? (
          <p id="input-notice" role="status" className="text-xs text-amber-300">{speechNote}</p>
        ) : (
          <span id="input-notice" className="sr-only">No input warning.</span>
        )}
        <span id="query-limit" className="ml-auto shrink-0 text-[10px] text-slate-500">
          {queryText.length}/500
        </span>
      </div>
      {!speakerSupported && (
        <p className="mt-1.5 text-xs text-slate-500">
          Speaker unavailable: this browser has no text-to-speech engine.
        </p>
      )}
    </div>
  );
};
