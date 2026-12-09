import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Compass,
  Mic,
  Music,
  Play,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { ACADEMY_MODULES, ALL_CURRICULUM_LESSONS } from '../curriculum/academyCurriculum';
import { SONG_CATALOG } from '../curriculum/songCatalog';
import { SA_PRESETS } from '../music/hindustaniTheory';
import {
  AcademyStore,
  computeCurriculumStats,
  summarizeDiaryEntries,
} from '../services/academyService';
import { PractitionerStore } from '../services/progressService';
import {
  RecommendationTarget,
  buildExplainableRecommendations,
} from '../services/recommendationEngine';

interface AcademyHomeProps {
  practitionerStore: PractitionerStore;
  academyStore: AcademyStore;
  onNavigateTarget: (target: RecommendationTarget) => void;
  onChangeSa: (saHz: number, saNote: string) => void;
  onRecalibrateVoice: () => void;
}

export function AcademyHome({
  practitionerStore,
  academyStore,
  onNavigateTarget,
  onChangeSa,
  onRecalibrateVoice,
}: AcademyHomeProps) {
  const [showSaSelector, setShowSaSelector] = useState(false);
  const [tanpuraOn, setTanpuraOn] = useState(() => audioSynth.isTanpuraPlaying());

  const { profile } = practitionerStore;
  const { preferences, lessonProgress, songProgress, riyazPlans, diaryEntries } = academyStore;

  const curriculumStats = useMemo(
    () => computeCurriculumStats(lessonProgress),
    [lessonProgress]
  );

  const diarySummary = useMemo(
    () => summarizeDiaryEntries(diaryEntries),
    [diaryEntries]
  );

  const recommendations = useMemo(
    () => buildExplainableRecommendations(practitionerStore, academyStore),
    [practitionerStore, academyStore]
  );

  const activeModule = useMemo(() => {
    const firstIncomplete = ACADEMY_MODULES.find((mod) =>
      mod.lessons.some((l) => !lessonProgress[l.id]?.completed)
    );
    return (
      ACADEMY_MODULES.find((m) => m.week === preferences.activeWeek) ||
      firstIncomplete ||
      ACADEMY_MODULES[0]
    );
  }, [lessonProgress, preferences.activeWeek]);

  const todaysObjectiveLesson = useMemo(() => {
    return (
      activeModule.lessons.find((l) => !lessonProgress[l.id]?.completed) ||
      ALL_CURRICULUM_LESSONS.find((l) => !lessonProgress[l.id]?.completed) ||
      activeModule.lessons[0]
    );
  }, [activeModule, lessonProgress]);

  const activeSong = useMemo(
    () => SONG_CATALOG.find((s) => s.id === preferences.activeSongId) || SONG_CATALOG[0],
    [preferences.activeSongId]
  );

  const activeSongProg = songProgress[activeSong.id];
  const activeSongDone = activeSongProg?.completedPhrases.length ?? 0;
  const activeSongTotal = activeSong.swaraDrills.length;

  // Compute weekly guided Riyaz + Diary + Pitch duration cleanly
  const weeklyGuidedMinutes = useMemo(() => {
    const cutoffMs = Date.now() - 7 * 86400000;
    const planMins = riyazPlans
      .filter((r) => new Date(r.createdAtIso).getTime() >= cutoffMs)
      .reduce((sum, r) => sum + r.actualMinutes, 0);
    return planMins + diarySummary.weeklyMinutes;
  }, [riyazPlans, diarySummary.weeklyMinutes]);

  const handleToggleTanpura = () => {
    const next = audioSynth.toggleTanpura(profile.recommendedSaHz);
    setTanpuraOn(next);
  };

  return (
    <div className="space-y-8">
      {/* Top Row: Academy Welcome & Today's Objective + Calibrated Tonic Quick Dock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-8 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-7 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9A192] mb-2">
              <span className="text-[#C8A253] font-medium">
                {preferences.learnerLevel} Academy
              </span>
              <span aria-hidden="true">·</span>
              <span>{preferences.primaryGoal}</span>
              <span aria-hidden="true">·</span>
              <span>{preferences.secondaryFocus}</span>
              <span aria-hidden="true">·</span>
              <span>Week {activeModule.week} of 12</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6] mb-2 text-balance">
              Today&apos;s Focus: {todaysObjectiveLesson.title}
            </h1>
            <p className="text-sm text-[#A9A192] leading-relaxed mb-4 max-w-2xl">
              {todaysObjectiveLesson.objective}
            </p>

            {/* Hindi Guided Teacher Note */}
            <div className="bg-[#111110] border border-[#C8A253]/25 rounded-lg p-4 mb-6">
              <p className="text-xs font-semibold text-[#C8A253] mb-1">
                Today&apos;s Lesson Guidance (Hindi)
              </p>
              <p className="text-sm text-[#F4EFE6]/90 leading-relaxed">
                {todaysObjectiveLesson.hindiGuidedTip}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateTarget({ view: 'daily_riyaz', subTab: 'planner' })}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Morning / Evening Riyaz
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigateTarget({
                  view: 'learning_path',
                  week: todaysObjectiveLesson.week,
                  lessonId: todaysObjectiveLesson.id,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#C8A253]" />
              Open Week {todaysObjectiveLesson.week} Lesson
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigateTarget({ view: 'learn_songs', songId: activeSong.id })
              }
              className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
            >
              <Music className="w-4 h-4 text-[#C8A253]" />
              Song Academy
            </button>
          </div>
        </section>

        {/* Right Card: Tonic Sa, Tanpura & Calibration */}
        <section className="lg:col-span-4 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-[#C8A253] font-medium">Your Vocal Tonic (Sa)</span>
              <button
                type="button"
                onClick={() => setShowSaSelector((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {showSaSelector ? 'Done' : 'Change Sa'}
              </button>
            </div>

            <p className="font-mono-tabular text-3xl font-semibold text-[#F4EFE6]">
              {profile.recommendedSaNote}{' '}
              <span className="text-base font-normal text-[#A9A192]">
                · {profile.recommendedSaHz.toFixed(1)} Hz
              </span>
            </p>
            <p className="text-xs text-[#A9A192] mt-1 mb-4">
              Register: {profile.vocalRegister}
              {profile.singingRangeMaxHz > 0
                ? ` · Range ${Math.round(profile.singingRangeMinHz)}–${Math.round(
                    profile.singingRangeMaxHz
                  )} Hz`
                : ' · Adjust manually anytime (no mic needed)'}
            </p>

            {showSaSelector && (
              <div className="grid grid-cols-4 gap-1.5 mb-4 max-h-36 overflow-y-auto pr-1">
                {SA_PRESETS.map((p) => {
                  const active = Math.abs(p.frequencyHz - profile.recommendedSaHz) < 0.8;
                  return (
                    <button
                      key={p.note}
                      type="button"
                      onClick={() => {
                        onChangeSa(p.frequencyHz, p.note);
                        audioSynth.playReferenceSwar('S', p.frequencyHz, 1.0);
                      }}
                      className={`py-1.5 px-2 text-xs font-mono-tabular rounded border cursor-pointer ${
                        active
                          ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                          : 'bg-[#111110] border-[#F4EFE6]/10 text-[#A9A192] hover:text-[#F4EFE6]'
                      }`}
                    >
                      {p.note}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => audioSynth.playReferenceSwar('S', profile.recommendedSaHz, 1.4)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#C8A253]" />
                Hear Sa
              </button>
              <button
                type="button"
                onClick={handleToggleTanpura}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  tanpuraOn
                    ? 'bg-[#C8A253] text-[#111110] border-[#C8A253]'
                    : 'bg-[#111110] text-[#F4EFE6] border-[#F4EFE6]/15 hover:border-[#C8A253]/60'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {tanpuraOn ? 'Tanpura On' : 'Tanpura Off'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onRecalibrateVoice}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            Calibrate Voice / Change Sa Range
          </button>
        </section>
      </div>

      {/* 4-Column Academy KPI Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1">12-Week Curriculum</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
            {curriculumStats.completedCurriculumCount}{' '}
            <span className="text-sm font-normal text-[#A9A192]">
              / {curriculumStats.totalCurriculumCount} lessons
            </span>
          </p>
          <p className="text-xs text-[#C8A253] mt-1">
            {curriculumStats.curriculumPercent}% completed (mic optional)
          </p>
        </div>

        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1">Active Song Study</p>
          <p className="font-display text-xl font-semibold text-[#F4EFE6] truncate">
            {activeSong.title}
          </p>
          <p className="text-xs text-[#A9A192] mt-1 font-mono-tabular">
            {activeSongDone}/{activeSongTotal} phrases · {activeSong.taalName}
          </p>
        </div>

        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1">7-Day Guided & Diary Log</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
            {weeklyGuidedMinutes} min
          </p>
          <p className="text-xs text-[#A9A192] mt-1">
            {diarySummary.weeklyCount} diary {diarySummary.weeklyCount === 1 ? 'entry' : 'entries'} this week
          </p>
        </div>

        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1">Pitch Studio Progress</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
            Level {profile.currentLevel}{' '}
            <span className="text-sm font-normal text-[#A9A192]">/ 7</span>
          </p>
          <p className="text-xs text-[#A9A192] mt-1">
            {profile.practiceStreak} day pitch streak
          </p>
        </div>
      </section>

      {/* Main Split: Explainable Recommendations + Active Shortcuts & Recent Diary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Explainable Recommendations */}
        <section className="lg:col-span-7 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-4">
            <div>
              <p className="text-xs text-[#C8A253] mb-0.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Personalized Coaching
              </p>
              <h2 className="font-display text-2xl font-semibold">
                Recommended Next Exercises
              </h2>
            </div>
            <span className="text-xs text-[#A9A192]">Rule-based & transparent</span>
          </div>

          <div className="space-y-4">
            {recommendations.slice(0, 4).map((rec) => (
              <div
                key={rec.id}
                className="bg-[#111110] border border-[#F4EFE6]/10 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#C8A253] mb-0.5">{rec.categoryLabel}</p>
                    <h3 className="text-base font-semibold text-[#F4EFE6]">{rec.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTarget(rec.target)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] transition-colors shrink-0 cursor-pointer"
                  >
                    {rec.actionLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#A9A192] leading-relaxed">
                  <span className="text-[#F4EFE6]/80 font-medium">Why: </span>
                  {rec.reasonEnglish}
                </p>
                <p className="text-xs text-[#F4EFE6]/85 bg-[#181715] border border-[#F4EFE6]/8 rounded-md px-3 py-2">
                  <span className="text-[#C8A253] font-medium">Hindi Note: </span>
                  {rec.hindiCoachTip}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Guided Routine Shortcuts + Recent Diary Notes */}
        <section className="lg:col-span-5 space-y-6">
          {/* Morning & Evening Quick Launch */}
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Daily Riyaz Routines</h2>
              <CalendarClock className="w-4 h-4 text-[#C8A253]" />
            </div>
            <p className="text-xs text-[#A9A192] leading-relaxed">
              Structured voice-warmth in the morning and rhythmic expression & songs in the evening.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigateTarget({ view: 'daily_riyaz', subTab: 'planner' })}
                className="text-left p-4 rounded-xl bg-[#111110] border border-[#F4EFE6]/10 hover:border-[#C8A253]/60 transition-colors cursor-pointer"
              >
                <p className="text-xs text-[#C8A253] mb-1">Morning Plan</p>
                <p className="font-mono-tabular text-lg font-semibold text-[#F4EFE6]">
                  {preferences.morningPlanMinutes} min
                </p>
                <p className="text-xs text-[#A9A192] mt-1">
                  Breathing · Humming · Sa · Alankars · Aakar
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTarget({ view: 'daily_riyaz', subTab: 'planner' })}
                className="text-left p-4 rounded-xl bg-[#111110] border border-[#F4EFE6]/10 hover:border-[#C8A253]/60 transition-colors cursor-pointer"
              >
                <p className="text-xs text-[#C8A253] mb-1">Evening Plan</p>
                <p className="font-mono-tabular text-lg font-semibold text-[#F4EFE6]">
                  {preferences.eveningPlanMinutes} min
                </p>
                <p className="text-xs text-[#A9A192] mt-1">
                  Alankars · Taal · Meend/Murki · Song
                </p>
              </button>
            </div>
          </div>

          {/* Recently Saved Diary Notes */}
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Recent Riyaz Diary</h2>
              <button
                type="button"
                onClick={() => onNavigateTarget({ view: 'my_progress', subTab: 'diary' })}
                className="text-xs text-[#C8A253] hover:underline cursor-pointer"
              >
                Open Full Diary →
              </button>
            </div>

            {diaryEntries.length === 0 ? (
              <div className="py-6 px-4 text-center border border-dashed border-[#F4EFE6]/12 rounded-lg">
                <p className="text-xs text-[#A9A192] mb-3">
                  No personal Riyaz journal notes saved yet. Record reflections, song phrases, and confidence ratings anytime.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTarget({ view: 'my_progress', subTab: 'diary' })}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#C8A253]/50 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                >
                  Write First Diary Entry
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {diaryEntries.slice(0, 3).map((entry) => (
                  <div
                    key={entry.entryId}
                    className="p-3.5 rounded-lg bg-[#111110] border border-[#F4EFE6]/10 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs text-[#A9A192]">
                      <span className="font-mono-tabular text-[#C8A253]">{entry.dateStr}</span>
                      <span>
                        {entry.durationMinutes}m · Confidence {entry.confidenceRating}/5
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#F4EFE6] truncate">
                      {entry.songTitle || entry.exercisesText || 'Daily Practice Note'}
                    </p>
                    {entry.personalNotes && (
                      <p className="text-xs text-[#A9A192] line-clamp-2">{entry.personalNotes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Clear Metric Separation Disclosure */}
      <section className="bg-[#181715]/60 border border-[#F4EFE6]/10 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A9A192]">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-[#C8A253] shrink-0" />
          <span>
            <strong className="text-[#F4EFE6]">Progress Integrity:</strong> Self-guided lesson completion, personal diary confidence ratings, live microphone pitch analysis, and simulated Demo Mode remain strictly separated.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTarget({ view: 'my_progress', subTab: 'analytics' })}
          className="text-[#C8A253] hover:underline shrink-0 cursor-pointer"
        >
          View Analytics Breakdown →
        </button>
      </section>
    </div>
  );
}
