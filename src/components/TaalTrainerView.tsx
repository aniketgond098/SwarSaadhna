import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Hand,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { TAAL_CATALOG, TaalDefinition } from '../curriculum/taalData';
import { LessonProgressRecord } from '../services/academyService';

interface TaalTrainerViewProps {
  initialTaalId?: 'dadra' | 'keharwa' | 'teentaal';
  lessonProgress: Record<string, LessonProgressRecord>;
  onSaveLessonProgress: (input: {
    lessonId: string;
    moduleWeek: number;
    category: 'curriculum' | 'semi_classical' | 'taal';
    completed?: boolean;
    completedWithoutMic?: boolean;
    practiceNotes?: string;
    addedSeconds?: number;
  }) => void;
}

export function TaalTrainerView({
  initialTaalId,
  lessonProgress,
  onSaveLessonProgress,
}: TaalTrainerViewProps) {
  const [selectedId, setSelectedId] = useState<'dadra' | 'keharwa' | 'teentaal'>(
    initialTaalId || 'keharwa'
  );
  const taal: TaalDefinition =
    TAAL_CATALOG.find((t) => t.id === selectedId) || TAAL_CATALOG[1];

  const [bpm, setBpm] = useState(taal.defaultBpm);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeatIndex, setCurrentBeatIndex] = useState<number>(-1);
  const [cycleCount, setCycleCount] = useState(0);
  const [clapAlongMode, setClapAlongMode] = useState(true);

  const timerRef = useRef<number | null>(null);
  const expectedNextBeatTimeRef = useRef<number>(0);
  const beatIndexRef = useRef<number>(-1);
  const bpmRef = useRef<number>(bpm);
  bpmRef.current = bpm;

  useEffect(() => {
    if (initialTaalId) setSelectedId(initialTaalId);
  }, [initialTaalId]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentBeatIndex(-1);
    beatIndexRef.current = -1;
    setCycleCount(0);
    setBpm(taal.defaultBpm);
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [taal.id, taal.defaultBpm]);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const nextIdx = (beatIndexRef.current + 1) % taal.beatsCount;
      beatIndexRef.current = nextIdx;
      setCurrentBeatIndex(nextIdx);
      if (nextIdx === 0) {
        setCycleCount((c) => c + 1);
      }

      const beatDef = taal.beats[nextIdx];
      if (beatDef) {
        audioSynth.playTaalBeat(beatDef.role);
      }

      const intervalMs = (60 / bpmRef.current) * 1000;
      const now = performance.now();
      if (expectedNextBeatTimeRef.current === 0) {
        expectedNextBeatTimeRef.current = now + intervalMs;
      } else {
        expectedNextBeatTimeRef.current += intervalMs;
      }
      const driftDelay = Math.max(20, expectedNextBeatTimeRef.current - now);
      timerRef.current = window.setTimeout(tick, driftDelay);
    };

    expectedNextBeatTimeRef.current = 0;
    tick();

    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, taal]);

  const prog = lessonProgress[taal.lessonId];
  const activeBeat = currentBeatIndex >= 0 ? taal.beats[currentBeatIndex] : null;

  return (
    <div className="space-y-6">
      {/* Top Selector Bar */}
      <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">
            Web Audio Rhythm Metronome & Bol Visualizer
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            {taal.name} ({taal.beatsCount} Beats)
          </h2>
          <p className="text-xs text-[#A9A192] mt-1">{taal.usageSummary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#111110] border border-[#F4EFE6]/10 rounded-lg">
          {TAAL_CATALOG.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                item.id === taal.id
                  ? 'bg-[#C8A253] text-[#111110] font-semibold'
                  : 'text-[#A9A192] hover:text-[#F4EFE6]'
              }`}
            >
              {item.name} ({item.beatsCount})
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Beat Grid + Controls */}
      <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Pause Taal' : `Start ${taal.name}`}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentBeatIndex(-1);
                beatIndexRef.current = -1;
                setCycleCount(0);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setClapAlongMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                clapAlongMode
                  ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                  : 'bg-[#111110] border-[#F4EFE6]/15 text-[#A9A192]'
              }`}
            >
              <Hand className="w-3.5 h-3.5 text-[#C8A253]" />
              Clap-Along Mode {clapAlongMode ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#A9A192]">Tempo (Laya)</span>
              <input
                type="range"
                min={taal.minBpm}
                max={taal.maxBpm}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                aria-label="Tempo BPM"
                className="riyaz-slider w-28"
              />
              <span className="font-mono-tabular text-sm font-semibold text-[#C8A253] w-16">
                {bpm} BPM
              </span>
            </div>
            <span className="font-mono-tabular text-xs text-[#A9A192]">
              Cycle: {cycleCount}
            </span>
          </div>
        </div>

        {/* Clap-Along Visual Banner */}
        {clapAlongMode && (
          <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#A9A192]">
              <span className="text-[#C8A253] font-semibold">Clap Cue: </span>
              {taal.clapInstructionsEnglish}
            </div>
            <div className="font-mono-tabular text-sm font-semibold">
              {!activeBeat ? (
                <span className="text-[#A9A192]">Press Start to begin cycle</span>
              ) : activeBeat.role === 'sam' ? (
                <span className="text-[#C8A253]">SAM (Beat 1) — CLAP NOW</span>
              ) : activeBeat.role === 'tali' ? (
                <span className="text-[#F4EFE6]">TALI (Beat {activeBeat.beatNumber}) — CLAP</span>
              ) : activeBeat.role === 'khali' ? (
                <span className="text-sky-300">KHALI (Beat {activeBeat.beatNumber}) — WAVE OPEN HAND</span>
              ) : (
                <span className="text-[#A9A192]">
                  Beat {activeBeat.beatNumber} · {activeBeat.bol}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Beat Cells Grid */}
        <div
          className={`grid gap-2.5 ${
            taal.beatsCount === 6
              ? 'grid-cols-3 sm:grid-cols-6'
              : taal.beatsCount === 8
              ? 'grid-cols-4 sm:grid-cols-8'
              : 'grid-cols-4 sm:grid-cols-8'
          }`}
        >
          {taal.beats.map((b, idx) => {
            const isActive = idx === currentBeatIndex;
            const roleTag =
              b.role === 'sam' ? '× Sam' : b.role === 'tali' ? 'Tali' : b.role === 'khali' ? '0 Khali' : 'Beat';
            return (
              <div
                key={b.beatNumber}
                className={`p-3 rounded-xl border text-center transition-all ${
                  isActive
                    ? b.role === 'sam'
                      ? 'bg-[#C8A253] text-[#111110] border-[#C8A253] scale-[1.03]'
                      : b.role === 'khali'
                      ? 'bg-sky-500/20 text-[#F4EFE6] border-sky-400'
                      : 'bg-[#211F1C] text-[#F4EFE6] border-[#C8A253]'
                    : b.role === 'sam'
                    ? 'bg-[#111110] border-[#C8A253]/40 text-[#F4EFE6]'
                    : b.role === 'khali'
                    ? 'bg-[#111110] border-sky-400/25 text-[#A9A192]'
                    : 'bg-[#111110] border-[#F4EFE6]/10 text-[#A9A192]'
                }`}
              >
                <div className="font-mono-tabular text-lg font-semibold">{b.beatNumber}</div>
                <div className="text-sm font-medium">{b.bol}</div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    isActive && b.role === 'sam' ? 'text-[#111110]/80 font-semibold' : 'opacity-75'
                  }`}
                >
                  {roleTag}
                </div>
              </div>
            );
          })}
        </div>

        {/* Hindi Explanation & Traditional vs Simplified Note */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
          <div className="lg:col-span-8 bg-[#111110] border border-[#C8A253]/25 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-[#C8A253]">
              Taal Guide (Hindi) · {taal.vibhagLabel}
            </p>
            <p className="text-sm text-[#F4EFE6]/95 leading-relaxed">{taal.hindiExplanation}</p>
            <p className="text-xs text-[#A9A192] pt-2 border-t border-[#F4EFE6]/8">
              <span className="text-[#C8A253] font-medium">Traditional Theka vs Beginner Counting: </span>
              {taal.thekaDistinctionHindi}
            </p>
          </div>

          <div className="lg:col-span-4 bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4 flex flex-col justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-[#F4EFE6] mb-1">Bol Pattern Summary</p>
              <p className="font-mono-tabular text-[#C8A253] leading-relaxed">
                {taal.bolSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onSaveLessonProgress({
                  lessonId: taal.lessonId,
                  moduleWeek: 4,
                  category: 'taal',
                  completed: !prog?.completed,
                  completedWithoutMic: true,
                  addedSeconds: 180,
                })
              }
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                prog?.completed
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#C8A253] border-[#C8A253] text-[#111110] hover:bg-[#D8B467]'
              }`}
            >
              {prog?.completed ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {taal.name} Completed
                </>
              ) : (
                <>
                  <Circle className="w-4 h-4" />
                  Mark {taal.name} Complete
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
