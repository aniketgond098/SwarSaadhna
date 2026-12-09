import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Volume2,
  Play,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Lock,
  Radio,
  Activity,
} from 'lucide-react';
import { createDemoPitchSample } from '../audio/pitchDemoSimulator';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { PitchSample, useMicrophonePitch } from '../audio/useMicrophonePitch';
import {
  ChallengeEvaluation,
  RIYAZ_CHALLENGES,
  RIYAZ_LEVELS,
  RiyazChallenge,
  evaluateChallengePerformance,
} from '../curriculum/riyazCurriculum';
import {
  RAGAS,
  SWAR_MAP,
  centsBetweenFrequencies,
  parseSwarToken,
  swarTokenToFrequency,
} from '../music/hindustaniTheory';
import { ChallengeProgressRecord } from '../services/progressService';
import { PitchCanvasGraph } from './PitchCanvasGraph';

interface ChallengeStudioProps {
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
}

export function ChallengeStudio({
  saHz,
  saNote,
  unlockedLevel,
  challengeProgress,
  selectedChallengeId,
  onSelectChallenge,
  onAttemptRecorded,
}: ChallengeStudioProps) {
  const challenge = useMemo(
    () => RIYAZ_CHALLENGES.find((c) => c.id === selectedChallengeId) || RIYAZ_CHALLENGES[0],
    [selectedChallengeId]
  );

  const [selectedLevelTab, setSelectedLevelTab] = useState<number>(challenge.level);
  const [tanpuraOn, setTanpuraOn] = useState(false);
  const [tanpuraVolume, setTanpuraVolume] = useState(0.28);
  const [tanpuraString, setTanpuraString] = useState<'P' | 'm'>('P');
  const [playingRefIndex, setPlayingRefIndex] = useState<number | null>(null);
  const [isRecordingSession, setIsRecordingSession] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sustainedOnTargetSec, setSustainedOnTargetSec] = useState(0);
  const [evaluation, setEvaluation] = useState<ChallengeEvaluation | null>(null);

  // Isolated Demo Mode state (strictly UI preview only — never saved to progress/Firestore)
  const [demoModeActive, setDemoModeActive] = useState(false);
  const [demoSample, setDemoSample] = useState<PitchSample | null>(null);
  const [demoHistory, setDemoHistory] = useState<PitchSample[]>([]);
  const [demoStability, setDemoStability] = useState(0);
  const [demoActiveNoteIdx, setDemoActiveNoteIdx] = useState<number | null>(null);
  const [demoPreviewEvaluation, setDemoPreviewEvaluation] = useState<ChallengeEvaluation | null>(null);

  const sessionFramesRef = useRef<{ frequencyHz: number | null; timestamp: number }[]>([]);
  const sessionStartTimeRef = useRef<number>(0);
  const demoFramesRef = useRef<{ frequencyHz: number | null; timestamp: number }[]>([]);
  const demoHistoryRef = useRef<PitchSample[]>([]);
  const demoStartTimeRef = useRef<number>(0);

  const mic = useMicrophonePitch(saHz);

  // Sync level tab when challenge changes externally
  useEffect(() => {
    setSelectedLevelTab(challenge.level);
    setEvaluation(null);
    setDemoModeActive(false);
    setDemoSample(null);
    setDemoHistory([]);
    setDemoStability(0);
    setDemoActiveNoteIdx(null);
    setDemoPreviewEvaluation(null);
    setElapsedSeconds(0);
    setSustainedOnTargetSec(0);
    sessionFramesRef.current = [];
    demoFramesRef.current = [];
    demoHistoryRef.current = [];
    audioSynth.stopReferencePhrase();
    setPlayingRefIndex(null);
  }, [challenge.id, challenge.level]);

  // Update tanpura pitch if user changes Sa
  useEffect(() => {
    audioSynth.setSaHz(saHz);
    if (tanpuraOn) {
      audioSynth.stopTanpura();
      audioSynth.startTanpura(saHz);
    }
  }, [saHz]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      audioSynth.stopReferencePhrase();
      audioSynth.stopTanpura();
    };
  }, []);

  // Capture live voiced frames while recording session is active
  useEffect(() => {
    if (!isRecordingSession || !mic.isListening || !mic.currentSample) return;
    const sample = mic.currentSample;
    sessionFramesRef.current.push({
      frequencyHz: sample.frequencyHz,
      timestamp: sample.timestamp,
    });

    // Track continuous hold time on target swar for sustain exercises
    if (challenge.mode === 'sustain' && sample.frequencyHz !== null) {
      const targetFreq = swarTokenToFrequency(challenge.targetSequence[0], saHz);
      const diffCents = Math.abs(centsBetweenFrequencies(sample.frequencyHz, targetFreq));
      if (diffCents <= 28) {
        setSustainedOnTargetSec((prev) => Math.round((prev + 0.032) * 10) / 10);
      }
    }
  }, [isRecordingSession, mic.isListening, mic.currentSample, challenge, saHz]);

  // Session duration clock (for either live recording or isolated Demo Mode timer)
  useEffect(() => {
    if (!isRecordingSession && !demoModeActive) return;
    const id = window.setInterval(() => {
      const start = demoModeActive ? demoStartTimeRef.current : sessionStartTimeRef.current;
      setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [isRecordingSession, demoModeActive]);

  // Isolated Demo Mode tick loop (strictly for UI preview without microphone)
  useEffect(() => {
    if (!demoModeActive) return;
    const id = window.setInterval(() => {
      const elapsedMs = Date.now() - demoStartTimeRef.current;
      const { sample, activeNoteIndex, stabilityScore } = createDemoPitchSample({
        targetSequence: challenge.targetSequence,
        saHz,
        elapsedMs,
        noteDurationMs: challenge.noteDurationMs,
      });

      const cutoff = sample.timestamp - 10000;
      const nextHist = [...demoHistoryRef.current.filter((s) => s.timestamp >= cutoff), sample];
      demoHistoryRef.current = nextHist;
      demoFramesRef.current.push({ frequencyHz: sample.frequencyHz, timestamp: sample.timestamp });

      if (challenge.mode === 'sustain' && sample.frequencyHz !== null) {
        const targetFreq = swarTokenToFrequency(challenge.targetSequence[0], saHz);
        const diffCents = Math.abs(centsBetweenFrequencies(sample.frequencyHz, targetFreq));
        if (diffCents <= 28) {
          setSustainedOnTargetSec((prev) => Math.round((prev + 0.032) * 10) / 10);
        }
      }

      setDemoSample(sample);
      setDemoHistory(nextHist);
      setDemoStability(stabilityScore);
      setDemoActiveNoteIdx(activeNoteIndex);
    }, 32);

    return () => clearInterval(id);
  }, [demoModeActive, challenge, saHz]);

  const activeSample = demoModeActive ? demoSample : mic.currentSample;
  const activeHistory = demoModeActive ? demoHistory : mic.history;
  const activeIsListening = demoModeActive || mic.isListening;
  const activeStability = demoModeActive ? demoStability : mic.stabilityScore;
  const activeSignalQuality = demoModeActive ? ('clear' as const) : mic.signalQuality;
  const effectiveActiveTargetIdx = demoModeActive ? demoActiveNoteIdx : playingRefIndex;

  const activeTargetToken = useMemo(() => {
    if (effectiveActiveTargetIdx !== null && challenge.targetSequence[effectiveActiveTargetIdx]) {
      return challenge.targetSequence[effectiveActiveTargetIdx];
    }
    if (challenge.targetSequence.length === 1) {
      return challenge.targetSequence[0];
    }
    // During multi-note singing, highlight the target swar closest to the live detected pitch
    if (activeSample?.frequencyHz) {
      let bestIdx = 0;
      let minDiff = Infinity;
      challenge.targetSequence.forEach((tok, idx) => {
        const tf = swarTokenToFrequency(tok, saHz);
        const diff = Math.abs(centsBetweenFrequencies(activeSample.frequencyHz!, tf));
        if (diff < minDiff) {
          minDiff = diff;
          bestIdx = idx;
        }
      });
      return challenge.targetSequence[bestIdx];
    }
    return challenge.targetSequence[0];
  }, [effectiveActiveTargetIdx, challenge.targetSequence, activeSample, saHz]);

  const activeTargetParsed = parseSwarToken(activeTargetToken);
  const activeTargetSwarDef =
    SWAR_MAP.find((s) => s.id === activeTargetParsed.swarId) || SWAR_MAP[0];
  const activeTargetHz = swarTokenToFrequency(activeTargetToken, saHz);

  // Live cents offset relative to the active target swar
  const liveCentsVsTarget = useMemo(() => {
    if (!activeSample?.frequencyHz) return null;
    return Math.round(centsBetweenFrequencies(activeSample.frequencyHz, activeTargetHz));
  }, [activeSample, activeTargetHz]);

  const handleToggleTanpura = () => {
    const next = audioSynth.toggleTanpura(saHz);
    setTanpuraOn(next);
  };

  const handlePlayReference = () => {
    if (playingRefIndex !== null) {
      audioSynth.stopReferencePhrase();
      setPlayingRefIndex(null);
      return;
    }
    audioSynth.playReferencePhrase(
      challenge.targetSequence,
      saHz,
      challenge.noteDurationMs,
      (idx) => setPlayingRefIndex(idx)
    );
  };

  const handleStartListeningSession = async () => {
    // Always stop Demo Mode before starting real microphone recording
    setDemoModeActive(false);
    setDemoPreviewEvaluation(null);
    setDemoSample(null);
    setDemoHistory([]);
    demoFramesRef.current = [];
    demoHistoryRef.current = [];

    setEvaluation(null);
    setElapsedSeconds(0);
    setSustainedOnTargetSec(0);
    sessionFramesRef.current = [];
    sessionStartTimeRef.current = Date.now();
    mic.clearHistory();

    const ok = mic.isListening ? true : await mic.startListening();
    if (ok) {
      setIsRecordingSession(true);
    }
  };

  const handleFinishAndEvaluate = async () => {
    setIsRecordingSession(false);
    mic.stopListening();
    const totalDuration = Math.max(
      1,
      Math.round((Date.now() - sessionStartTimeRef.current) / 1000)
    );
    const result = evaluateChallengePerformance(
      challenge,
      saHz,
      sessionFramesRef.current,
      totalDuration
    );
    setEvaluation(result);
    await onAttemptRecorded(challenge, result, totalDuration);
  };

  const handleStartDemoMode = () => {
    setIsRecordingSession(false);
    mic.stopListening();
    mic.clearHistory();
    setEvaluation(null);
    setDemoPreviewEvaluation(null);
    setElapsedSeconds(0);
    setSustainedOnTargetSec(0);
    demoFramesRef.current = [];
    demoHistoryRef.current = [];
    setDemoHistory([]);
    setDemoSample(null);
    demoStartTimeRef.current = Date.now();
    setDemoModeActive(true);
  };

  const handleStopDemoMode = () => {
    setDemoModeActive(false);
    setDemoActiveNoteIdx(null);
    const totalDuration = Math.max(
      1,
      Math.round((Date.now() - demoStartTimeRef.current) / 1000)
    );
    // Compute UI-only simulated preview summary; NEVER persists or calls onAttemptRecorded
    const simPreview = evaluateChallengePerformance(
      challenge,
      saHz,
      demoFramesRef.current,
      totalDuration
    );
    setDemoPreviewEvaluation(simPreview);
  };

  const handleResetSession = () => {
    setIsRecordingSession(false);
    setDemoModeActive(false);
    setDemoPreviewEvaluation(null);
    setDemoSample(null);
    setDemoHistory([]);
    setDemoStability(0);
    setDemoActiveNoteIdx(null);
    demoFramesRef.current = [];
    demoHistoryRef.current = [];
    mic.stopListening();
    mic.clearHistory();
    setEvaluation(null);
    setElapsedSeconds(0);
    setSustainedOnTargetSec(0);
    sessionFramesRef.current = [];
  };

  const nextChallenge = useMemo(() => {
    const idx = RIYAZ_CHALLENGES.findIndex((c) => c.id === challenge.id);
    if (idx === -1 || idx + 1 >= RIYAZ_CHALLENGES.length) return null;
    const candidate = RIYAZ_CHALLENGES[idx + 1];
    if (candidate.level <= unlockedLevel) return candidate;
    return null;
  }, [challenge.id, unlockedLevel]);

  const challengesInLevel = useMemo(
    () => RIYAZ_CHALLENGES.filter((c) => c.level === selectedLevelTab),
    [selectedLevelTab]
  );

  const activeRaga = RAGAS[challenge.ragaId] || RAGAS.bilawal;
  const currentChallengeProgress = challengeProgress[challenge.id];

  // Live sharp/flat status text & indicator
  const tuningFeedback = useMemo(() => {
    if (!activeIsListening) {
      return {
        label: mic.hasMicrophone === false ? 'No microphone detected' : 'Microphone idle',
        tone: 'neutral' as const,
      };
    }
    if (activeSignalQuality === 'silent') return { label: 'Sing or hum clearly', tone: 'neutral' as const };
    if (activeSignalQuality === 'noisy' || liveCentsVsTarget === null) {
      return { label: 'Unsteady pitch / room noise', tone: 'warn' as const };
    }
    if (Math.abs(liveCentsVsTarget) <= 18) {
      return { label: 'In Tune (Shuddha Center)', tone: 'good' as const };
    }
    if (liveCentsVsTarget > 18) {
      return {
        label: `Sharp (+${liveCentsVsTarget}¢) — relax slightly down`,
        tone: 'warn' as const,
      };
    }
    return {
      label: `Flat (${liveCentsVsTarget}¢) — support breath upward`,
      tone: 'warn' as const,
    };
  }, [activeIsListening, activeSignalQuality, liveCentsVsTarget, mic.hasMicrophone]);

  const needlePercent = useMemo(() => {
    if (liveCentsVsTarget === null) return 50;
    const clamped = Math.max(-50, Math.min(50, liveCentsVsTarget));
    return ((clamped + 50) / 100) * 100;
  }, [liveCentsVsTarget]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT RAIL: 7-Level Curriculum Navigator */}
      <aside className="lg:col-span-4 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5 flex flex-col">
        <div className="mb-4">
          <p className="text-xs text-[#C8A253] mb-1">Progressive Riyaz Path</p>
          <h2 className="font-display text-2xl font-semibold">Levels 1–7</h2>
        </div>

        {/* Level selector pills (interactive segmented tabs) */}
        <div className="grid grid-cols-7 gap-1 p-1 bg-[#111110] rounded-lg mb-4">
          {RIYAZ_LEVELS.map((lvl) => {
            const isLocked = lvl.level > unlockedLevel;
            const isSelected = lvl.level === selectedLevelTab;
            return (
              <button
                key={lvl.level}
                type="button"
                onClick={() => setSelectedLevelTab(lvl.level)}
                className={`py-2 text-xs font-mono-tabular font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center gap-0.5 ${
                  isSelected
                    ? 'bg-[#C8A253] text-[#111110]'
                    : isLocked
                    ? 'text-[#A9A192]/40 hover:text-[#A9A192]/70'
                    : 'text-[#A9A192] hover:text-[#F4EFE6]'
                }`}
                title={`Level ${lvl.level}: ${lvl.name}`}
              >
                {lvl.level}
              </button>
            );
          })}
        </div>

        {/* Selected Level Header */}
        {(() => {
          const info = RIYAZ_LEVELS.find((l) => l.level === selectedLevelTab)!;
          const isLocked = info.level > unlockedLevel;
          return (
            <div className="pb-4 mb-4 border-b border-[#F4EFE6]/10">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="font-display text-xl font-semibold">
                  {info.level}. {info.name}
                </h3>
                {isLocked && (
                  <span className="inline-flex items-center gap-1 text-xs text-[#A9A192]">
                    <Lock className="w-3.5 h-3.5" />
                    Locked
                  </span>
                )}
              </div>
              <p className="text-xs text-[#A9A192] leading-relaxed">
                {isLocked ? info.unlockRequirementText : info.description}
              </p>
            </div>
          );
        })()}

        {/* Challenge List */}
        <div className="space-y-1.5 overflow-y-auto max-h-[540px] pr-1">
          {challengesInLevel.map((item) => {
            const isLocked = item.level > unlockedLevel;
            const isActive = item.id === challenge.id;
            const prog = challengeProgress[item.id];
            return (
              <button
                key={item.id}
                type="button"
                disabled={isLocked}
                onClick={() => onSelectChallenge(item.id)}
                className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                  isActive
                    ? 'bg-[#211F1C] border-[#C8A253]/70 text-[#F4EFE6]'
                    : isLocked
                    ? 'bg-[#111110]/50 border-transparent text-[#A9A192]/40 cursor-not-allowed'
                    : 'bg-transparent border-transparent hover:bg-[#211F1C]/60 text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-xs opacity-75 truncate">{item.subtitle}</p>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  {prog?.completed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-mono-tabular text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {prog.bestAccuracy}%
                    </span>
                  ) : prog ? (
                    <span className="text-xs font-mono-tabular text-[#C8A253]">
                      {prog.bestAccuracy}%
                    </span>
                  ) : isLocked ? (
                    <Lock className="w-3.5 h-3.5 opacity-50" />
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* MAIN STAGE: Live Acoustic Riyaz Studio */}
      <section className="lg:col-span-8 space-y-6">
        {/* Top Challenge Header + Tanpura Bar */}
        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F4EFE6]/10">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#A9A192] mb-1.5">
                <span className="text-[#C8A253]">Level {challenge.level}</span>
                <span aria-hidden="true">·</span>
                <span>{activeRaga.name}</span>
                <span aria-hidden="true">·</span>
                <span>Sa at {saNote} ({saHz.toFixed(1)} Hz)</span>
              </div>
              <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
                {challenge.title}
              </h1>
              <p className="text-sm text-[#A9A192] mt-1">{challenge.guidance}</p>
            </div>

            {currentChallengeProgress && (
              <div className="text-right shrink-0">
                <p className="text-xs text-[#A9A192]">Best Recorded Score</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#C8A253]">
                  {currentChallengeProgress.bestAccuracy}%
                </p>
              </div>
            )}
          </div>

          {/* Target Swar Sequence & Reference Audio + Tanpura Strip */}
          <div className="pt-5 flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs text-[#A9A192]">
                  Target Swar Sequence ({challenge.targetSequence.length === 1 ? 'Hold steady' : 'Sing in order'})
                </span>
                <span className="font-mono-tabular text-xs text-[#C8A253]">
                  Active Target: {activeTargetParsed.label} ({activeTargetSwarDef.devanagari}) ·{' '}
                  {activeTargetHz.toFixed(1)} Hz
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {challenge.targetSequence.map((token, idx) => {
                  const parsed = parseSwarToken(token);
                  const swarDef = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
                  const isHighlighted =
                    effectiveActiveTargetIdx === idx ||
                    (challenge.targetSequence.length === 1 && idx === 0);
                  const lyric = challenge.lyrics?.[idx];

                  return (
                    <button
                      key={`${token}-${idx}`}
                      type="button"
                      onClick={() => audioSynth.playReferenceSwar(token, saHz, 1.3)}
                      title={`Click to hear ${swarDef.fullName} (${swarTokenToFrequency(token, saHz).toFixed(1)} Hz)`}
                      className={`px-3.5 py-2 rounded-lg border text-center transition-colors cursor-pointer ${
                        isHighlighted
                          ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                          : 'bg-[#111110] border-[#F4EFE6]/10 text-[#F4EFE6]/85 hover:border-[#C8A253]/50'
                      }`}
                    >
                      <div className="font-mono-tabular text-sm font-semibold">{parsed.label}</div>
                      <div className="text-[11px] text-[#A9A192]">
                        {lyric || swarDef.devanagari}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Audio & Tanpura Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F4EFE6]/10">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayReference}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-[#F4EFE6]/15 bg-[#111110] text-[#F4EFE6] hover:border-[#C8A253]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {playingRefIndex !== null ? (
                    <>
                      <Square className="w-3.5 h-3.5 text-[#C8A253]" />
                      Stop Reference
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#C8A253]" />
                      Play Reference Audio
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleTanpura}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tanpuraOn
                      ? 'bg-[#C8A253] text-[#111110] border-[#C8A253]'
                      : 'bg-[#111110] text-[#F4EFE6] border-[#F4EFE6]/15 hover:border-[#C8A253]/70'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  {tanpuraOn ? 'Tanpura On' : 'Tanpura Off'}
                </button>
              </div>

              {/* Tanpura String & Volume */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1 p-0.5 bg-[#111110] rounded-md border border-[#F4EFE6]/10">
                  <button
                    type="button"
                    onClick={() => {
                      setTanpuraString('P');
                      audioSynth.setTanpuraStringMode('P');
                    }}
                    className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                      tanpuraString === 'P'
                        ? 'bg-[#211F1C] text-[#C8A253] font-medium'
                        : 'text-[#A9A192]'
                    }`}
                  >
                    Pa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTanpuraString('m');
                      audioSynth.setTanpuraStringMode('m');
                    }}
                    className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                      tanpuraString === 'm'
                        ? 'bg-[#211F1C] text-[#C8A253] font-medium'
                        : 'text-[#A9A192]'
                    }`}
                  >
                    ma
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#A9A192]">Drone</span>
                  <input
                    type="range"
                    min={0.05}
                    max={0.6}
                    step={0.05}
                    value={tanpuraVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setTanpuraVolume(v);
                      audioSynth.setTanpuraVolume(v);
                    }}
                    aria-label="Tanpura Volume"
                    className="riyaz-slider w-24"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Pitch Feedback + Canvas Trace */}
        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-5">
          {demoModeActive && (
            <div className="p-3.5 rounded-lg bg-[#C8A253]/12 border border-[#C8A253]/50 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-[#F4EFE6]">
                <span className="font-semibold text-[#C8A253]">Demo Mode Active (Simulated Pitch Data — UI Preview Only):</span>{' '}
                Showing simulated pitch traces for interface testing. Simulated sessions never save progress or unlock levels.
              </div>
              <button
                type="button"
                onClick={handleStopDemoMode}
                className="px-3 py-1.5 rounded bg-[#C8A253] text-[#111110] font-semibold hover:bg-[#D8B467] cursor-pointer shrink-0"
              >
                Stop Demo
              </button>
            </div>
          )}

          {mic.errorMessage ? (
            <div className="p-3.5 rounded-lg bg-amber-950/40 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
              <span>{mic.errorMessage}</span>
              {!demoModeActive && (
                <button
                  type="button"
                  onClick={handleStartDemoMode}
                  className="px-3 py-1.5 rounded bg-[#C8A253] text-[#111110] font-semibold hover:bg-[#D8B467] cursor-pointer shrink-0"
                >
                  Launch Demo Mode
                </button>
              )}
            </div>
          ) : !demoModeActive && mic.hasMicrophone === false ? (
            <div className="p-3.5 rounded-lg bg-[#111110] border border-[#C8A253]/30 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A9A192]">
              <span>
                No microphone detected on this device. Tanpura, reference audio, and curriculum exploration remain usable, or launch Demo Mode to preview the pitch-tracking UI.
              </span>
              <button
                type="button"
                onClick={handleStartDemoMode}
                className="px-3 py-1.5 rounded border border-[#C8A253]/50 text-[#C8A253] font-semibold hover:bg-[#C8A253]/10 cursor-pointer shrink-0"
              >
                Demo Mode (UI Preview)
              </button>
            </div>
          ) : null}

          {/* 4-metric live vocal readout */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[#F4EFE6]/10">
            <div>
              <p className="text-xs text-[#A9A192] mb-1">
                {demoModeActive ? 'Simulated Swar' : 'Detected Swar'}
              </p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
                {activeSample?.swarInfo ? activeSample.swarInfo.displayNotation : '--'}
                <span className="text-xs font-normal text-[#A9A192] ml-1.5">
                  {activeSample?.swarInfo ? activeSample.swarInfo.westernNote : ''}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A9A192] mb-1">
                {demoModeActive ? 'Simulated Pitch' : 'Pitch / Stability'}
              </p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#C8A253]">
                {activeSample?.frequencyHz
                  ? `${activeSample.frequencyHz.toFixed(1)} Hz`
                  : '-- Hz'}
              </p>
              <p className="font-mono-tabular text-xs text-[#A9A192]">
                Stability: {activeIsListening ? `${activeStability}%` : '--'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A9A192] mb-1">Duration Timer</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
                {elapsedSeconds}s
                <span className="text-xs font-normal text-[#A9A192]">
                  {' '}/ {challenge.targetHoldSeconds}s
                </span>
              </p>
              {challenge.mode === 'sustain' && (
                <p className="font-mono-tabular text-xs text-emerald-400">
                  On target: {sustainedOnTargetSec.toFixed(1)}s
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-[#A9A192] mb-1">Intonation</p>
              <p
                className={`text-sm font-medium ${
                  tuningFeedback.tone === 'good'
                    ? 'text-emerald-400'
                    : tuningFeedback.tone === 'warn'
                    ? 'text-amber-400'
                    : 'text-[#A9A192]'
                }`}
              >
                {tuningFeedback.label}
              </p>
            </div>
          </div>

          {/* Sharp / Flat Cents Meter */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A9A192] mb-1.5">
              <span>-50¢ Flat</span>
              <span className="text-[#C8A253]">Center (0¢)</span>
              <span>+50¢ Sharp</span>
            </div>
            <div className="relative h-2.5 bg-[#111110] rounded-full border border-[#F4EFE6]/10 overflow-hidden">
              {/* In-tune target zone (±18 cents -> 32% to 68%) */}
              <div
                className="absolute top-0 bottom-0 bg-emerald-500/20"
                style={{ left: '32%', width: '36%' }}
              />
              {/* Center hairline */}
              <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[#C8A253]/70" />
              {/* Live needle */}
              {activeIsListening && liveCentsVsTarget !== null && (
                <div
                  className="absolute top-0 bottom-0 w-2 -ml-1 rounded-full bg-[#F4EFE6] transition-transform duration-75"
                  style={{ left: `${needlePercent}%` }}
                />
              )}
            </div>
          </div>

          {/* Real-Time Pitch Graph */}
          <PitchCanvasGraph
            history={activeHistory}
            saHz={saHz}
            targetSequence={challenge.targetSequence}
            activeTargetIndex={effectiveActiveTargetIdx}
            isListening={activeIsListening}
            signalQuality={activeSignalQuality}
            isDemoMode={demoModeActive}
            hasMicrophone={mic.hasMicrophone}
            height={280}
          />

          {/* Recording & Demo Preview Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              {!isRecordingSession ? (
                <button
                  type="button"
                  onClick={handleStartListeningSession}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  Start Listening & Practice
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishAndEvaluate}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-emerald-500 text-[#111110] text-sm font-semibold rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  Finish & Evaluate Riyaz
                </button>
              )}

              {!demoModeActive ? (
                <button
                  type="button"
                  onClick={handleStartDemoMode}
                  disabled={isRecordingSession}
                  className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5" />
                  Demo Mode (Simulated)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopDemoMode}
                  className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold rounded-lg bg-[#C8A253]/20 border border-[#C8A253] text-[#F4EFE6] hover:bg-[#C8A253]/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop Demo Preview
                </button>
              )}

              <button
                type="button"
                onClick={handleResetSession}
                className="inline-flex items-center gap-2 px-4 py-3 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {nextChallenge && (
              <button
                type="button"
                onClick={() => onSelectChallenge(nextChallenge.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Next Challenge: {nextChallenge.title}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Simulated Demo Mode Summary Card (explicitly non-persisted UI preview) */}
        {demoPreviewEvaluation && !demoModeActive && (
          <div className="bg-[#181715] border border-[#F4EFE6]/20 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-[#C8A253] mb-1">
                  Demo Mode Preview Only — Simulated Data (Not Saved)
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  Simulated UI Preview Complete
                </h3>
                <p className="text-xs text-[#A9A192] mt-1">
                  These simulated numbers demonstrate the studio feedback layout only. No real vocal accuracy was measured, no progress was saved, and no levels were unlocked.
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-xs text-[#A9A192]">Sim Accuracy</p>
                  <p className="font-mono-tabular text-2xl font-semibold text-[#A9A192]">
                    {demoPreviewEvaluation.accuracyScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A9A192]">Sim Stability</p>
                  <p className="font-mono-tabular text-2xl font-semibold text-[#A9A192]">
                    {demoPreviewEvaluation.stabilityScore}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Evaluated Result Card */}
        {evaluation && (
          <div className="bg-[#181715] border border-[#C8A253]/40 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-[#C8A253] mb-1">
                  {evaluation.passed ? 'Challenge Passed' : 'Needs Another Take'}
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {evaluation.feedbackSummary}
                </h3>
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-xs text-[#A9A192]">Accuracy</p>
                  <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
                    {evaluation.accuracyScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A9A192]">Stability</p>
                  <p className="font-mono-tabular text-2xl font-semibold text-[#C8A253]">
                    {evaluation.stabilityScore}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A9A192]">Avg Bias</p>
                  <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
                    {evaluation.centsBias > 0 ? `+${evaluation.centsBias}¢` : `${evaluation.centsBias}¢`}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F4EFE6]/10 text-xs text-[#A9A192]">
              <span>
                Requirement to pass: ≥{challenge.requiredAccuracy}% accuracy & ≥
                {challenge.requiredStability}% stability ({evaluation.voicedFrames} voiced frames analyzed)
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartListeningSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Try Again
                </button>
                {evaluation.passed && nextChallenge && (
                  <button
                    type="button"
                    onClick={() => onSelectChallenge(nextChallenge.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8A253] text-[#111110] font-semibold hover:bg-[#D8B467] cursor-pointer"
                  >
                    Continue to {nextChallenge.title}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
