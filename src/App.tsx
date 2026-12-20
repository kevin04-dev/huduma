import { useCallback, useEffect, useRef, useState } from 'react';
import { NLPEngine, type NLPAnalysisResult } from './engine/NLPEngine';
import {
  InferenceEngine,
  type InferenceResult,
  type ProductionRule,
} from './engine/InferenceEngine';
import { HudumaScene3D, type CameraPreset } from './components/HudumaScene3D';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { KioskInputBar } from './components/KioskInputBar';
import { XAIInspectorPanel, type InspectorTab } from './components/XAIInspectorPanel';
import { VivaEditorModal } from './components/VivaEditorModal';
import { useSpeech } from './hooks/useSpeech';
import { answerSlot, applySlotAnswer } from './engine/DialogueManager';

const INITIAL_DEMO_QUERY = 'Nataka ku-renew ID yangu imepotea';

export default function App() {
  const nlpRef = useRef<NLPEngine>(new NLPEngine());
  const infRef = useRef<InferenceEngine>(new InferenceEngine());

  // `queryText` is what the citizen is typing; `activeQuery` is the query the
  // current dialogue is actually answering. Keeping them separate means that
  // tapping a slot button after editing the text box still re-evaluates the
  // original request instead of silently mixing the two.
  const [queryText, setQueryText] = useState<string>(INITIAL_DEMO_QUERY);
  const [activeQuery, setActiveQuery] = useState<string>(INITIAL_DEMO_QUERY);
  const [slotAnswers, setSlotAnswers] = useState<Record<string, boolean>>({});
  const [nlpResult, setNlpResult] = useState<NLPAnalysisResult | null>(null);
  const [inferenceResult, setInferenceResult] = useState<InferenceResult | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('dialogue');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [vivaOpen, setVivaOpen] = useState<boolean>(false);
  const [inputNotice, setInputNotice] = useState<string | null>(null);
  const [, setVersionTick] = useState<number>(0);
  const { supported: speakerSupported, enabled: speakerEnabled, toggle: toggleSpeaker, speak } =
    useSpeech();

  // The spoken message mirrors what the inspector shows: the clarifying
  // question while slots are pending, otherwise the routing advice.
  const spokenMessage = inferenceResult
    ? inferenceResult.activeQuestion?.en ?? inferenceResult.advice
    : '';

  // Read each new answer aloud once the citizen has switched the speaker on.
  // Depending only on the message means repeat/slot re-renders do not re-speak.
  useEffect(() => {
    if (spokenMessage) speak(spokenMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spokenMessage]);

  const executePipeline = useCallback(
    (text: string, slots: Record<string, boolean>) => {
      if (!text.trim()) {
        setNlpResult(null);
        setInferenceResult(null);
        return;
      }
      try {
        const nlpOut = nlpRef.current.analyze(text);
        const infOut = infRef.current.infer(nlpOut, slots);
        setNlpResult(nlpOut);
        setInferenceResult(infOut);
        setInputNotice(null);
      } catch (error) {
        console.error('Huduma query processing failed:', error);
        setNlpResult(null);
        setInferenceResult(null);
        setInputNotice('Sorry, this request could not be processed. Please try rephrasing it.');
      }
    },
    []
  );

  // Run initial code-switched demo query on mount
  useEffect(() => {
    setActiveQuery(INITIAL_DEMO_QUERY);
    executePipeline(INITIAL_DEMO_QUERY, {});
  }, [executePipeline]);

  const handleSubmitQuery = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setInputNotice('Enter a service request in Kiswahili, English, or Sheng first.');
      return;
    }
    if (trimmed.length > 500) {
      setInputNotice('Please keep your request under 500 characters.');
      return;
    }
    setInputNotice(null);

    // While a backward-chaining question is active, treat a direct yes/no
    // message as the answer (bilingual, whole-message polarity) instead of a
    // brand-new service query.
    const activeQuestion = inferenceResult?.activeQuestion ?? null;
    if (activeQuestion) {
      const answer = answerSlot(trimmed, activeQuestion);
      if (answer) {
        const nextSlots = applySlotAnswer(slotAnswers, answer);
        setSlotAnswers(nextSlots);
        // Keep the citizen's words visible in the input; the dialogue itself
        // continues against the original request stored in `activeQuery`.
        setQueryText(trimmed);
        executePipeline(activeQuery || INITIAL_DEMO_QUERY, nextSlots);
        return;
      }
    }

    // Fresh service query
    setActiveQuery(trimmed);
    setQueryText(trimmed);
    setSlotAnswers({});
    executePipeline(trimmed, {});
  };

  const handleAnswerSlot = (fact: string, value: boolean) => {
    const nextSlots = { ...slotAnswers, [fact]: value };
    setSlotAnswers(nextSlots);
    // Re-evaluate the active request, never the raw text box contents.
    executePipeline(activeQuery, nextSlots);
  };

  const handleResetSession = () => {
    setQueryText('');
    setActiveQuery('');
    setSlotAnswers({});
    setInputNotice(null);
    setNlpResult(null);
    setInferenceResult(null);
    setCameraPreset('overview');
  };

  const handleSelectAgencyFrom3D = (agency: string) => {
    const agencySample: Record<string, string> = {
      NRB: 'Nataka ku-renew ID yangu imepotea',
      KRA: 'Nataka kusajili KRA PIN mpya, nina ID',
      NTSA: 'Leseni yangu ya udreva imeisha muda nataka ku-renew',
      DCI: 'Nahitaji certificate of good conduct, nina ID na eCitizen',
      SHA: 'Nataka kusajili bima ya afya ya SHA na nina kitambulisho',
    };
    const sample = agencySample[agency];
    if (sample) {
      setActiveQuery(sample);
      setQueryText(sample);
      setSlotAnswers({});
      executePipeline(sample, {});
      setCameraPreset('counter');
    }
  };

  // Viva Live Mutation Handlers
  const handleUpdateRule = (ruleId: string, patch: Partial<ProductionRule>) => {
    infRef.current.updateRule(ruleId, patch);
    setVersionTick((v) => v + 1);
    if (activeQuery.trim()) executePipeline(activeQuery, slotAnswers);
  };

  const handleAddRule = (rule: ProductionRule) => {
    infRef.current.addRule(rule);
    setVersionTick((v) => v + 1);
    if (activeQuery.trim()) executePipeline(activeQuery, slotAnswers);
  };

  const handleAddSwahiliRoot = (
    root: string,
    entry: { lemma: string; concept: string; pos: string; en: string }
  ) => {
    nlpRef.current.addOrUpdateSwahiliRoot(root, entry);
    setVersionTick((v) => v + 1);
    if (activeQuery.trim()) executePipeline(activeQuery, slotAnswers);
  };

  const handleResetDefaults = () => {
    nlpRef.current = new NLPEngine();
    infRef.current = new InferenceEngine();
    setVersionTick((v) => v + 1);
    if (activeQuery.trim()) executePipeline(activeQuery, slotAnswers);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Three-Zone Top Bar Contract */}
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-white/10 bg-slate-950/95 px-6 backdrop-blur-md">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setCameraPreset('overview');
          }}
          className="shrink-0 whitespace-nowrap font-display text-base font-bold tracking-tight text-white"
        >
          Huduma 3D Kiosk
        </a>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-400 md:flex">
          <button
            type="button"
            onClick={() => setCameraPreset('overview')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-white ${
              cameraPreset === 'overview' ? 'text-white underline underline-offset-4' : ''
            }`}
          >
            3D Service Hall
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('dialogue')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-white ${
              inspectorTab === 'dialogue' ? 'text-white underline underline-offset-4' : ''
            }`}
          >
            Routing & Slots
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('nlp')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-white ${
              inspectorTab === 'nlp' ? 'text-white underline underline-offset-4' : ''
            }`}
          >
            NLP Pipeline
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('inference')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-white ${
              inspectorTab === 'inference' ? 'text-white underline underline-offset-4' : ''
            }`}
          >
            Rule Trace
          </button>
          <button
            type="button"
            onClick={() => setVivaOpen(true)}
            className="shrink-0 whitespace-nowrap text-emerald-400 transition-colors hover:text-emerald-300"
          >
            Viva & Rules
          </button>
        </nav>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={handleResetSession}
            className="shrink-0 whitespace-nowrap rounded-lg border border-white/15 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Reset Session
          </button>
        </div>
      </header>

      {/* Main Split Spatial Workspace */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left: Dominant 3D A-Frame Huduma Service Hall */}
        <section className="relative min-h-95 flex-1 overflow-hidden">
          <SceneErrorBoundary>
            <HudumaScene3D
              kb={infRef.current.getKB()}
              nlpResult={nlpResult}
              inferenceResult={inferenceResult}
              cameraPreset={cameraPreset}
              onSelectAgency={handleSelectAgencyFrom3D}
            />
          </SceneErrorBoundary>

          {/* Top-Left Camera Viewpoint Controls */}
          <div className="pointer-events-auto absolute left-4 top-4 z-10 flex items-center gap-1 rounded-lg border border-white/10 bg-slate-950/75 p-1 backdrop-blur-md">
            {(
              [
                { id: 'overview', label: 'Hall Overview' },
                { id: 'kiosk', label: 'Kiosk' },
                { id: 'xai', label: '3D XAI Panel' },
                { id: 'counter', label: 'Target Desk' },
              ] as const
            ).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCameraPreset(cam.id)}
                aria-pressed={cameraPreset === cam.id}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  cameraPreset === cam.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          {/* Bottom Kiosk Input Console Overlay */}
          <div className="pointer-events-auto absolute bottom-4 left-4 right-4 z-10 mx-auto max-w-4xl">
            <KioskInputBar
              queryText={queryText}
              onQueryChange={(value) => {
                setQueryText(value.slice(0, 500));
                if (inputNotice) setInputNotice(null);
              }}
              onSubmitQuery={handleSubmitQuery}
              inputNotice={inputNotice}
              speakerEnabled={speakerEnabled}
              speakerSupported={speakerSupported}
              onToggleSpeaker={toggleSpeaker}
              onReplayAnswer={() => speak(spokenMessage)}
              hasAnswer={Boolean(spokenMessage)}
            />
          </div>
        </section>

        {/* Right: Explainable NLP & Backward-Chaining Inspector */}
        <div className="h-[46vh] w-full shrink-0 lg:h-full lg:w-110 xl:w-120">
          <XAIInspectorPanel
            activeTab={inspectorTab}
            onChangeTab={setInspectorTab}
            nlpResult={nlpResult}
            inferenceResult={inferenceResult}
            kb={infRef.current.getKB()}
            onAnswerSlot={handleAnswerSlot}
            onResetSlots={() => {
              setSlotAnswers({});
              if (activeQuery.trim()) executePipeline(activeQuery, {});
            }}
          />
        </div>
      </main>

      {/* Viva Live Rule & Lexicon Editor + Appendices Modal */}
      <VivaEditorModal
        isOpen={vivaOpen}
        onClose={() => setVivaOpen(false)}
        kb={infRef.current.getKB()}
        lexicon={nlpRef.current.getLexicon()}
        onUpdateRule={handleUpdateRule}
        onAddRule={handleAddRule}
        onAddSwahiliRoot={handleAddSwahiliRoot}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}
