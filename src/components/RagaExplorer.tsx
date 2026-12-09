import { useState } from 'react';
import { Play, Volume2, ArrowRight, Radio } from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { RIYAZ_CHALLENGES } from '../curriculum/riyazCurriculum';
import { RAGAS, SWAR_MAP, parseSwarToken, swarTokenToFrequency } from '../music/hindustaniTheory';

interface RagaExplorerProps {
  saHz: number;
  saNote: string;
  currentRagaId: string;
  unlockedLevel: number;
  onSetCurrentRaga: (ragaId: string) => void;
  onPracticeChallenge: (challengeId: string) => void;
}

export function RagaExplorer({
  saHz,
  saNote,
  currentRagaId,
  unlockedLevel,
  onSetCurrentRaga,
  onPracticeChallenge,
}: RagaExplorerProps) {
  const [selectedRagaId, setSelectedRagaId] = useState<string>(currentRagaId || 'yaman');
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const [tanpuraOn, setTanpuraOn] = useState(false);

  const raga = RAGAS[selectedRagaId] || RAGAS.yaman;

  const matchingChallenge =
    RIYAZ_CHALLENGES.find((c) => c.ragaId === raga.id && c.level <= unlockedLevel) ||
    RIYAZ_CHALLENGES.find((c) => c.ragaId === raga.id);

  const handlePlayPhrase = (tokens: string[]) => {
    audioSynth.playReferencePhrase(tokens, saHz, 780, (idx) => setPlayingIdx(idx));
  };

  const handleToggleTanpura = () => {
    const next = audioSynth.toggleTanpura(saHz);
    setTanpuraOn(next);
  };

  return (
    <div className="space-y-6">
      {/* Raga selector tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
        <div>
          <p className="text-xs text-[#C8A253] mb-1">Classical Grammar & Scales</p>
          <h1 className="font-display text-3xl font-semibold">Raga Reference Studio</h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#181715] border border-[#F4EFE6]/10 rounded-lg">
          {Object.values(RAGAS).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setSelectedRagaId(r.id);
                audioSynth.stopReferencePhrase();
                setPlayingIdx(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                r.id === raga.id
                  ? 'bg-[#C8A253] text-[#111110]'
                  : 'text-[#A9A192] hover:text-[#F4EFE6]'
              }`}
            >
              {r.name.replace('Raga ', '')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold">{raga.name}</h2>
              <p className="text-xs text-[#A9A192] mt-1">
                Thaat: {raga.thaat} · Time: {raga.timeOfDay} · Vadi: {raga.vadi} · Samvadi:{' '}
                {raga.samvadi}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleTanpura}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                tanpuraOn
                  ? 'bg-[#C8A253] text-[#111110] border-[#C8A253]'
                  : 'bg-[#111110] text-[#F4EFE6] border-[#F4EFE6]/15 hover:border-[#C8A253]/60'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {tanpuraOn ? `Tanpura On (${saNote})` : `Tanpura (${saNote})`}
            </button>
          </div>

          <p className="text-sm text-[#A9A192] leading-relaxed">{raga.guidance}</p>

          {/* Aaroh */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#C8A253]">Aaroh (Ascent)</span>
              <button
                type="button"
                onClick={() => handlePlayPhrase(raga.aaroh)}
                className="inline-flex items-center gap-1.5 text-xs text-[#F4EFE6] hover:text-[#C8A253] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play Aaroh
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {raga.aaroh.map((tok, i) => {
                const parsed = parseSwarToken(tok);
                const def = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
                return (
                  <button
                    key={`${tok}-${i}`}
                    type="button"
                    onClick={() => audioSynth.playReferenceSwar(tok, saHz, 1.1)}
                    className={`px-3 py-2 rounded-lg border text-center cursor-pointer transition-colors ${
                      playingIdx === i
                        ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                        : 'bg-[#111110] border-[#F4EFE6]/10 text-[#F4EFE6] hover:border-[#C8A253]/50'
                    }`}
                  >
                    <div className="font-mono-tabular text-sm font-semibold">{parsed.label}</div>
                    <div className="text-[11px] text-[#A9A192]">{def.devanagari}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Avroh */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#C8A253]">Avroh (Descent)</span>
              <button
                type="button"
                onClick={() => handlePlayPhrase(raga.avroh)}
                className="inline-flex items-center gap-1.5 text-xs text-[#F4EFE6] hover:text-[#C8A253] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play Avroh
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {raga.avroh.map((tok, i) => {
                const parsed = parseSwarToken(tok);
                const def = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
                return (
                  <button
                    key={`${tok}-${i}`}
                    type="button"
                    onClick={() => audioSynth.playReferenceSwar(tok, saHz, 1.1)}
                    className="px-3 py-2 rounded-lg border bg-[#111110] border-[#F4EFE6]/10 text-[#F4EFE6] hover:border-[#C8A253]/50 text-center cursor-pointer transition-colors"
                  >
                    <div className="font-mono-tabular text-sm font-semibold">{parsed.label}</div>
                    <div className="text-[11px] text-[#A9A192]">{def.devanagari}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pakad */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#C8A253]">Pakad (Characteristic Catchphrase)</span>
              <button
                type="button"
                onClick={() => handlePlayPhrase(raga.pakad)}
                className="inline-flex items-center gap-1.5 text-xs text-[#F4EFE6] hover:text-[#C8A253] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Hear Pakad
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {raga.pakad.map((tok, i) => {
                const parsed = parseSwarToken(tok);
                return (
                  <button
                    key={`pakad-${tok}-${i}`}
                    type="button"
                    onClick={() => audioSynth.playReferenceSwar(tok, saHz, 1.1)}
                    className="px-3 py-1.5 rounded-md border bg-[#111110] border-[#F4EFE6]/10 font-mono-tabular text-xs text-[#F4EFE6] hover:border-[#C8A253]/50 cursor-pointer"
                  >
                    {parsed.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Swaras Used & Actions */}
        <div className="lg:col-span-5 bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div>
            <h3 className="font-display text-2xl font-semibold mb-2">Swar Palette</h3>
            <p className="text-xs text-[#A9A192] mb-4">
              Click any allowed swar below to hear its Just Intonation pitch relative to your Sa (
              {saNote}).
            </p>
            <div className="space-y-2">
              {raga.allowedSwarIds.map((id) => {
                const def = SWAR_MAP.find((s) => s.id === id);
                if (!def) return null;
                const hz = swarTokenToFrequency(id, saHz);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => audioSynth.playReferenceSwar(id, saHz, 1.3)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#111110] border border-[#F4EFE6]/10 hover:border-[#C8A253]/60 text-left cursor-pointer transition-colors"
                  >
                    <div>
                      <span className="font-mono-tabular text-sm font-semibold text-[#C8A253] mr-2">
                        {def.shortName}
                      </span>
                      <span className="text-sm text-[#F4EFE6]">{def.fullName}</span>
                    </div>
                    <span className="font-mono-tabular text-xs text-[#A9A192]">
                      {hz.toFixed(1)} Hz
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#F4EFE6]/10">
            <button
              type="button"
              onClick={() => onSetCurrentRaga(raga.id)}
              className="w-full py-2.5 px-4 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
            >
              {currentRagaId === raga.id ? 'Active Dashboard Raga' : 'Set as Dashboard Raga'}
            </button>

            {matchingChallenge && (
              <button
                type="button"
                onClick={() => onPracticeChallenge(matchingChallenge.id)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold rounded-lg bg-[#C8A253] text-[#111110] hover:bg-[#D8B467] transition-colors cursor-pointer"
              >
                Practice {raga.name} in Studio
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
