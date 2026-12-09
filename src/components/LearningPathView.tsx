import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Music,
  Save,
  Square,
  Volume2,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { ACADEMY_MODULES, AcademyLesson } from '../curriculum/academyCurriculum';
import { LessonProgressRecord, computeCurriculumStats } from '../services/academyService';
import { RecommendationTarget } from '../services/recommendationEngine';

interface LearningPathViewProps {
  saHz: number;
  saNote: string;
  initialWeek?: number;
  lessonProgress: Record<string, LessonProgressRecord>;
  onUpdateLesson: (input: {
    lessonId: string;
    moduleWeek: number;
    category: 'curriculum' | 'semi_classical' | 'taal';
    completed?: boolean;
    completedWithoutMic?: boolean;
    practiceNotes?: string;
    addedSeconds?: number;
  }) => void;
  onActiveWeekChange: (week: number) => void;
  onNavigateTarget: (target: RecommendationTarget) => void;
}

export function LearningPathView({
  saHz,
  saNote,
  initialWeek,
  lessonProgress,
  onUpdateLesson,
  onActiveWeekChange,
  onNavigateTarget,
}: LearningPathViewProps) {
  const [selectedWeek, setSelectedWeek] = useState<number>(initialWeek || 1);
  const [playingLessonId, setPlayingLessonId] = useState<string | null>(null);
  const [playingNoteIdx, setPlayingNoteIdx] = useState<number | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savedToastId, setSavedToastId] = useState<string | null>(null);

  useEffect(() => {
    if (initialWeek && initialWeek >= 1 && initialWeek <= 12) {
      setSelectedWeek(initialWeek);
    }
  }, [initialWeek]);

  useEffect(() => {
    return () => {
      audioSynth.stopReferencePhrase();
    };
  }, []);

  const stats = useMemo(() => computeCurriculumStats(lessonProgress), [lessonProgress]);
  const activeModule =
    ACADEMY_MODULES.find((m) => m.week === selectedWeek) || ACADEMY_MODULES[0];

  const handleSelectWeek = (week: number) => {
    setSelectedWeek(week);
    onActiveWeekChange(week);
    audioSynth.stopReferencePhrase();
    setPlayingLessonId(null);
    setPlayingNoteIdx(null);
  };

  const handlePlayLessonAudio = (lesson: AcademyLesson) => {
    if (!lesson.audioTokens || lesson.audioTokens.length === 0) return;
    if (playingLessonId === lesson.id) {
      audioSynth.stopReferencePhrase();
      setPlayingLessonId(null);
      setPlayingNoteIdx(null);
      return;
    }
    setPlayingLessonId(lesson.id);
    audioSynth.playReferencePhrase(
      lesson.audioTokens,
      saHz,
      lesson.noteDurationMs || 850,
      (idx) => {
        setPlayingNoteIdx(idx);
        if (idx === null) setPlayingLessonId(null);
      }
    );
  };

  const handleToggleComplete = (lesson: AcademyLesson) => {
    const prev = lessonProgress[lesson.id];
    const nextCompleted = !prev?.completed;
    onUpdateLesson({
      lessonId: lesson.id,
      moduleWeek: lesson.week,
      category: 'curriculum',
      completed: nextCompleted,
      completedWithoutMic: true,
      addedSeconds: nextCompleted ? lesson.estimatedMinutes * 60 : 0,
    });
  };

  const handleSaveNotes = (lesson: AcademyLesson) => {
    const text =
      draftNotes[lesson.id] !== undefined
        ? draftNotes[lesson.id]
        : lessonProgress[lesson.id]?.practiceNotes ?? '';
    onUpdateLesson({
      lessonId: lesson.id,
      moduleWeek: lesson.week,
      category: 'curriculum',
      practiceNotes: text,
    });
    setSavedToastId(lesson.id);
    window.setTimeout(() => {
      setSavedToastId((cur) => (cur === lesson.id ? null : cur));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* Top Overview Header */}
      <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">
            Structured 12-Week Beginner Curriculum · Hindi Lesson Explanations
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            Bollywood & Semi-Classical Learning Path
          </h1>
          <p className="text-xs text-[#A9A192] mt-1">
            All 12 modules are freely browsable without calendar locks. Lessons can be studied and marked complete without a microphone.
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono-tabular text-2xl font-semibold text-[#C8A253]">
            {stats.completedCurriculumCount} / {stats.totalCurriculumCount}
          </p>
          <p className="text-xs text-[#A9A192]">
            {stats.curriculumPercent}% lessons completed
          </p>
        </div>
      </div>

      {/* 12-Week Interactive Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {ACADEMY_MODULES.map((mod) => {
          const wb = stats.weeklyBreakdown.find((w) => w.week === mod.week);
          const isSelected = mod.week === selectedWeek;
          const isAllDone = wb && wb.completed === wb.total && wb.total > 0;
          return (
            <button
              key={mod.week}
              type="button"
              onClick={() => handleSelectWeek(mod.week)}
              className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#211F1C] border-[#C8A253] text-[#F4EFE6]'
                  : 'bg-[#181715] border-[#F4EFE6]/10 text-[#A9A192] hover:border-[#C8A253]/40 hover:text-[#F4EFE6]'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-mono-tabular font-semibold text-[#C8A253]">
                  Week {mod.week}
                </span>
                <span className="font-mono-tabular text-[11px]">
                  {isAllDone ? 'Done' : `${wb?.completed ?? 0}/${wb?.total ?? mod.lessons.length}`}
                </span>
              </div>
              <p className="text-xs font-medium leading-snug line-clamp-2">{mod.title}</p>
            </button>
          );
        })}
      </div>

      {/* Selected Module Header + Hindi Overview */}
      <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
          <div>
            <p className="text-xs text-[#C8A253] mb-1">
              Week {activeModule.week} · {activeModule.phaseLabel}
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#F4EFE6]">
              {activeModule.title}
            </h2>
            <p className="text-sm text-[#A9A192] mt-1">{activeModule.englishSummary}</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs text-[#A9A192]">Reference Tonic</span>
            <p className="font-mono-tabular text-sm font-semibold text-[#F4EFE6]">
              Sa = {saNote} ({saHz.toFixed(1)} Hz)
            </p>
          </div>
        </div>

        <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
          <p className="text-xs font-semibold text-[#C8A253] mb-1">Module Overview (Hindi)</p>
          <p className="text-sm text-[#F4EFE6]/90 leading-relaxed">
            {activeModule.hindiOverview}
          </p>
        </div>

        {/* Lesson Cards */}
        <div className="space-y-4 pt-2">
          {activeModule.lessons.map((lesson, idx) => {
            const prog = lessonProgress[lesson.id];
            const isCompleted = Boolean(prog?.completed);
            const noteVal =
              draftNotes[lesson.id] !== undefined
                ? draftNotes[lesson.id]
                : prog?.practiceNotes ?? '';
            const isPlayingThis = playingLessonId === lesson.id;

            return (
              <article
                key={lesson.id}
                className={`rounded-xl border p-5 space-y-4 transition-colors ${
                  isCompleted
                    ? 'bg-[#111110]/80 border-emerald-500/30'
                    : 'bg-[#111110] border-[#F4EFE6]/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#A9A192] mb-1">
                      <span className="font-mono-tabular text-[#C8A253]">
                        Lesson {activeModule.week}.{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {lesson.estimatedMinutes} min
                      </span>
                      {isCompleted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400 font-medium">Completed</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                      {lesson.title}
                    </h3>
                    <p className="text-xs text-[#A9A192] mt-1">{lesson.objective}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleComplete(lesson)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors shrink-0 cursor-pointer ${
                      isCompleted
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-[#C8A253] border-[#C8A253] text-[#111110] hover:bg-[#D8B467]'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Completed (Click to Undo)
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4" />
                        Mark Complete (No Mic Needed)
                      </>
                    )}
                  </button>
                </div>

                {/* Hindi Teaching Explanation */}
                <div className="bg-[#181715] border border-[#C8A253]/25 rounded-lg p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#C8A253]">
                    Lesson Explanation (Hindi)
                  </p>
                  <p className="text-sm text-[#F4EFE6]/95 leading-relaxed">
                    {lesson.hindiExplanation}
                  </p>
                  <p className="text-xs text-[#A9A192] pt-1 border-t border-[#F4EFE6]/8">
                    <span className="text-[#C8A253] font-medium">Guided Tip (Hindi): </span>
                    {lesson.hindiGuidedTip}
                  </p>
                </div>

                {/* Revision Task + Action Links */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <p className="text-[#A9A192]">
                    <span className="text-[#F4EFE6] font-medium">Revision Task: </span>
                    {lesson.revisionTask}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {lesson.audioTokens && lesson.audioTokens.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handlePlayLessonAudio(lesson)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
                      >
                        {isPlayingThis ? (
                          <>
                            <Square className="w-3.5 h-3.5 text-[#C8A253]" />
                            Stop Audio
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-[#C8A253]" />
                            Hear Reference ({lesson.audioTokens.join(' ')})
                          </>
                        )}
                      </button>
                    )}

                    {lesson.linkedChallengeId && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateTarget({
                            view: 'daily_riyaz',
                            subTab: 'pitch',
                            challengeId: lesson.linkedChallengeId,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                      >
                        Practice in Pitch Studio
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {lesson.linkedTaalId && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateTarget({
                            view: 'daily_riyaz',
                            subTab: 'taal',
                            taalId: lesson.linkedTaalId,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                      >
                        Open Taal Trainer
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {lesson.linkedSemiClassicalId && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateTarget({
                            view: 'daily_riyaz',
                            subTab: 'semi_classical',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                      >
                        Open Semi-Classical Studio
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {lesson.linkedSongId && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateTarget({
                            view: 'learn_songs',
                            songId: lesson.linkedSongId!,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A253]/40 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                      >
                        <Music className="w-3.5 h-3.5" />
                        Open Song Lesson
                      </button>
                    )}
                  </div>
                </div>

                {isPlayingThis && lesson.audioTokens && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {lesson.audioTokens.map((tok, nIdx) => (
                      <span
                        key={`${lesson.id}-tok-${nIdx}`}
                        className={`px-2.5 py-1 rounded text-xs font-mono-tabular border ${
                          playingNoteIdx === nIdx
                            ? 'bg-[#C8A253] text-[#111110] border-[#C8A253] font-semibold'
                            : 'bg-[#181715] text-[#A9A192] border-[#F4EFE6]/10'
                        }`}
                      >
                        {tok}
                      </span>
                    ))}
                  </div>
                )}

                {/* Lesson Personal Practice Notes */}
                <div className="pt-2 border-t border-[#F4EFE6]/8 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({ ...prev, [lesson.id]: e.target.value }))
                    }
                    placeholder="Personal practice note (e.g. felt comfortable at slow tempo)..."
                    className="flex-1 bg-[#181715] border border-[#F4EFE6]/12 rounded-lg px-3 py-2 text-xs text-[#F4EFE6] placeholder:text-[#A9A192]/50 focus:outline-none focus:border-[#C8A253]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveNotes(lesson)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5 text-[#C8A253]" />
                    {savedToastId === lesson.id ? 'Saved' : 'Save Note'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
