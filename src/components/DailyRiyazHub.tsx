import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Drum,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Moon,
  Volume2,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { ChallengeEvaluation, RiyazChallenge } from '../curriculum/riyazCurriculum';
import {
  AcademyStore,
  GuidedRiyazStep,
  LearningPreferencesRecord,
  RiyazModeKey,
  computeTotalPlannedMinutes,
  getEveningRiyazSteps,
  getLocalDateStr,
  getMorningRiyazSteps,
} from '../services/academyService';
import { ChallengeProgressRecord } from '../services/progressService';
import { ChallengeStudio } from './ChallengeStudio';
import { SemiClassicalStudioView } from './SemiClassicalStudioView';
import { TaalTrainerView } from './TaalTrainerView';

export type DailyRiyazSubTab = 'planner' | 'pitch' | 'semi_classical' | 'taal';

interface DailyRiyazHubProps {
  saHz: number;
  saNote: string;
  unlockedLevel: number;
  challengeProgress: Record<string, ChallengeProgressRecord>;
  selectedChallengeId: string;
  onSelectChallenge: (challengeId: string) => void;
  onAttemptRecorded: (
    challenge: RiyazChallenge,
    evaluation: ChallengeEvaluation,
    durationSeconds: number
  ) => Promise<void> | void;
  academyStore: AcademyStore;
  activeSubTab: DailyRiyazSubTab;
  onChangeSubTab: (tab: DailyRiyazSubTab) => void;
  selectedTaalId?: 'dadra' | 'keharwa' | 'teentaal';
  onUpdatePreferences: (patch: Partial<LearningPreferencesRecord>) => void;
  onSaveLessonProgress: (input: {
    lessonId: string;
    moduleWeek: number;
    category: 'curriculum' | 'semi_classical' | 'taal';
    completed?: boolean;
    completedWithoutMic?: boolean;
    practiceNotes?: string;
    addedSeconds?: number;
  }) => void;
  onRecordRiyazPlanRun: (input: {
    slot: 'morning' | 'evening';
    modeLabel: string;
    plannedMinutes: number;
    actualMinutes: number;
    completedStepsCount: number;
    totalStepsCount: number;
    notes: string;
    dateStr: string;
  }) => void;
}

function formatTimerMMSS(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DailyRiyazHub({
  saHz,
  saNote,
  unlockedLevel,
  challengeProgress,
  selectedChallengeId,
  onSelectChallenge,
  onAttemptRecorded,
  academyStore,
  activeSubTab,
  onChangeSubTab,
  selectedTaalId,
  onUpdatePreferences,
  onSaveLessonProgress,
  onRecordRiyazPlanRun,
}: DailyRiyazHubProps) {
  const [slot, setSlot] = useState<'morning' | 'evening'>('morning');
  const [modeKey, setModeKey] = useState<RiyazModeKey>('standard');
  const [showCustomEditor, setShowCustomEditor] = useState(false);

  const [customMorningDraft, setCustomMorningDraft] = useState<Record<string, number>>(
    academyStore.preferences.customMorningDurations || {}
  );
  const [customEveningDraft, setCustomEveningDraft] = useState<Record<string, number>>(
    academyStore.preferences.customEveningDurations || {}
  );

  const activeSteps: GuidedRiyazStep[] = useMemo(() => {
    return slot === 'morning'
      ? getMorningRiyazSteps(modeKey, customMorningDraft)
      : getEveningRiyazSteps(modeKey, customEveningDraft);
  }, [slot, modeKey, customMorningDraft, customEveningDraft]);

  const plannedTotalMinutes = useMemo(
    () => computeTotalPlannedMinutes(activeSteps),
    [activeSteps]
  );

  // Live guided runner state
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);
  const [timerRunning, setTimerRunning] = useState(false);
  const [stepRemainingSec, setStepRemainingSec] = useState(
    (activeSteps[0]?.minutes ?? 3) * 60
  );
  const [sessionElapsedSec, setSessionElapsedSec] = useState(0);
  const [sessionNotes, setSessionNotes] = useState('');
  const [planSavedBanner, setPlanSavedBanner] = useState<string | null>(null);
  const [tanpuraOn, setTanpuraOn] = useState(() => audioSynth.isTanpuraPlaying());

  const currentStep = activeSteps[currentStepIdx] || activeSteps[0];
  const currentStepRef = useRef(currentStep);
  currentStepRef.current = currentStep;

  // Reset step timer when slot or mode switches cleanly (while not actively running)
  useEffect(() => {
    setTimerRunning(false);
    setCurrentStepIdx(0);
    setCompletedStepIds([]);
    setSessionElapsedSec(0);
    const first = activeSteps[0];
    setStepRemainingSec((first?.minutes ?? 3) * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, modeKey]);

  // Countdown clock when runner is active
  useEffect(() => {
    if (!timerRunning) return;
    const intervalId = window.setInterval(() => {
      setSessionElapsedSec((prev) => prev + 1);
      setStepRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          const stepId = currentStepRef.current?.id;
          if (stepId) {
            setCompletedStepIds((old) =>
              old.includes(stepId) ? old : [...old, stepId]
            );
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalId);
  }, [timerRunning]);

  const handleSelectStep = (idx: number) => {
    setTimerRunning(false);
    setCurrentStepIdx(idx);
    const st = activeSteps[idx];
    setStepRemainingSec((st?.minutes ?? 3) * 60);
  };

  const handleSkipStep = () => {
    setTimerRunning(false);
    const nextIdx = (currentStepIdx + 1) % activeSteps.length;
    setCurrentStepIdx(nextIdx);
    setStepRemainingSec((activeSteps[nextIdx]?.minutes ?? 3) * 60);
  };

  const handleRepeatStep = () => {
    setTimerRunning(false);
    setStepRemainingSec((currentStep?.minutes ?? 3) * 60);
  };

  const handleMarkStepComplete = () => {
    if (!currentStep) return;
    setCompletedStepIds((prev) =>
      prev.includes(currentStep.id) ? prev : [...prev, currentStep.id]
    );
    if (currentStepIdx + 1 < activeSteps.length) {
      handleSelectStep(currentStepIdx + 1);
    } else {
      setTimerRunning(false);
    }
  };

  const handleSaveCustomPlan = () => {
    setModeKey('custom');
    if (slot === 'morning') {
      const steps = getMorningRiyazSteps('custom', customMorningDraft);
      onUpdatePreferences({
        customMorningDurations: customMorningDraft,
        morningPlanMinutes: computeTotalPlannedMinutes(steps),
      });
    } else {
      const steps = getEveningRiyazSteps('custom', customEveningDraft);
      onUpdatePreferences({
        customEveningDurations: customEveningDraft,
        eveningPlanMinutes: computeTotalPlannedMinutes(steps),
      });
    }
    setShowCustomEditor(false);
    setStepRemainingSec((activeSteps[currentStepIdx]?.minutes ?? 3) * 60);
  };

  const handleSaveCompletedPlanRun = () => {
    const modeLabel =
      modeKey === 'quick_10'
        ? 'Quick (10m)'
        : modeKey === 'extended_30'
        ? 'Extended (30m)'
        : modeKey === 'custom'
        ? 'Custom'
        : slot === 'morning'
        ? 'Standard (20m)'
        : 'Standard (25m)';
    const actualMins = Math.max(1, Math.round(sessionElapsedSec / 60) || completedStepIds.length * 2);
    onRecordRiyazPlanRun({
      slot,
      modeLabel,
      plannedMinutes: plannedTotalMinutes,
      actualMinutes: actualMins,
      completedStepsCount: completedStepIds.length,
      totalStepsCount: activeSteps.length,
      notes: sessionNotes.trim(),
      dateStr: getLocalDateStr(),
    });
    setPlanSavedBanner(
      `${slot === 'morning' ? 'Morning' : 'Evening'} Riyaz saved (${actualMins} min actual / ${plannedTotalMinutes} min planned).`
    );
    setTimerRunning(false);
    setSessionNotes('');
    window.setTimeout(() => setPlanSavedBanner(null), 4000);
  };

  const subTabs: { id: DailyRiyazSubTab; label: string; icon: typeof Sun }[] = [
    { id: 'planner', label: 'Morning & Evening Planner', icon: Sun },
    { id: 'pitch', label: 'Live Pitch & Demo Studio', icon: Activity },
    { id: 'semi_classical', label: 'Semi-Classical Studio', icon: Sparkles },
    { id: 'taal', label: 'Taal & Rhythm Trainer', icon: Drum },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">Daily Practice Workspace</p>
          <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            Daily Riyaz Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#181715] border border-[#F4EFE6]/10 rounded-lg">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C8A253] text-[#111110] font-semibold'
                    : 'text-[#A9A192] hover:text-[#F4EFE6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: GUIDED MORNING & EVENING PLANNER */}
      {activeSubTab === 'planner' && (
        <div className="space-y-6">
          {/* Slot & Duration Controls */}
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 p-1 bg-[#111110] rounded-lg border border-[#F4EFE6]/10">
              <button
                type="button"
                onClick={() => setSlot('morning')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  slot === 'morning'
                    ? 'bg-[#C8A253] text-[#111110]'
                    : 'text-[#A9A192] hover:text-[#F4EFE6]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Morning Riyaz
              </button>
              <button
                type="button"
                onClick={() => setSlot('evening')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  slot === 'evening'
                    ? 'bg-[#C8A253] text-[#111110]'
                    : 'text-[#A9A192] hover:text-[#F4EFE6]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Evening Riyaz
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'quick_10', label: 'Quick · 10m' },
                  {
                    key: 'standard',
                    label: slot === 'morning' ? 'Standard · 20m' : 'Standard · 25m',
                  },
                  { key: 'extended_30', label: 'Extended · 30m' },
                  { key: 'custom', label: 'Custom Plan' },
                ] as { key: RiyazModeKey; label: string }[]
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setModeKey(m.key);
                    if (m.key === 'custom') setShowCustomEditor(true);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    modeKey === m.key
                      ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                      : 'bg-[#111110] border-[#F4EFE6]/10 text-[#A9A192] hover:text-[#F4EFE6]'
                  }`}
                >
                  {m.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowCustomEditor((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Edit Durations
              </button>
            </div>
          </div>

          {/* Optional Custom Duration Editor */}
          {showCustomEditor && (
            <div className="bg-[#181715] border border-[#C8A253]/40 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                  Customize {slot === 'morning' ? 'Morning' : 'Evening'} Step Durations
                </h2>
                <span className="font-mono-tabular text-xs text-[#C8A253]">
                  Total: {plannedTotalMinutes} min
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {activeSteps.map((st) => {
                  const val =
                    slot === 'morning'
                      ? customMorningDraft[st.id] ?? st.minutes
                      : customEveningDraft[st.id] ?? st.minutes;
                  return (
                    <div
                      key={st.id}
                      className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-3 space-y-2"
                    >
                      <p className="text-xs font-medium text-[#F4EFE6] truncate">{st.title}</p>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={45}
                          value={val}
                          onChange={(e) => {
                            const num = Math.max(1, Math.min(45, Number(e.target.value) || 1));
                            if (slot === 'morning') {
                              setCustomMorningDraft((p) => ({ ...p, [st.id]: num }));
                            } else {
                              setCustomEveningDraft((p) => ({ ...p, [st.id]: num }));
                            }
                            setModeKey('custom');
                          }}
                          className="w-16 bg-[#181715] border border-[#F4EFE6]/15 rounded px-2 py-1 text-xs font-mono-tabular text-[#F4EFE6]"
                        />
                        <span className="text-xs text-[#A9A192]">min</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomEditor(false)}
                  className="px-3.5 py-2 text-xs rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustomPlan}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Custom Plan
                </button>
              </div>
            </div>
          )}

          {/* Main Split: 5-Step Agenda + Active Step Timer & Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Step List */}
            <aside className="lg:col-span-5 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">
                    {slot === 'morning' ? 'Morning Voice Routine' : 'Evening Music Routine'}
                  </h2>
                  <p className="text-xs text-[#A9A192]">
                    {completedStepIds.length} of {activeSteps.length} steps completed ·{' '}
                    {plannedTotalMinutes} min total
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {activeSteps.map((step, idx) => {
                  const isActive = idx === currentStepIdx;
                  const isDone = completedStepIds.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleSelectStep(idx)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isActive
                          ? 'bg-[#211F1C] border-[#C8A253] text-[#F4EFE6]'
                          : isDone
                          ? 'bg-[#111110] border-emerald-500/30 text-[#F4EFE6]/85'
                          : 'bg-[#111110] border-[#F4EFE6]/10 text-[#A9A192] hover:text-[#F4EFE6]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs text-[#C8A253]">
                            0{idx + 1}
                          </span>
                          <p className="text-sm font-medium truncate">{step.title}</p>
                        </div>
                        <p className="text-xs opacity-75 truncate">{step.focusLabel}</p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <span className="font-mono-tabular text-xs">{step.minutes}m</span>
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Active Step Player */}
            <section className="lg:col-span-7 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
                <div>
                  <p className="text-xs text-[#C8A253] mb-1">
                    Step {currentStepIdx + 1} of {activeSteps.length} · {currentStep.focusLabel}
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-[#F4EFE6]">
                    {currentStep.title}
                  </h2>
                </div>

                <div className="text-right">
                  <p className="text-xs text-[#A9A192]">Step Countdown</p>
                  <p className="font-mono-tabular text-3xl font-semibold text-[#C8A253]">
                    {formatTimerMMSS(stepRemainingSec)}
                  </p>
                </div>
              </div>

              {/* Hindi Guided Instruction */}
              <div className="bg-[#111110] border border-[#C8A253]/25 rounded-lg p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#C8A253]">
                  Guided Instruction (Hindi)
                </p>
                <p className="text-sm text-[#F4EFE6]/95 leading-relaxed">
                  {currentStep.hindiInstruction}
                </p>
              </div>

              {/* Reference Audio + Tanpura Dock */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const next = audioSynth.toggleTanpura(saHz);
                    setTanpuraOn(next);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    tanpuraOn
                      ? 'bg-[#C8A253] text-[#111110] border-[#C8A253]'
                      : 'bg-[#111110] text-[#F4EFE6] border-[#F4EFE6]/15 hover:border-[#C8A253]/60'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  {tanpuraOn ? `Tanpura On (${saNote})` : `Start Tanpura (${saNote})`}
                </button>

                {currentStep.audioTokens && currentStep.audioTokens.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      audioSynth.playReferencePhrase(currentStep.audioTokens!, saHz, 850)
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#C8A253]" />
                    Hear Reference Swaras
                  </button>
                )}

                {currentStep.linkedChallengeId && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChallenge(currentStep.linkedChallengeId!);
                      onChangeSubTab('pitch');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                  >
                    Open in Live Pitch Studio
                  </button>
                )}
              </div>

              {/* Timer Controls */}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F4EFE6]/10">
                <button
                  type="button"
                  onClick={() => setTimerRunning((v) => !v)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors cursor-pointer"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause Timer
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      {stepRemainingSec === currentStep.minutes * 60
                        ? 'Start Step'
                        : 'Resume Step'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleMarkStepComplete}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Step Complete
                </button>

                <button
                  type="button"
                  onClick={handleSkipStep}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </button>

                <button
                  type="button"
                  onClick={handleRepeatStep}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Repeat
                </button>
              </div>

              {/* Session Notes & Save Summary */}
              <div className="pt-4 border-t border-[#F4EFE6]/10 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#A9A192]">
                  <span>Session Notes & Reflection</span>
                  <span className="font-mono-tabular inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Elapsed: {formatTimerMMSS(sessionElapsedSec)} · Planned: {plannedTotalMinutes}m
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="How did your voice feel? Any difficult swaras or phrases to revise tomorrow..."
                  className="w-full bg-[#111110] border border-[#F4EFE6]/12 rounded-lg px-3.5 py-2.5 text-xs text-[#F4EFE6] placeholder:text-[#A9A192]/50 focus:outline-none focus:border-[#C8A253]"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {planSavedBanner ? (
                    <span className="text-xs text-emerald-400">{planSavedBanner}</span>
                  ) : (
                    <span className="text-xs text-[#A9A192]">
                      Saves completed routine duration cleanly without altering mic pitch scores.
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveCompletedPlanRun}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#211F1C] border border-[#C8A253]/60 text-[#F4EFE6] hover:bg-[#C8A253] hover:text-[#111110] transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Guided Session Summary
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Recent Guided Routine Logs */}
          {academyStore.riyazPlans.length > 0 && (
            <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6">
              <h3 className="font-display text-2xl font-semibold mb-4">
                Recent Guided Riyaz Summaries
              </h3>
              <div className="divide-y divide-[#F4EFE6]/10">
                {academyStore.riyazPlans.slice(0, 5).map((run) => (
                  <div
                    key={run.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F4EFE6]">
                        {run.slot === 'morning' ? 'Morning Riyaz' : 'Evening Riyaz'} ·{' '}
                        {run.modeLabel}
                      </p>
                      <p className="text-[#A9A192]">
                        {run.dateStr} · {run.completedStepsCount}/{run.totalStepsCount} steps
                        {run.notes ? ` · "${run.notes}"` : ''}
                      </p>
                    </div>
                    <div className="font-mono-tabular text-right">
                      <span className="text-[#C8A253] font-semibold">
                        {run.actualMinutes}m actual
                      </span>
                      <span className="text-[#A9A192]"> / {run.plannedMinutes}m planned</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LIVE PITCH & DEMO STUDIO (Existing 7-Level Mic Coach Intact) */}
      {activeSubTab === 'pitch' && (
        <ChallengeStudio
          saHz={saHz}
          saNote={saNote}
          unlockedLevel={unlockedLevel}
          challengeProgress={challengeProgress}
          selectedChallengeId={selectedChallengeId}
          onSelectChallenge={onSelectChallenge}
          onAttemptRecorded={onAttemptRecorded}
        />
      )}

      {/* TAB 3: SEMI-CLASSICAL STUDIO */}
      {activeSubTab === 'semi_classical' && (
        <SemiClassicalStudioView
          saHz={saHz}
          saNote={saNote}
          lessonProgress={academyStore.lessonProgress}
          onSaveLessonProgress={onSaveLessonProgress}
          onOpenPitchChallenge={(challengeId) => {
            onSelectChallenge(challengeId);
            onChangeSubTab('pitch');
          }}
        />
      )}

      {/* TAB 4: TAAL & RHYTHM TRAINER */}
      {activeSubTab === 'taal' && (
        <TaalTrainerView
          initialTaalId={selectedTaalId}
          lessonProgress={academyStore.lessonProgress}
          onSaveLessonProgress={onSaveLessonProgress}
        />
      )}
    </div>
  );
}
