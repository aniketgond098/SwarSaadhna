import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Flag,
  Music,
  Play,
  Radio,
  Save,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import {
  SONG_CATALOG,
  SONG_CATEGORIES,
  SongCategoryId,
  SongEntry,
} from '../curriculum/songCatalog';
import { SWAR_MAP, parseSwarToken } from '../music/hindustaniTheory';
import {
  SongLearningStatus,
  SongProgressRecord,
} from '../services/academyService';

interface SongAcademyViewProps {
  saHz: number;
  saNote: string;
  initialSongId?: string;
  activeSongId: string;
  songProgress: Record<string, SongProgressRecord>;
  onSelectActiveSong: (songId: string) => void;
  onUpdateSongProgress: (
    songId: string,
    updater: (prev: SongProgressRecord) => SongProgressRecord
  ) => void;
  onOpenTaalTrainer: (taalId: 'dadra' | 'keharwa' | 'teentaal') => void;
}

const TEN_STEP_WORKFLOW = [
  'Listen carefully to the official recording externally to absorb melody and feel.',
  'Understand the emotional story and meaning of the song before singing.',
  'Confirm your comfortable Sa and turn on the Tanpura drone.',
  'Clap along to identify the Taal pulse (Dadra 6-beat or Keharwa 8-beat).',
  'Hum the melody line on "Mmm" or "Aa" first without adding words.',
  'Learn phrase-by-phrase using the Mukhda / Sthayi drills below first.',
  'Flag any tricky phrase as Difficult and repeat it at 70% slow speed.',
  'Add lyrics smoothly while honoring breath points between complete thoughts.',
  'Shape emotional dynamics (soft verses vs resonant peaks).',
  'Practice singing complete sections over Tanpura or instrumental accompaniment.',
];

export function SongAcademyView({
  saHz,
  saNote,
  initialSongId,
  activeSongId,
  songProgress,
  onSelectActiveSong,
  onUpdateSongProgress,
  onOpenTaalTrainer,
}: SongAcademyViewProps) {
  const [selectedSongId, setSelectedSongId] = useState<string | null>(initialSongId || null);
  const [categoryFilter, setCategoryFilter] = useState<SongCategoryId | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [tempoFilter, setTempoFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [playingDrillId, setPlayingDrillId] = useState<string | null>(null);
  const [playingTokenIdx, setPlayingTokenIdx] = useState<number | null>(null);
  const [tanpuraOn, setTanpuraOn] = useState(() => audioSynth.isTanpuraPlaying());
  const [notesDraft, setNotesDraft] = useState('');
  const [notesSavedToast, setNotesSavedToast] = useState(false);

  useEffect(() => {
    if (initialSongId) setSelectedSongId(initialSongId);
  }, [initialSongId]);

  const selectedSong: SongEntry | undefined = useMemo(
    () => SONG_CATALOG.find((s) => s.id === selectedSongId),
    [selectedSongId]
  );

  useEffect(() => {
    if (selectedSong) {
      setNotesDraft(songProgress[selectedSong.id]?.personalNotes || '');
      setNotesSavedToast(false);
    }
    audioSynth.stopReferencePhrase();
    setPlayingDrillId(null);
    setPlayingTokenIdx(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSongId]);

  useEffect(() => {
    return () => {
      audioSynth.stopReferencePhrase();
    };
  }, []);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SONG_CATALOG.filter((song) => {
      if (categoryFilter !== 'all' && song.category !== categoryFilter) return false;
      if (difficultyFilter !== 'all' && song.difficulty !== difficultyFilter) return false;
      if (tempoFilter !== 'all' && song.tempoLabel !== tempoFilter) return false;
      const st = songProgress[song.id]?.status || 'not_started';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (q) {
        const hay = `${song.title} ${song.filmOrAlbum} ${song.singer} ${song.composer} ${song.keyTechniques.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, difficultyFilter, tempoFilter, statusFilter, searchQuery, songProgress]);

  const handlePlayDrill = (drillId: string, tokens: string[], durationMs: number, slow: boolean) => {
    if (playingDrillId === drillId) {
      audioSynth.stopReferencePhrase();
      setPlayingDrillId(null);
      setPlayingTokenIdx(null);
      return;
    }
    setPlayingDrillId(drillId);
    audioSynth.playReferencePhrase(
      tokens,
      saHz,
      slow ? Math.round(durationMs * 1.45) : durationMs,
      (idx) => {
        setPlayingTokenIdx(idx);
        if (idx === null) setPlayingDrillId(null);
      }
    );
  };

  // DETAIL VIEW: Complete 10-Step Song Lesson Page
  if (selectedSong) {
    const sp: SongProgressRecord = songProgress[selectedSong.id] || {
      songId: selectedSong.id,
      status: 'not_started',
      completedPhrases: [],
      bookmarkedPhrases: [],
      difficultPhrases: [],
      personalNotes: '',
      practiceCount: 0,
      updatedAtMs: 0,
    };

    const togglePhraseArray = (
      field: 'completedPhrases' | 'bookmarkedPhrases' | 'difficultPhrases',
      phraseId: string
    ) => {
      onUpdateSongProgress(selectedSong.id, (prev) => {
        const cur = prev[field] || [];
        const exists = cur.includes(phraseId);
        const nextArr = exists ? cur.filter((id) => id !== phraseId) : [...cur, phraseId];
        const nextCompleted = field === 'completedPhrases' ? nextArr : prev.completedPhrases;
        let nextStatus: SongLearningStatus = prev.status;
        if (nextCompleted.length >= selectedSong.swaraDrills.length) {
          nextStatus = 'completed';
        } else if (nextCompleted.length > 0 && nextStatus === 'not_started') {
          nextStatus = 'learning';
        }
        return {
          ...prev,
          [field]: nextArr,
          status: nextStatus,
          practiceCount:
            field === 'completedPhrases' && !exists
              ? prev.practiceCount + 1
              : prev.practiceCount,
        };
      });
    };

    const setSongStatus = (status: SongLearningStatus) => {
      onUpdateSongProgress(selectedSong.id, (prev) => ({
        ...prev,
        status,
      }));
    };

    const handleSaveNotes = () => {
      onUpdateSongProgress(selectedSong.id, (prev) => ({
        ...prev,
        personalNotes: notesDraft,
        status: prev.status === 'not_started' ? 'learning' : prev.status,
      }));
      setNotesSavedToast(true);
      window.setTimeout(() => setNotesSavedToast(false), 1800);
    };

    const taalKey: 'dadra' | 'keharwa' | 'teentaal' = selectedSong.taalName.includes('Dadra')
      ? 'dadra'
      : selectedSong.taalName.includes('Teentaal')
      ? 'teentaal'
      : 'keharwa';

    return (
      <div className="space-y-6">
        {/* Top Back & Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSelectedSongId(null)}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Song Library
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {(['not_started', 'learning', 'completed'] as SongLearningStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSongStatus(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  sp.status === st
                    ? 'bg-[#C8A253] text-[#111110] border-[#C8A253] font-semibold'
                    : 'bg-[#181715] border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6]'
                }`}
              >
                {st === 'not_started'
                  ? 'Not Started'
                  : st === 'learning'
                  ? 'In Progress'
                  : 'Completed'}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onSelectActiveSong(selectedSong.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activeSongId === selectedSong.id
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60'
              }`}
            >
              {activeSongId === selectedSong.id ? 'Active Home Song' : 'Set as Active Song'}
            </button>
          </div>
        </div>

        {/* Song Header + Verified Metadata & External Listen */}
        <section className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4EFE6]/10 pb-5">
            <div className="space-y-1.5">
              <p className="text-xs text-[#A9A192]">
                <span className="text-[#C8A253] font-medium">{selectedSong.difficulty}</span>
                <span aria-hidden="true"> · </span>
                <span>{selectedSong.tempoLabel} Tempo</span>
                <span aria-hidden="true"> · </span>
                <span>{selectedSong.taalName}</span>
                <span aria-hidden="true"> · </span>
                <span>Sa Reference: {saNote}</span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                {selectedSong.title}
              </h1>
              <p className="text-xs text-[#A9A192]">
                Film: {selectedSong.filmOrAlbum} ({selectedSong.releaseYear}) · Singer(s):{' '}
                {selectedSong.singer} · Composer: {selectedSong.composer}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={selectedSong.externalListenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {selectedSong.externalListenLabel}
              </a>
              <button
                type="button"
                onClick={() => {
                  const next = audioSynth.toggleTanpura(saHz);
                  setTanpuraOn(next);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  tanpuraOn
                    ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                    : 'bg-[#111110] border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {tanpuraOn ? 'Tanpura On' : 'Tanpura Off'}
              </button>
              <button
                type="button"
                onClick={() => onOpenTaalTrainer(taalKey)}
                className="px-3.5 py-2.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
              >
                Open {selectedSong.taalName}
              </button>
            </div>
          </div>

          <p className="text-sm text-[#A9A192] leading-relaxed">
            {selectedSong.overviewEnglish}
          </p>

          {/* Hindi Coach Overview + Honest Metadata Notice */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-[#111110] border border-[#C8A253]/25 rounded-lg p-4 space-y-2">
              <p className="text-xs font-semibold text-[#C8A253]">
                Teacher Guidance (Hindi)
              </p>
              <p className="text-sm text-[#F4EFE6]/95 leading-relaxed">
                {selectedSong.hindiTeacherOverview}
              </p>
              <p className="text-xs text-[#A9A192] pt-2 border-t border-[#F4EFE6]/8">
                <span className="text-[#C8A253] font-medium">Common Mistake to Avoid: </span>
                {selectedSong.commonMistakesHindi}
              </p>
            </div>

            <div className="lg:col-span-5 bg-[#111110] border border-[#F4EFE6]/10 rounded-lg p-4 space-y-2 text-xs">
              <p className="font-semibold text-[#F4EFE6]">Metadata & Key Techniques</p>
              <p className="text-[#A9A192]">
                <span className="text-[#F4EFE6]">Key Techniques:</span>{' '}
                {selectedSong.keyTechniques.join(' · ')}
              </p>
              <p className="text-[#A9A192]">
                <span className="text-[#F4EFE6]">Raga / Scale Context:</span>{' '}
                {selectedSong.ragaInfo}
              </p>
              <p className="text-[#A9A192] flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-[#C8A253] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#F4EFE6]">Vocal Range Notice:</strong>{' '}
                  {selectedSong.vocalRangeNotice} Full copyrighted lyrics and audio recordings are never scraped or hosted inside the app.
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Phrase-by-Phrase Original Swara Drills */}
        <section className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4EFE6]/10 pb-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                Phrase-by-Phrase Swar Exercises
              </h2>
              <p className="text-xs text-[#A9A192]">
                Original relative swara contours aligned to your Sa ({saNote}). Listen at slow or normal pace, bookmark phrases, or flag difficult spots.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#C8A253]">
              {sp.completedPhrases.length} / {selectedSong.swaraDrills.length} phrases completed
            </span>
          </div>

          <div className="space-y-4">
            {selectedSong.swaraDrills.map((drill) => {
              const isDone = sp.completedPhrases.includes(drill.id);
              const isBookmarked = sp.bookmarkedPhrases.includes(drill.id);
              const isDifficult = sp.difficultPhrases.includes(drill.id);
              const isPlayingThis = playingDrillId === drill.id;

              return (
                <div
                  key={drill.id}
                  className={`rounded-xl border p-5 space-y-3.5 ${
                    isDifficult
                      ? 'bg-[#111110] border-amber-500/45'
                      : isDone
                      ? 'bg-[#111110]/85 border-emerald-500/35'
                      : 'bg-[#111110] border-[#F4EFE6]/10'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#C8A253] mb-0.5">{drill.sectionLabel}</p>
                      <h3 className="text-base font-semibold text-[#F4EFE6]">{drill.title}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayDrill(drill.id, drill.swarTokens, drill.noteDurationMs, true)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
                      >
                        <Play className="w-3 h-3 text-[#C8A253]" />
                        Slow Drill (70%)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handlePlayDrill(drill.id, drill.swarTokens, drill.noteDurationMs, false)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 cursor-pointer"
                      >
                        {isPlayingThis ? (
                          <>
                            <Square className="w-3 h-3 text-[#C8A253]" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3 text-[#C8A253]" />
                            Play Contour
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Clickable Swara Sequence */}
                  <div className="flex flex-wrap gap-2">
                    {drill.swarTokens.map((tok, i) => {
                      const parsed = parseSwarToken(tok);
                      const def = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
                      const active = isPlayingThis && playingTokenIdx === i;
                      return (
                        <button
                          key={`${drill.id}-swar-${i}`}
                          type="button"
                          onClick={() => audioSynth.playReferenceSwar(tok, saHz, 1.1)}
                          className={`px-3 py-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#C8A253] text-[#111110] border-[#C8A253]'
                              : 'bg-[#181715] border-[#F4EFE6]/12 text-[#F4EFE6] hover:border-[#C8A253]/60'
                          }`}
                        >
                          <div className="font-mono-tabular text-xs font-semibold">
                            {parsed.label}
                          </div>
                          <div
                            className={`text-[10px] ${
                              active ? 'text-[#111110]/80' : 'text-[#A9A192]'
                            }`}
                          >
                            {def.devanagari}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Hindi Instruction + Breath & Pronunciation */}
                  <div className="bg-[#181715] border border-[#F4EFE6]/8 rounded-lg p-3.5 space-y-1.5 text-xs">
                    <p className="text-[#F4EFE6]/95 leading-relaxed">
                      <span className="text-[#C8A253] font-semibold">Practice Note (Hindi): </span>
                      {drill.hindiPracticeInstruction}
                    </p>
                    <p className="text-[#A9A192]">
                      <span className="text-[#F4EFE6]/80 font-medium">Breath Cue:</span>{' '}
                      {drill.breathCue} ·{' '}
                      <span className="text-[#F4EFE6]/80 font-medium">Diction:</span>{' '}
                      {drill.pronunciationTip}
                    </p>
                  </div>

                  {/* Phrase Progress Toggles */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => togglePhraseArray('completedPhrases', drill.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                        isDone
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                          : 'border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isDone ? 'Phrase Completed' : 'Mark Phrase Complete'}
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePhraseArray('bookmarkedPhrases', drill.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                        isBookmarked
                          ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                          : 'border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePhraseArray('difficultPhrases', drill.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                        isDifficult
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : 'border-[#F4EFE6]/15 text-[#A9A192] hover:text-[#F4EFE6]'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      {isDifficult ? 'Flagged Difficult' : 'Flag Difficult'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Split: 10-Step Workflow Guide + Personal Song Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
              10-Step Song Learning Workflow
            </h2>
            <ol className="space-y-2 text-xs text-[#A9A192]">
              {TEN_STEP_WORKFLOW.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-[#C8A253] font-semibold shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="leading-relaxed">{stepText}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="lg:col-span-6 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                Personal Song Notes
              </h2>
              <p className="text-xs text-[#A9A192]">
                Track your comfortable Sa choice, tricky lyric turns, or reminder cues for your next Riyaz session.
              </p>
              <textarea
                rows={7}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Write notes about comfortable Sa, breath pause locations, or phrases to practice slowly..."
                className="w-full bg-[#111110] border border-[#F4EFE6]/12 rounded-lg p-3.5 text-xs text-[#F4EFE6] placeholder:text-[#A9A192]/50 focus:outline-none focus:border-[#C8A253]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-emerald-400">
                {notesSavedToast ? 'Notes saved to your account' : ''}
              </span>
              <button
                type="button"
                onClick={handleSaveNotes}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Song Notes
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // LIBRARY VIEW
  return (
    <div className="space-y-6">
      <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">
            Bollywood & Semi-Classical Song Academy
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            Learn Bollywood Songs Step by Step
          </h1>
          <p className="text-xs text-[#A9A192] mt-1">
            Phrase-by-phrase swara exercises tuned to your Sa ({saNote}), Hindi teaching notes, and honest metadata.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#A9A192] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs, singers, skills..."
            className="w-full bg-[#111110] border border-[#F4EFE6]/15 rounded-lg pl-9 pr-3 py-2 text-xs text-[#F4EFE6] placeholder:text-[#A9A192]/60 focus:outline-none focus:border-[#C8A253]"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#C8A253] text-[#111110] border-[#C8A253] font-semibold'
              : 'bg-[#181715] border-[#F4EFE6]/10 text-[#A9A192] hover:text-[#F4EFE6]'
          }`}
        >
          All Categories ({SONG_CATALOG.length})
        </button>
        {SONG_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-[#C8A253] text-[#111110] border-[#C8A253] font-semibold'
                : 'bg-[#181715] border-[#F4EFE6]/10 text-[#A9A192] hover:text-[#F4EFE6]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Secondary Filters: Difficulty, Tempo, Status */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          aria-label="Filter by difficulty"
          className="bg-[#181715] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
        >
          <option value="all">Difficulty: All</option>
          <option value="Beginner">Beginner</option>
          <option value="Early Intermediate">Early Intermediate</option>
          <option value="Intermediate">Intermediate</option>
        </select>

        <select
          value={tempoFilter}
          onChange={(e) => setTempoFilter(e.target.value)}
          aria-label="Filter by tempo"
          className="bg-[#181715] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
        >
          <option value="all">Tempo: All</option>
          <option value="Slow">Slow</option>
          <option value="Medium">Medium</option>
          <option value="Groove">Groove</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="bg-[#181715] border border-[#F4EFE6]/15 rounded-lg px-3 py-2 text-[#F4EFE6]"
        >
          <option value="all">Status: All</option>
          <option value="not_started">Not Started</option>
          <option value="learning">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Song Cards Grid */}
      {filteredSongs.length === 0 ? (
        <div className="bg-[#181715] border border-dashed border-[#F4EFE6]/15 rounded-xl p-10 text-center text-sm text-[#A9A192]">
          No songs match the selected filters. Try clearing one of the filters above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredSongs.map((song) => {
            const prog = songProgress[song.id];
            const doneCount = prog?.completedPhrases.length ?? 0;
            const totalCount = song.swaraDrills.length;
            const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
            const catMeta = SONG_CATEGORIES.find((c) => c.id === song.category);

            return (
              <article
                key={song.id}
                className="bg-[#181715] border border-[#F4EFE6]/10 hover:border-[#C8A253]/50 rounded-xl p-6 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A9A192]">
                    <span className="text-[#C8A253] font-medium">
                      {catMeta?.label || song.category}
                    </span>
                    <span>
                      {song.difficulty} · {song.tempoLabel} · {song.taalName}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                    {song.title}
                  </h2>
                  <p className="text-xs text-[#A9A192]">
                    {song.filmOrAlbum} ({song.releaseYear}) · {song.singer}
                  </p>
                  <p className="text-xs text-[#F4EFE6]/85 leading-relaxed pt-1">
                    {song.overviewEnglish}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#F4EFE6]/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A9A192]">
                      {prog?.status === 'completed'
                        ? 'Completed'
                        : prog?.status === 'learning'
                        ? 'In Progress'
                        : 'Not Started'}
                      {prog && prog.difficultPhrases.length > 0
                        ? ` · ${prog.difficultPhrases.length} difficult`
                        : ''}
                    </span>
                    <span className="font-mono-tabular text-[#C8A253]">
                      {doneCount}/{totalCount} drills ({pct}%)
                    </span>
                  </div>

                  <div className="h-1.5 bg-[#111110] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C8A253] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedSongId(song.id)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] transition-colors cursor-pointer"
                    >
                      <Music className="w-3.5 h-3.5" />
                      Open Song Lesson
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectActiveSong(song.id)}
                      className="text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
                    >
                      {activeSongId === song.id ? 'Active Song' : 'Set Active'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
