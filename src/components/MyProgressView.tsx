import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import { SONG_CATALOG } from '../curriculum/songCatalog';
import { RIYAZ_CHALLENGES } from '../curriculum/riyazCurriculum';
import { SWAR_MAP } from '../music/hindustaniTheory';
import {
  AcademyStore,
  DiaryEntryRecord,
  computeCurriculumStats,
  summarizeDiaryEntries,
} from '../services/academyService';
import { PractitionerStore } from '../services/progressService';
import { RagaExplorer } from './RagaExplorer';
import { RiyazDiaryView } from './RiyazDiaryView';

export type MyProgressSubTab = 'diary' | 'analytics' | 'ragas';

interface MyProgressViewProps {
  practitionerStore: PractitionerStore;
  academyStore: AcademyStore;
  activeSubTab: MyProgressSubTab;
  onChangeSubTab: (tab: MyProgressSubTab) => void;
  onSaveDiaryEntry: (
    input: Omit<DiaryEntryRecord, 'entryId' | 'createdAtIso' | 'updatedAtIso' | 'updatedAtMs'> & {
      entryId?: string;
    }
  ) => void;
  onDeleteDiaryEntry: (entryId: string) => void;
  onSetCurrentRaga: (ragaId: string) => void;
  onPracticeChallenge: (challengeId: string) => void;
  onOpenLearningWeek: (week: number) => void;
}

function formatSec(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}m ${s}s`;
}

export function MyProgressView({
  practitionerStore,
  academyStore,
  activeSubTab,
  onChangeSubTab,
  onSaveDiaryEntry,
  onDeleteDiaryEntry,
  onSetCurrentRaga,
  onPracticeChallenge,
  onOpenLearningWeek,
}: MyProgressViewProps) {
  const [filterRagaNote, setFilterRagaNote] = useState(false);
  void filterRagaNote;
  void setFilterRagaNote;

  const { profile, challengeProgress, swarMetrics, recentSessions } = practitionerStore;
  const { lessonProgress, songProgress, riyazPlans, diaryEntries, preferences } = academyStore;

  const curriculumStats = useMemo(
    () => computeCurriculumStats(lessonProgress),
    [lessonProgress]
  );
  const diarySummary = useMemo(() => summarizeDiaryEntries(diaryEntries), [diaryEntries]);

  const songStats = useMemo(() => {
    let completedSongs = 0;
    let inProgressSongs = 0;
    let totalBookmarks = 0;
    let totalDifficult = 0;
    for (const s of SONG_CATALOG) {
      const sp = songProgress[s.id];
      if (!sp) continue;
      if (sp.status === 'completed') completedSongs += 1;
      else if (sp.status === 'learning') inProgressSongs += 1;
      totalBookmarks += sp.bookmarkedPhrases.length;
      totalDifficult += sp.difficultPhrases.length;
    }
    return {
      completedSongs,
      inProgressSongs,
      totalBookmarks,
      totalDifficult,
      totalCatalog: SONG_CATALOG.length,
    };
  }, [songProgress]);

  const passedMicChallenges = RIYAZ_CHALLENGES.filter(
    (c) => challengeProgress[c.id]?.completed
  ).length;

  return (
    <div className="space-y-6">
      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">Progress, Journal & Classical Reference</p>
          <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            My Progress & Riyaz Diary
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#181715] border border-[#F4EFE6]/10 rounded-lg">
          <button
            type="button"
            onClick={() => onChangeSubTab('analytics')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'analytics'
                ? 'bg-[#C8A253] text-[#111110] font-semibold'
                : 'text-[#A9A192] hover:text-[#F4EFE6]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Learning & Pitch Metrics
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('diary')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'diary'
                ? 'bg-[#C8A253] text-[#111110] font-semibold'
                : 'text-[#A9A192] hover:text-[#F4EFE6]'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            Riyaz Diary ({diaryEntries.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('ragas')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'ragas'
                ? 'bg-[#C8A253] text-[#111110] font-semibold'
                : 'text-[#A9A192] hover:text-[#F4EFE6]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Raga Reference
          </button>
        </div>
      </div>

      {activeSubTab === 'diary' && (
        <RiyazDiaryView
          entries={diaryEntries}
          activeSongId={preferences.activeSongId}
          onSaveEntry={onSaveDiaryEntry}
          onDeleteEntry={onDeleteDiaryEntry}
        />
      )}

      {activeSubTab === 'ragas' && (
        <RagaExplorer
          saHz={profile.recommendedSaHz}
          saNote={profile.recommendedSaNote}
          currentRagaId={profile.currentRagaId}
          unlockedLevel={profile.currentLevel}
          onSetCurrentRaga={onSetCurrentRaga}
          onPracticeChallenge={onPracticeChallenge}
        />
      )}

      {activeSubTab === 'analytics' && (
        <div className="space-y-6">
          {/* Metric Separation Banner */}
          <div className="bg-[#181715] border border-[#C8A253]/35 rounded-xl p-5 flex flex-wrap items-start gap-3 text-xs">
            <ShieldCheck className="w-5 h-5 text-[#C8A253] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#F4EFE6]">
                Strict Separation of Measurement Sources
              </p>
              <p className="text-[#A9A192] leading-relaxed">
                1. <strong className="text-[#F4EFE6]">Lesson & Song Completion</strong> tracks curriculum checklists (no microphone required).
                {' '}2. <strong className="text-[#F4EFE6]">Self-Reported Practice & Confidence</strong> reflects your Riyaz Diary ratings and timed guided sessions.
                {' '}3. <strong className="text-[#F4EFE6]">Microphone Pitch Analysis</strong> records objective acoustic scores only from live microphone capture.
                {' '}4. <strong className="text-[#F4EFE6]">Demo Mode</strong> is simulated UI preview only and never affects any metric below.
              </p>
            </div>
          </div>

          {/* SECTION 1: LESSON & SONG COMPLETION (NO MIC NEEDED) */}
          <section className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-3">
              <div>
                <p className="text-xs text-[#C8A253] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Category 1 · Mic-Optional Educational Completion
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                  Curriculum, Semi-Classical, Taal & Song Progress
                </h2>
              </div>
              <span className="font-mono-tabular text-sm font-semibold text-[#C8A253]">
                {curriculumStats.curriculumPercent}% Curriculum Complete
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">12-Week Lessons</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {curriculumStats.completedCurriculumCount}/{curriculumStats.totalCurriculumCount}
                </p>
              </div>
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">Semi-Classical Skills</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {curriculumStats.completedSemiClassicalCount}/{curriculumStats.totalSemiClassicalCount}
                </p>
              </div>
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">Taal Cycles</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {curriculumStats.completedTaalCount}/{curriculumStats.totalTaalCount}
                </p>
              </div>
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">Song Academy</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {songStats.completedSongs} done · {songStats.inProgressSongs} active
                </p>
                <p className="text-[11px] text-[#A9A192]">
                  {songStats.totalDifficult} difficult flagged
                </p>
              </div>
            </div>

            {/* 12-Week Breakdown Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {curriculumStats.weeklyBreakdown.map((w) => (
                <button
                  key={w.week}
                  type="button"
                  onClick={() => onOpenLearningWeek(w.week)}
                  className="text-left p-3 rounded-lg bg-[#111110] border border-[#F4EFE6]/10 hover:border-[#C8A253]/50 transition-colors space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F4EFE6]">
                      Week {w.week}: {w.title}
                    </span>
                    <span className="font-mono-tabular text-[#C8A253]">
                      {w.completed}/{w.total}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#181715] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C8A253]"
                      style={{ width: `${w.percent}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* SECTION 2: SELF-REPORTED PRACTICE & CONFIDENCE */}
          <section className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-4">
            <div className="border-b border-[#F4EFE6]/10 pb-3">
              <p className="text-xs text-[#C8A253]">
                Category 2 · Self-Reported Confidence & Guided Plan Logs
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                Riyaz Habits & Subjective Confidence
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">Guided Plan Runs</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {riyazPlans.length}
                </p>
                <p className="text-[11px] text-[#A9A192]">Morning & Evening summaries</p>
              </div>
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">Guided Minutes Logged</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {riyazPlans.reduce((s, r) => s + r.actualMinutes, 0)}m
                </p>
              </div>
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">Weekly Diary Avg Confidence</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#C8A253]">
                  {diarySummary.weeklyAvgConfidence ? `${diarySummary.weeklyAvgConfidence} / 5` : '--'}
                </p>
              </div>
              <div className="bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4">
                <p className="text-xs text-[#A9A192]">30-Day Diary Minutes</p>
                <p className="font-mono-tabular text-xl font-semibold text-[#F4EFE6]">
                  {diarySummary.monthlyMinutes}m
                </p>
              </div>
            </div>
          </section>

          {/* SECTION 3: OBJECTIVE LIVE MICROPHONE PITCH TELEMETRY */}
          <section className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-3">
              <div>
                <p className="text-xs text-[#C8A253] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Category 3 · Objective Microphone Pitch Telemetry (Demo Mode Excluded)
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                  Vocal Intonation & Pitch Studio Mastery
                </h2>
              </div>
              <div className="font-mono-tabular text-xs text-[#A9A192]">
                Level {profile.currentLevel}/7 · {passedMicChallenges}/{RIYAZ_CHALLENGES.length} passed · {formatSec(profile.totalPracticeSeconds)} captured
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 12-Swar Intonation Accuracy */}
              <div className="lg:col-span-6 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#F4EFE6]">
                  12 Hindustani Swara Accuracy (Real Mic Attempts)
                </h3>
                {SWAR_MAP.map((swar) => {
                  const metric = swarMetrics[swar.id];
                  const pct = metric ? metric.avgAccuracy : 0;
                  return (
                    <div key={swar.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#F4EFE6]">
                          {swar.shortName}{' '}
                          <span className="text-[#A9A192]">({swar.devanagari})</span>
                        </span>
                        <span className="font-mono-tabular text-[#A9A192]">
                          {metric ? `${metric.avgAccuracy}% (${metric.attempts})` : 'No mic attempts'}
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#111110] rounded-full overflow-hidden">
                        <div className="h-full bg-[#C8A253]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recent Mic Sessions */}
              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-xs font-semibold text-[#F4EFE6]">
                  Recent Evaluated Microphone Sessions
                </h3>
                {recentSessions.length === 0 ? (
                  <div className="p-6 rounded-lg bg-[#111110] border border-dashed border-[#F4EFE6]/12 text-center space-y-3">
                    <p className="text-xs text-[#A9A192]">
                      No live microphone pitch evaluations recorded yet. You can still complete all 12 Curriculum Weeks, Song Drills, Taal cycles, and Diary entries without a mic.
                    </p>
                    <button
                      type="button"
                      onClick={() => onPracticeChallenge(RIYAZ_CHALLENGES[0].id)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#C8A253]/50 text-[#C8A253] hover:bg-[#C8A253]/10 cursor-pointer"
                    >
                      Open Live Pitch Studio
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4EFE6]/10 bg-[#111110] border border-[#F4EFE6]/10 rounded-lg px-4">
                    {recentSessions.slice(0, 6).map((sess) => (
                      <div
                        key={sess.id}
                        className="py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {sess.passed && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                            <span className="font-medium text-[#F4EFE6] truncate">
                              {sess.challengeTitle}
                            </span>
                          </div>
                          <p className="text-[#A9A192]">
                            Level {sess.level} · {sess.durationSeconds}s · Bias{' '}
                            {sess.centsBias > 0 ? `+${sess.centsBias}¢` : `${sess.centsBias}¢`}
                          </p>
                        </div>
                        <div className="font-mono-tabular text-right shrink-0">
                          <p className="text-[#C8A253] font-semibold">
                            {sess.accuracyScore}% acc
                          </p>
                          <p className="text-[#A9A192]">{sess.stabilityScore}% stab</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
