import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SONG_CATALOG } from '../curriculum/songCatalog';
import {
  DiaryDifficulty,
  DiaryEntryRecord,
  getLocalDateStr,
  summarizeDiaryEntries,
} from '../services/academyService';

interface RiyazDiaryViewProps {
  entries: DiaryEntryRecord[];
  activeSongId: string;
  onSaveEntry: (
    input: Omit<DiaryEntryRecord, 'entryId' | 'createdAtIso' | 'updatedAtIso' | 'updatedAtMs'> & {
      entryId?: string;
    }
  ) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function RiyazDiaryView({
  entries,
  activeSongId,
  onSaveEntry,
  onDeleteEntry,
}: RiyazDiaryViewProps) {
  const defaultSong = SONG_CATALOG.find((s) => s.id === activeSongId);

  const [showForm, setShowForm] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | undefined>(undefined);
  const [dateStr, setDateStr] = useState(getLocalDateStr());
  const [slot, setSlot] = useState<DiaryEntryRecord['slot']>('morning');
  const [exercisesText, setExercisesText] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [songId, setSongId] = useState(defaultSong?.id || '');
  const [songTitle, setSongTitle] = useState(defaultSong?.title || '');
  const [songPhrase, setSongPhrase] = useState('');
  const [difficulty, setDifficulty] = useState<DiaryDifficulty>('moderate');
  const [confidenceRating, setConfidenceRating] = useState(3);
  const [personalNotes, setPersonalNotes] = useState('');
  const [nextTarget, setNextTarget] = useState('');
  const [revisionNeeded, setRevisionNeeded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [slotFilter, setSlotFilter] = useState<'all' | DiaryEntryRecord['slot']>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DiaryDifficulty>('all');
  const [revisionOnly, setRevisionOnly] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const summary = useMemo(() => summarizeDiaryEntries(entries), [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (slotFilter !== 'all' && e.slot !== slotFilter) return false;
      if (difficultyFilter !== 'all' && e.difficulty !== difficultyFilter) return false;
      if (revisionOnly && !e.revisionNeeded) return false;
      if (q) {
        const hay = `${e.exercisesText} ${e.songTitle} ${e.songPhrase} ${e.personalNotes} ${e.nextTarget} ${e.dateStr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, slotFilter, difficultyFilter, revisionOnly, searchQuery]);

  const openNewForm = () => {
    setEditingEntryId(undefined);
    setDateStr(getLocalDateStr());
    setSlot('morning');
    setExercisesText('Steady Sa, Alankars 1-3, Aakar');
    setDurationMinutes(20);
    setSongId(defaultSong?.id || '');
    setSongTitle(defaultSong?.title || '');
    setSongPhrase('');
    setDifficulty('moderate');
    setConfidenceRating(3);
    setPersonalNotes('');
    setNextTarget('');
    setRevisionNeeded(false);
    setShowForm(true);
  };

  const openEditForm = (entry: DiaryEntryRecord) => {
    setEditingEntryId(entry.entryId);
    setDateStr(entry.dateStr);
    setSlot(entry.slot);
    setExercisesText(entry.exercisesText);
    setDurationMinutes(entry.durationMinutes);
    setSongId(entry.songId);
    setSongTitle(entry.songTitle);
    setSongPhrase(entry.songPhrase);
    setDifficulty(entry.difficulty);
    setConfidenceRating(entry.confidenceRating);
    setPersonalNotes(entry.personalNotes);
    setNextTarget(entry.nextTarget);
    setRevisionNeeded(entry.revisionNeeded);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveEntry({
      entryId: editingEntryId,
      dateStr,
      slot,
      exercisesText: exercisesText.trim() || 'Vocal Riyaz',
      durationMinutes: Math.max(0, Math.min(360, Math.round(Number(durationMinutes) || 0))),
      songId,
      songTitle: songTitle.trim(),
      songPhrase: songPhrase.trim(),
      difficulty,
      confidenceRating: Math.max(1, Math.min(5, Math.round(confidenceRating))),
      personalNotes: personalNotes.trim(),
      nextTarget: nextTarget.trim(),
      revisionNeeded,
    });
    setShowForm(false);
    setEditingEntryId(undefined);
  };

  const maxBarMinutes = Math.max(20, ...summary.dailyBars7d.map((b) => b.minutes));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">
            Personal Practice Journal · Self-Reported Confidence & Notes
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            Riyaz Diary
          </h2>
          <p className="text-xs text-[#A9A192] mt-1">
            Log daily exercises, song phrases practised, confidence (1–5), and revision reminders. Tracked separately from live microphone pitch measurements.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A253] text-[#111110] text-xs font-semibold rounded-lg hover:bg-[#D8B467] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Diary Entry
        </button>
      </div>

      {/* Daily / Weekly / Monthly Summary KPIs + 7-Day Consistency Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-4">
            <p className="text-xs text-[#A9A192] mb-1">Today</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
              {summary.todayMinutes}m
            </p>
            <p className="text-xs text-[#A9A192] mt-0.5">{summary.todayCount} logged</p>
          </div>
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-4">
            <p className="text-xs text-[#A9A192] mb-1">Last 7 Days</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#C8A253]">
              {summary.weeklyMinutes}m
            </p>
            <p className="text-xs text-[#A9A192] mt-0.5">
              {summary.weeklyCount} logs · Conf {summary.weeklyAvgConfidence || '--'}/5
            </p>
          </div>
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-4">
            <p className="text-xs text-[#A9A192] mb-1">Last 30 Days</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#F4EFE6]">
              {summary.monthlyMinutes}m
            </p>
            <p className="text-xs text-[#A9A192] mt-0.5">
              {summary.monthlyCount} logs · Conf {summary.monthlyAvgConfidence || '--'}/5
            </p>
          </div>
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-4">
            <p className="text-xs text-[#A9A192] mb-1">Revision Reminders</p>
            <p className="font-mono-tabular text-2xl font-semibold text-amber-300">
              {summary.revisionNeededCount}
            </p>
            <p className="text-xs text-[#A9A192] mt-0.5">Items flagged</p>
          </div>
        </div>

        {/* 7-Day Consistency Chart */}
        <div className="lg:col-span-5 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-[#F4EFE6]">7-Day Diary Practice Consistency</span>
            <span className="text-[#A9A192]">Minutes / day</span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2">
            {summary.dailyBars7d.map((bar) => {
              const heightPct = bar.minutes > 0 ? Math.max(14, Math.round((bar.minutes / maxBarMinutes) * 100)) : 4;
              return (
                <div key={bar.dateStr} className="flex flex-col items-center gap-1 h-full justify-end">
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[26px] rounded-t transition-all ${
                        bar.minutes > 0 ? 'bg-[#C8A253]' : 'bg-[#F4EFE6]/10'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${bar.dateStr}: ${bar.minutes} min`}
                    />
                  </div>
                  <span className="font-mono-tabular text-[10px] text-[#A9A192]">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create / Edit Entry Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#181715] border border-[#C8A253]/50 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-3">
            <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">
              {editingEntryId ? 'Edit Diary Entry' : 'Add Riyaz Diary Entry'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-[#A9A192]">Date</span>
              <input
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#A9A192]">Time Slot</span>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as DiaryEntryRecord['slot'])}
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              >
                <option value="morning">Morning Riyaz</option>
                <option value="evening">Evening Riyaz</option>
                <option value="flexible">Flexible</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#A9A192]">Duration (minutes)</span>
              <input
                type="number"
                min={0}
                max={360}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 font-mono-tabular text-[#F4EFE6]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#A9A192]">Self-Reported Difficulty</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DiaryDifficulty)}
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              >
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                <option value="challenging">Challenging</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-[#A9A192]">Exercises Practiced</span>
              <input
                type="text"
                required
                value={exercisesText}
                onChange={(e) => setExercisesText(e.target.value)}
                placeholder="e.g. Belly breathing, Sa hold, Alankars 1-3, Dadra clap"
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#A9A192]">Song Practised (Optional)</span>
              <select
                value={songId}
                onChange={(e) => {
                  const sid = e.target.value;
                  setSongId(sid);
                  const found = SONG_CATALOG.find((s) => s.id === sid);
                  setSongTitle(found?.title || '');
                }}
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              >
                <option value="">None / Pure Vocal Riyaz</option>
                {SONG_CATALOG.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.filmOrAlbum})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-[#A9A192]">Song Phrase / Section Worked On</span>
              <input
                type="text"
                value={songPhrase}
                onChange={(e) => setSongPhrase(e.target.value)}
                placeholder="e.g. Phrase 2 Slow Drill (70% tempo)"
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              />
            </label>

            <div className="space-y-1">
              <span className="text-[#A9A192] block">
                Self-Reported Confidence Rating (1 = Struggled · 5 = Steady)
              </span>
              <div className="flex items-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setConfidenceRating(rating)}
                    className={`px-3 py-1.5 rounded-lg font-mono-tabular border cursor-pointer ${
                      confidenceRating === rating
                        ? 'bg-[#C8A253] text-[#111110] border-[#C8A253] font-semibold'
                        : 'bg-[#111110] border-[#F4EFE6]/15 text-[#A9A192]'
                    }`}
                  >
                    {rating}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-[#A9A192]">Personal Notes & Mistakes Spotted</span>
              <textarea
                rows={3}
                value={personalNotes}
                onChange={(e) => setPersonalNotes(e.target.value)}
                placeholder="Write honest reflections about tone, breath breaks, tension, or breakthroughs..."
                className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
              />
            </label>
            <div className="space-y-3">
              <label className="space-y-1 block">
                <span className="text-[#A9A192]">Next Practice Target</span>
                <input
                  type="text"
                  value={nextTarget}
                  onChange={(e) => setNextTarget(e.target.value)}
                  placeholder="e.g. Keep Ga steady during descent at 75 BPM"
                  className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
                />
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={revisionNeeded}
                  onChange={(e) => setRevisionNeeded(e.target.checked)}
                  className="accent-[#C8A253]"
                />
                <span className="text-[#F4EFE6]">
                  Flag as Revision Needed (surfaces reminder on Home)
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] cursor-pointer"
            >
              {editingEntryId ? 'Update Entry' : 'Save Diary Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#A9A192] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, songs, targets, dates..."
            className="w-full bg-[#181715] border border-[#F4EFE6]/15 rounded-lg pl-8 pr-3 py-2 text-[#F4EFE6] placeholder:text-[#A9A192]/60"
          />
        </div>

        <select
          value={slotFilter}
          onChange={(e) => setSlotFilter(e.target.value as 'all' | DiaryEntryRecord['slot'])}
          aria-label="Filter by slot"
          className="bg-[#181715] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
        >
          <option value="all">Slot: All</option>
          <option value="morning">Morning</option>
          <option value="evening">Evening</option>
          <option value="flexible">Flexible</option>
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as 'all' | DiaryDifficulty)}
          aria-label="Filter by difficulty"
          className="bg-[#181715] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
        >
          <option value="all">Difficulty: All</option>
          <option value="easy">Easy</option>
          <option value="moderate">Moderate</option>
          <option value="challenging">Challenging</option>
        </select>

        <button
          type="button"
          onClick={() => setRevisionOnly((v) => !v)}
          className={`px-3 py-2 rounded-lg border cursor-pointer ${
            revisionOnly
              ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
              : 'bg-[#181715] border-[#F4EFE6]/15 text-[#A9A192]'
          }`}
        >
          Revision Needed Only
        </button>
      </div>

      {/* Diary Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="bg-[#181715] border border-dashed border-[#F4EFE6]/15 rounded-xl p-10 text-center space-y-3">
          <Calendar className="w-7 h-7 text-[#C8A253] mx-auto" />
          <p className="text-sm text-[#F4EFE6]">
            {entries.length === 0
              ? 'Your Riyaz Diary is empty.'
              : 'No diary entries match your current search or filter.'}
          </p>
          <p className="text-xs text-[#A9A192] max-w-md mx-auto">
            Record what exercises you practised, how confident your voice felt, and any tricky song line to revisit next time.
          </p>
          {entries.length === 0 && (
            <button
              type="button"
              onClick={openNewForm}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] cursor-pointer"
            >
              Create First Entry
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => (
            <article
              key={entry.entryId}
              className={`bg-[#181715] border rounded-xl p-5 space-y-3 ${
                entry.revisionNeeded ? 'border-amber-500/40' : 'border-[#F4EFE6]/10'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9A192] mb-1">
                    <span className="font-mono-tabular text-[#C8A253] font-semibold">
                      {entry.dateStr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{entry.slot} Riyaz</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{entry.durationMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{entry.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>Confidence {entry.confidenceRating}/5</span>
                    {entry.revisionNeeded && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                          <AlertCircle className="w-3 h-3" />
                          Revision Needed
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-[#F4EFE6]">
                    {entry.exercisesText}
                  </h3>
                  {(entry.songTitle || entry.songPhrase) && (
                    <p className="text-xs text-[#C8A253] mt-0.5">
                      Song: {entry.songTitle || 'Practice'}
                      {entry.songPhrase ? ` — ${entry.songPhrase}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditForm(entry)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>

                  {confirmDeleteId === entry.entryId ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteEntry(entry.entryId);
                          setConfirmDeleteId(null);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.entryId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-[#F4EFE6]/15 text-[#A9A192] hover:text-rose-400 hover:border-rose-400/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>

              {entry.personalNotes && (
                <p className="text-xs text-[#F4EFE6]/85 bg-[#111110] border border-[#F4EFE6]/8 rounded-lg p-3 leading-relaxed">
                  {entry.personalNotes}
                </p>
              )}

              {entry.nextTarget && (
                <p className="text-xs text-[#A9A192]">
                  <span className="text-[#C8A253] font-medium">Next Target: </span>
                  {entry.nextTarget}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
