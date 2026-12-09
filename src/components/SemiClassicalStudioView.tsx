import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  Volume2,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { SEMI_CLASSICAL_TECHNIQUES } from '../curriculum/semiClassicalStudioData';
import { SWAR_MAP, parseSwarToken } from '../music/hindustaniTheory';
import { LessonProgressRecord } from '../services/academyService';

interface SemiClassicalStudioViewProps {
  saHz: number;
  saNote: string;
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
  onOpenPitchChallenge: (challengeId: string) => void;
}

export function SemiClassicalStudioView({
  saHz,
  saNote,
  lessonProgress,
  onSaveLessonProgress,
  onOpenPitchChallenge,
}: SemiClassicalStudioViewProps) {
  const [selectedId, setSelectedId] = useState(SEMI_CLASSICAL_TECHNIQUES[0].id);
  const [tanpuraOn, setTanpuraOn] = useState(() => audioSynth.isTanpuraPlaying());
  const [timerSec, setTimerSec] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);

  const tech =
    SEMI_CLASSICAL_TECHNIQUES.find((t) => t.id === selectedId) ||
    SEMI_CLASSICAL_TECHNIQUES[0];
  const prog = lessonProgress[tech.lessonId];

  useEffect(() => {
    setNotesDraft(lessonProgress[tech.lessonId]?.practiceNotes || '');
    setTimerActive(false);
    setTimerSec(0);
    setSavedFlag(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tech.lessonId]);

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  const handlePlayExercise = () => {
    if (tech.glideMode) {
      audioSynth.playGlidePhrase(tech.audioTokens, saHz, 1.15);
    } else {
      audioSynth.playReferencePhrase(tech.audioTokens, saHz, tech.noteDurationMs);
    }
  };

  const handleToggleComplete = () => {
    const nextDone = !prog?.completed;
    onSaveLessonProgress({
      lessonId: tech.lessonId,
      moduleWeek: 10,
      category: 'semi_classical',
      completed: nextDone,
      completedWithoutMic: true,
      addedSeconds: timerSec > 0 ? timerSec : tech.recommendedMinutes * 60,
    });
  };

  const handleSaveNotes = () => {
    onSaveLessonProgress({
      lessonId: tech.lessonId,
      moduleWeek: 10,
      category: 'semi_classical',
      practiceNotes: notesDraft,
      addedSeconds: timerSec,
    });
    setTimerSec(0);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Rail: 6 Semi-Classical Pillars */}
      <aside className="lg:col-span-4 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">Semi-Classical Craft</p>
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
            Expressive Techniques
          </h2>
          <p className="text-xs text-[#A9A192] mt-1">
            Practice Meend, Murki, Aakar, Alap, Breath Control, and Hindi Diction at your own pace.
          </p>
        </div>

        <div className="space-y-2">
          {SEMI_CLASSICAL_TECHNIQUES.map((item) => {
            const done = Boolean(lessonProgress[item.lessonId]?.completed);
            const active = item.id === tech.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-[#211F1C] border-[#C8A253] text-[#F4EFE6]'
                    : 'bg-[#111110] border-[#F4EFE6]/10 text-[#A9A192] hover:text-[#F4EFE6]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-xs opacity-75 truncate">{item.sanskritLabel}</p>
                </div>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Studio Panel */}
      <section className="lg:col-span-8 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
          <div>
            <p className="text-xs text-[#C8A253] mb-1">
              {tech.sanskritLabel} · Recommended {tech.recommendedMinutes} min · Sa at {saNote}
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#F4EFE6]">
              {tech.title}
            </h2>
            <p className="text-sm text-[#A9A192] mt-1">{tech.englishSummary}</p>
          </div>

          <button
            type="button"
            onClick={handleToggleComplete}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors shrink-0 cursor-pointer ${
              prog?.completed
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-[#C8A253] border-[#C8A253] text-[#111110] hover:bg-[#D8B467]'
            }`}
          >
            {prog?.completed ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Completed
              </>
            ) : (
              <>
                <Circle className="w-4 h-4" />
                Mark Complete (No Mic Needed)
              </>
            )}
          </button>
        </div>

        {/* Hindi Explanation & Example */}
        <div className="bg-[#111110] border border-[#C8A253]/25 rounded-lg p-4 space-y-2.5">
          <p className="text-xs font-semibold text-[#C8A253]">
            Technique Explanation (Hindi)
          </p>
          <p className="text-sm text-[#F4EFE6]/95 leading-relaxed">{tech.hindiExplanation}</p>
          <p className="text-xs text-[#F4EFE6]/85 pt-2 border-t border-[#F4EFE6]/8">
            {tech.hindiExample}
          </p>
        </div>

        {/* Reference Audio Pattern */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#A9A192]">
              Demonstration Pattern ({tech.glideMode ? 'Continuous Meend Glide' : 'Swar Reference'})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePlayExercise}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {tech.glideMode ? 'Hear Smooth Meend Glide' : 'Play Reference Exercise'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = audioSynth.toggleTanpura(saHz);
                  setTanpuraOn(next);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  tanpuraOn
                    ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                    : 'bg-[#111110] border-[#F4EFE6]/15 text-[#F4EFE6]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {tanpuraOn ? 'Tanpura On' : 'Tanpura Off'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {tech.audioTokens.map((tok, idx) => {
              const parsed = parseSwarToken(tok);
              const def = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
              return (
                <button
                  key={`${tech.id}-tok-${idx}`}
                  type="button"
                  onClick={() => audioSynth.playReferenceSwar(tok, saHz, 1.1)}
                  className="px-3 py-2 rounded-lg bg-[#111110] border border-[#F4EFE6]/12 text-center hover:border-[#C8A253]/60 cursor-pointer"
                >
                  <div className="font-mono-tabular text-xs font-semibold text-[#F4EFE6]">
                    {parsed.label}
                  </div>
                  <div className="text-[10px] text-[#A9A192]">{def.devanagari}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Practice Checklist */}
        <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4 space-y-2">
          <p className="text-xs font-semibold text-[#F4EFE6]">Self-Practice Checklist</p>
          <ul className="space-y-1.5 text-xs text-[#A9A192]">
            {tech.practiceChecklist.map((c, idx) => (
              <li key={idx}>• {c}</li>
            ))}
          </ul>
        </div>

        {/* Guided Timer + Optional Mic Pitch Link + Notes */}
        <div className="pt-3 border-t border-[#F4EFE6]/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-xl font-semibold text-[#C8A253]">
                {String(Math.floor(timerSec / 60)).padStart(2, '0')}:
                {String(timerSec % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setTimerActive((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
              >
                {timerActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerActive ? 'Pause' : 'Start Practice Timer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerActive(false);
                  setTimerSec(0);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {tech.linkedChallengeId && (
              <button
                type="button"
                onClick={() => onOpenPitchChallenge(tech.linkedChallengeId!)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
              >
                Test in Live Pitch Studio
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Write technique practice notes (e.g. smooth Meend on Sa->Re->Ga felt relaxed)..."
              className="flex-1 bg-[#111110] border border-[#F4EFE6]/12 rounded-lg px-3.5 py-2 text-xs text-[#F4EFE6] placeholder:text-[#A9A192]/50 focus:outline-none focus:border-[#C8A253]"
            />
            <button
              type="button"
              onClick={handleSaveNotes}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-[#C8A253]/50 text-[#F4EFE6] hover:bg-[#C8A253] hover:text-[#111110] transition-colors cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              {savedFlag ? 'Saved' : 'Save Note'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
