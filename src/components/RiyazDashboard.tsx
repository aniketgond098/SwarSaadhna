import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Play, SlidersHorizontal } from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { RIYAZ_CHALLENGES, RIYAZ_LEVELS } from '../curriculum/riyazCurriculum';
import { RAGAS, SA_PRESETS, SWAR_MAP } from '../music/hindustaniTheory';
import { PractitionerStore } from '../services/progressService';

interface RiyazDashboardProps {
  store: PractitionerStore;
  onStartChallenge: (challengeId: string) => void;
  onRecalibrateVoice: () => void;
  onChangeSa: (saHz: number, saNote: string) => void;
  onSelectRaga: (ragaId: string) => void;
}

function formatPracticeTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  }
  return `${mins}m ${secs}s`;
}

export function RiyazDashboard({
  store,
  onStartChallenge,
  onRecalibrateVoice,
  onChangeSa,
  onSelectRaga,
}: RiyazDashboardProps) {
  const [showSaSelector, setShowSaSelector] = useState(false);

  const { profile, challengeProgress, swarMetrics, recentSessions } = store;
  const activeLevelInfo =
    RIYAZ_LEVELS.find((l) => l.level === profile.currentLevel) || RIYAZ_LEVELS[0];
  const activeRaga = RAGAS[profile.currentRagaId] || RAGAS.bilawal;

  // Next recommended daily challenge: first incomplete challenge in current unlocked level
  const dailyChallenge =
    RIYAZ_CHALLENGES.find(
      (c) => c.level === profile.currentLevel && !challengeProgress[c.id]?.completed
    ) ||
    RIYAZ_CHALLENGES.find((c) => !challengeProgress[c.id]?.completed) ||
    RIYAZ_CHALLENGES[0];

  const completedCount = RIYAZ_CHALLENGES.filter((c) => challengeProgress[c.id]?.completed).length;

  return (
    <div className="space-y-8">
      {/* Daily Riyaz Session Hero + Quick Sa Tuning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#A9A192] mb-2">
              <span className="text-[#C8A253]">Daily Riyaz Session</span>
              <span aria-hidden="true">·</span>
              <span>Level {activeLevelInfo.level}: {activeLevelInfo.name}</span>
              <span aria-hidden="true">·</span>
              <span>{activeRaga.name}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold mb-3 text-balance">
              {dailyChallenge.title}
            </h1>
            <p className="text-sm text-[#A9A192] max-w-2xl leading-relaxed mb-6">
              {dailyChallenge.guidance}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartChallenge(dailyChallenge.id)}
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Begin Daily Riyaz
            </button>
            <button
              type="button"
              onClick={() => audioSynth.playReferenceSwar('S', profile.recommendedSaHz, 1.5)}
              className="px-4 py-3 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
            >
              Hear Tonic Sa ({profile.recommendedSaNote})
            </button>
          </div>
        </div>

        {/* Vocal Center Card */}
        <div className="lg:col-span-4 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-[#C8A253]">Calibrated Tonic</p>
              <button
                type="button"
                onClick={() => setShowSaSelector((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {showSaSelector ? 'Done' : 'Adjust Sa'}
              </button>
            </div>
            <p className="font-mono-tabular text-3xl font-semibold text-[#F4EFE6] mb-1">
              {profile.recommendedSaNote}{' '}
              <span className="text-lg font-normal text-[#A9A192]">
                · {profile.recommendedSaHz.toFixed(1)} Hz
              </span>
            </p>
            <p className="text-xs text-[#A9A192] mb-4">
              Register: {profile.vocalRegister}
              {profile.singingRangeMaxHz > 0 && (
                <> · Range {Math.round(profile.singingRangeMinHz)}–{Math.round(profile.singingRangeMaxHz)} Hz</>
              )}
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
          </div>

          <button
            type="button"
            onClick={onRecalibrateVoice}
            className="w-full py-2.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
          >
            Re-run Microphone Calibration
          </button>
        </div>
      </div>

      {/* 4-Column Practice KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1.5">Current Level</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
            Level {profile.currentLevel} <span className="text-sm font-normal text-[#A9A192]">/ 7</span>
          </p>
          <p className="text-xs text-[#C8A253] mt-1">{activeLevelInfo.name}</p>
        </div>

        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1.5">Practice Streak</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
            {profile.practiceStreak} {profile.practiceStreak === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-[#A9A192] mt-1">
            {profile.lastPracticeDate ? `Last riyaz: ${profile.lastPracticeDate}` : 'Start your first session'}
          </p>
        </div>

        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1.5">Total Practice Time</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
            {formatPracticeTime(profile.totalPracticeSeconds)}
          </p>
          <p className="text-xs text-[#A9A192] mt-1">
            {completedCount} of {RIYAZ_CHALLENGES.length} challenges passed
          </p>
        </div>

        <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-5">
          <p className="text-xs text-[#A9A192] mb-1.5">Current Raga Focus</p>
          <p className="font-display text-2xl font-semibold text-[#F4EFE6]">
            {activeRaga.name}
          </p>
          <button
            type="button"
            onClick={() => onSelectRaga(activeRaga.id)}
            className="text-xs text-[#C8A253] hover:underline mt-1 cursor-pointer"
          >
            Open Raga Grammar →
          </button>
        </div>
      </div>

      {/* Swar Accuracy Progress + Completed/Upcoming Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Swar Accuracy Grid */}
        <div className="lg:col-span-5 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold">Swar Intonation Progress</h2>
              <p className="text-xs text-[#A9A192]">
                Measured accuracy across all 12 Hindustani swaras
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {SWAR_MAP.map((swar) => {
              const metric = swarMetrics[swar.id];
              const pct = metric ? metric.avgAccuracy : 0;
              return (
                <div key={swar.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F4EFE6] font-medium">
                      {swar.shortName}{' '}
                      <span className="text-[#A9A192] font-normal">
                        ({swar.devanagari} · {swar.fullName})
                      </span>
                    </span>
                    <span className="font-mono-tabular text-[#A9A192]">
                      {metric ? `${metric.avgAccuracy}% (${metric.attempts})` : 'No attempts'}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#111110] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C8A253] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Completed & Upcoming Challenges + Recent Sessions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold">Curriculum Roadmap</h2>
                <p className="text-xs text-[#A9A192]">
                  Progression unlocks through measured vocal accuracy & pitch stability
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#F4EFE6]/10">
              {RIYAZ_LEVELS.map((lvl) => {
                const lvlChallenges = RIYAZ_CHALLENGES.filter((c) => c.level === lvl.level);
                const passedInLvl = lvlChallenges.filter(
                  (c) => challengeProgress[c.id]?.completed
                ).length;
                const isUnlocked = lvl.level <= profile.currentLevel;
                const nextInLvl =
                  lvlChallenges.find((c) => !challengeProgress[c.id]?.completed) ||
                  lvlChallenges[0];

                return (
                  <div
                    key={lvl.level}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs text-[#C8A253]">
                          0{lvl.level}
                        </span>
                        <h3 className="text-sm font-semibold text-[#F4EFE6]">{lvl.name}</h3>
                        <span className="text-xs text-[#A9A192]">· {lvl.sanskritTitle}</span>
                      </div>
                      <p className="text-xs text-[#A9A192] mt-0.5">
                        {isUnlocked ? lvl.description : lvl.unlockRequirementText}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono-tabular text-xs text-[#A9A192]">
                        {passedInLvl}/{lvlChallenges.length} passed
                      </span>
                      {isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onStartChallenge(nextInLvl.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/70 cursor-pointer"
                        >
                          Practice
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-[#A9A192]/60">
                          <Lock className="w-3.5 h-3.5" />
                          Locked
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Evaluated Sessions */}
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6">
            <h2 className="font-display text-2xl font-semibold mb-4">Recent Riyaz Sessions</h2>
            {recentSessions.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[#F4EFE6]/10 rounded-lg">
                <p className="text-sm text-[#A9A192] mb-3">
                  No evaluated microphone sessions recorded yet.
                </p>
                <button
                  type="button"
                  onClick={() => onStartChallenge(dailyChallenge.id)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] cursor-pointer"
                >
                  Record Your First Challenge
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#F4EFE6]/10">
                {recentSessions.slice(0, 6).map((sess) => (
                  <div
                    key={sess.id}
                    className="py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {sess.passed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        <span className="text-sm font-medium text-[#F4EFE6] truncate">
                          {sess.challengeTitle}
                        </span>
                      </div>
                      <p className="text-[#A9A192] mt-0.5">
                        Level {sess.level} · {sess.durationSeconds}s · Bias{' '}
                        {sess.centsBias > 0 ? `+${sess.centsBias}¢` : `${sess.centsBias}¢`}
                      </p>
                    </div>
                    <div className="text-right font-mono-tabular shrink-0">
                      <p className="text-sm font-semibold text-[#C8A253]">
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
      </div>
    </div>
  );
}
