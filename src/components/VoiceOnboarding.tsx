import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Play,
  Square,
  ArrowRight,
  RotateCcw,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { audioSynth } from '../audio/tanpuraAndReferenceSynth';
import { useMicrophonePitch } from '../audio/useMicrophonePitch';
import {
  SA_PRESETS,
  VocalCalibrationResult,
  recommendSaFromVocalAnalysis,
} from '../music/hindustaniTheory';

interface VoiceOnboardingProps {
  initialSaHz: number;
  initialSaNote: string;
  onComplete: (result: {
    recommendedSaHz: number;
    recommendedSaNote: string;
    vocalRegister: string;
    speechFundamentalHz: number;
    singingRangeMinHz: number;
    singingRangeMaxHz: number;
  }) => void;
  onSkipToStudio?: () => void;
}

type OnboardingStep = 'welcome' | 'speech' | 'singing' | 'review';

export function VoiceOnboarding({
  initialSaHz,
  initialSaNote,
  onComplete,
  onSkipToStudio,
}: VoiceOnboardingProps) {
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [previewSaHz, setPreviewSaHz] = useState<number>(initialSaHz);
  const [previewSaNote, setPreviewSaNote] = useState<string>(initialSaNote);
  const [tanpuraOn, setTanpuraOn] = useState(false);

  const [speechSecondsLeft, setSpeechSecondsLeft] = useState(10);
  const [singingElapsed, setSingingElapsed] = useState(0);
  const [speechSampleCount, setSpeechSampleCount] = useState(0);
  const [singingSampleCount, setSingingSampleCount] = useState(0);
  const [calibration, setCalibration] = useState<VocalCalibrationResult | null>(null);

  const speechFreqsRef = useRef<number[]>([]);
  const singingFreqsRef = useRef<number[]>([]);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const mic = useMicrophonePitch(previewSaHz);

  // Collect real YIN voiced samples during speech and singing calibration phases
  useEffect(() => {
    if (!mic.isListening || !mic.currentSample) return;
    const freq = mic.currentSample.frequencyHz;
    if (freq === null || mic.currentSample.confidence < 0.72) return;

    if (step === 'speech') {
      speechFreqsRef.current.push(freq);
      setSpeechSampleCount(speechFreqsRef.current.length);
    } else if (step === 'singing') {
      singingFreqsRef.current.push(freq);
      setSingingSampleCount(singingFreqsRef.current.length);
    }
  }, [mic.currentSample, mic.isListening, step]);

  // 10-second speech countdown timer
  useEffect(() => {
    if (step !== 'speech' || !mic.isListening) return;
    if (speechSecondsLeft <= 0) {
      setStep('singing');
      setSingingElapsed(0);
      return;
    }
    const id = window.setTimeout(() => {
      setSpeechSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [step, mic.isListening, speechSecondsLeft]);

  // Singing phase elapsed clock
  useEffect(() => {
    if (step !== 'singing' || !mic.isListening) return;
    const id = window.setInterval(() => {
      setSingingElapsed((t) => t + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [step, mic.isListening]);

  // Cleanup tanpura on unmount
  useEffect(() => {
    return () => {
      audioSynth.stopTanpura();
    };
  }, []);

  const handleStartCalibration = async () => {
    speechFreqsRef.current = [];
    singingFreqsRef.current = [];
    setSpeechSampleCount(0);
    setSingingSampleCount(0);
    setSpeechSecondsLeft(10);
    setSingingElapsed(0);

    const granted = await mic.startListening();
    if (granted) {
      setStep('speech');
    }
  };

  const handleFinishSingingStep = () => {
    mic.stopListening();
    const res = recommendSaFromVocalAnalysis(speechFreqsRef.current, singingFreqsRef.current);
    setCalibration(res);
    setPreviewSaHz(res.recommendedSaHz);
    setPreviewSaNote(res.recommendedSaNote);
    setStep('review');
  };

  const handleSelectSaPreset = (freqHz: number, note: string) => {
    setPreviewSaHz(freqHz);
    setPreviewSaNote(note);
    audioSynth.setSaHz(freqHz);
    if (tanpuraOn) {
      audioSynth.stopTanpura();
      audioSynth.startTanpura(freqHz);
    } else {
      audioSynth.playReferenceSwar('S', freqHz, 1.3);
    }
  };

  const handleToggleTanpura = () => {
    const next = audioSynth.toggleTanpura(previewSaHz);
    setTanpuraOn(next);
  };

  const handleEnterManualReview = () => {
    mic.stopListening();
    setCalibration(null);
    setStep('review');
  };

  const handleSaveCalibration = () => {
    audioSynth.stopTanpura();
    mic.stopListening();
    onComplete({
      recommendedSaHz: previewSaHz,
      recommendedSaNote: previewSaNote,
      vocalRegister: calibration?.vocalRegister || 'Manual Sa Selection',
      speechFundamentalHz: calibration?.speechMedianHz || 0,
      singingRangeMinHz: calibration?.singingMinHz || 0,
      singingRangeMaxHz: calibration?.singingMaxHz || 0,
    });
  };

  const handleRestart = () => {
    audioSynth.stopTanpura();
    setTanpuraOn(false);
    mic.stopListening();
    setStep('welcome');
  };

  return (
    <div className="min-h-screen bg-[#111110] text-[#F4EFE6] flex flex-col justify-center py-10 px-6">
      <div className="max-w-5xl w-full mx-auto">
        {/* Progress Step Strip */}
        <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-5 mb-8">
          <div>
            <span className="font-display text-2xl font-semibold tracking-tight text-[#F4EFE6]">
              SvaraSadhana
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#A9A192]">
            <span className={step === 'welcome' ? 'text-[#C8A253] font-medium' : ''}>
              01. Welcome
            </span>
            <span aria-hidden="true">·</span>
            <span className={step === 'speech' ? 'text-[#C8A253] font-medium' : ''}>
              02. Natural Speech
            </span>
            <span aria-hidden="true">·</span>
            <span className={step === 'singing' ? 'text-[#C8A253] font-medium' : ''}>
              03. Humming & Range
            </span>
            <span aria-hidden="true">·</span>
            <span className={step === 'review' ? 'text-[#C8A253] font-medium' : ''}>
              04. Sa Selection
            </span>
          </div>
        </div>

        {/* STEP 1: WELCOME */}
        {step === 'welcome' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-8">
              <div>
                <p className="text-xs text-[#C8A253] tracking-wide mb-3">
                  Hindustani Classical Vocal Calibration
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.1] mb-5 text-balance">
                  Discover your true tonic Sa before your first riyaz.
                </h1>
                <p className="text-[15px] text-[#A9A192] leading-relaxed mb-6">
                  In Hindustani classical music, every swar—from Komal Rishabh to Taar Shadja—is
                  measured relative to your personal tonic (Sa). Choosing a Sa that fits your natural
                  vocal cords prevents throat strain and anchors true intonation.
                </p>

                <div className="space-y-3 border-t border-[#F4EFE6]/10 pt-5 mb-8 text-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[#F4EFE6] font-medium">Step 1 · 10s Conversational Speech</span>
                    <span className="text-[#A9A192] text-xs">Observes resting pitch center</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[#F4EFE6] font-medium">Step 2 · Guided Humming & Notes</span>
                    <span className="text-[#A9A192] text-xs">Measures actual singing range</span>
                  </div>
                  <p className="text-xs text-[#A9A192]/85 pt-2">
                    Speaking alone never determines a singer&apos;s range—we combine both acoustic
                    measurements to recommend your starting Sa.
                  </p>
                </div>
              </div>

              {mic.errorMessage ? (
                <div className="mb-5 p-3.5 rounded-lg bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                  {mic.errorMessage}
                </div>
              ) : mic.hasMicrophone === false ? (
                <div className="mb-5 p-3.5 rounded-lg bg-[#111110] border border-[#C8A253]/30 text-xs text-[#A9A192] leading-relaxed">
                  No microphone detected on this device. Microphone calibration is optional—choose your Sa manually with the Tanpura below or enter the studio directly.
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartCalibration}
                  className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  Enable Microphone & Calibrate
                </button>
                <button
                  type="button"
                  onClick={handleEnterManualReview}
                  className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#C8A253]" />
                  Choose Sa Manually (No Mic)
                </button>
                {onSkipToStudio && (
                  <button
                    type="button"
                    onClick={onSkipToStudio}
                    className="px-3 py-3 text-xs font-medium text-[#A9A192] hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enter Studio Directly →
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#F4EFE6]/10 bg-[#181715] min-h-[280px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/studio_tanpura_hero_1796806429418.jpg"
                  alt="Acoustic wooden tanpura neck and brass tuning pegs in low-key studio lighting"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#1C1A16] via-[#151412] to-[#111110] flex items-center justify-center p-8">
                  <div className="text-center">
                    <p className="font-display text-3xl text-[#C8A253] mb-2">सा · प · सा</p>
                    <p className="text-xs text-[#A9A192]">Acoustic Tanpura Calibration</p>
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#111110]/90 via-[#111110]/20 to-transparent flex flex-col justify-end p-6">
                <p className="text-xs text-[#C8A253] mb-1">Real-Time YIN Pitch Engine</p>
                <p className="text-sm text-[#F4EFE6]/90 leading-relaxed">
                  All microphone analysis runs locally in your browser via Web Audio API.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: NATURAL SPEECH (10s) */}
        {step === 'speech' && (
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-8 max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs text-[#C8A253] mb-1">Phase 1 of 2 · Natural Speech Baseline</p>
                <h2 className="font-display text-3xl font-semibold">
                  Speak naturally for 10 seconds
                </h2>
              </div>
              <div className="text-right">
                <span className="font-mono-tabular text-3xl font-semibold text-[#C8A253]">
                  {speechSecondsLeft}s
                </span>
                <p className="text-xs text-[#A9A192]">remaining</p>
              </div>
            </div>

            <p className="text-sm text-[#A9A192] leading-relaxed mb-6">
              Talk comfortably as you would to a friend—for example, say your name, where you are
              practicing today, or read aloud: <span className="text-[#F4EFE6] italic">&ldquo;Morning riyaz begins with calm breathing and a relaxed throat.&rdquo;</span>
            </p>

            {/* Live Acoustic Telemetry Strip */}
            <div className="grid grid-cols-3 gap-4 py-5 border-y border-[#F4EFE6]/10 mb-6">
              <div>
                <p className="text-xs text-[#A9A192] mb-1">Live Pitch</p>
                <p className="font-mono-tabular text-2xl font-medium text-[#F4EFE6]">
                  {mic.currentSample?.frequencyHz
                    ? `${mic.currentSample.frequencyHz.toFixed(1)} Hz`
                    : '-- Hz'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A9A192] mb-1">Signal State</p>
                <p className="text-sm font-medium text-[#F4EFE6] pt-1">
                  {mic.signalQuality === 'clear'
                    ? 'Clear voice detected'
                    : mic.signalQuality === 'noisy'
                    ? 'Background noise / consonant'
                    : 'Listening for voice'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A9A192] mb-1">Voiced Frames</p>
                <p className="font-mono-tabular text-2xl font-medium text-[#C8A253]">
                  {speechSampleCount}
                </p>
              </div>
            </div>

            {/* Subtle live amplitude bar */}
            <div className="h-2 bg-[#111110] rounded-full overflow-hidden mb-6">
              <div
                className="h-full bg-[#C8A253] transition-transform duration-75 origin-left"
                style={{
                  transform: `scaleX(${Math.min(1, (mic.currentSample?.rms ?? 0) * 8)})`,
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
              >
                <MicOff className="w-3.5 h-3.5" />
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('singing');
                  setSingingElapsed(0);
                }}
                className="px-4 py-2 text-xs font-medium border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
              >
                Continue to Singing Check
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: HUMMING & SINGING RANGE */}
        {step === 'singing' && (
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-8 max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs text-[#C8A253] mb-1">Phase 2 of 2 · Singing Range Exploration</p>
                <h2 className="font-display text-3xl font-semibold">
                  Hum & sing a comfortable scale
                </h2>
              </div>
              <div className="text-right">
                <span className="font-mono-tabular text-2xl font-medium text-[#F4EFE6]">
                  {singingElapsed}s
                </span>
                <p className="text-xs text-[#A9A192]">recorded</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 text-sm">
              <div className="p-4 rounded-lg bg-[#111110] border border-[#F4EFE6]/10">
                <p className="text-xs text-[#C8A253] mb-1">1. Gentle Hum</p>
                <p className="text-[#A9A192] text-xs leading-relaxed">
                  Hum &ldquo;Mmm&rdquo; on a relaxed middle pitch for 3–4 seconds.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#111110] border border-[#F4EFE6]/10">
                <p className="text-xs text-[#C8A253] mb-1">2. Comfort Floor</p>
                <p className="text-[#A9A192] text-xs leading-relaxed">
                  Sing &ldquo;Aaa&rdquo; gently downward until your lowest easy note.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#111110] border border-[#F4EFE6]/10">
                <p className="text-xs text-[#C8A253] mb-1">3. Comfort Ceiling</p>
                <p className="text-[#A9A192] text-xs leading-relaxed">
                  Sing &ldquo;Sa Re Ga ma Pa&rdquo; upward to a comfortable high note.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 py-5 border-y border-[#F4EFE6]/10 mb-6">
              <div>
                <p className="text-xs text-[#A9A192] mb-1">Live Pitch</p>
                <p className="font-mono-tabular text-2xl font-medium text-[#F4EFE6]">
                  {mic.currentSample?.frequencyHz
                    ? `${mic.currentSample.frequencyHz.toFixed(1)} Hz`
                    : '-- Hz'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A9A192] mb-1">Western Note</p>
                <p className="font-mono-tabular text-2xl font-medium text-[#C8A253]">
                  {mic.currentSample?.swarInfo?.westernNote || '--'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A9A192] mb-1">Sung Samples</p>
                <p className="font-mono-tabular text-2xl font-medium text-[#F4EFE6]">
                  {singingSampleCount}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart Calibration
              </button>
              <button
                type="button"
                onClick={handleFinishSingingStep}
                disabled={singingSampleCount < 6}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {singingSampleCount < 6
                  ? `Sing a little more (${singingSampleCount}/6 samples)`
                  : 'Analyze Vocal Range & Recommend Sa'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: REVIEW & MANUAL SA ADJUSTMENT (works with or without mic calibration) */}
        {step === 'review' && (
          <div className="bg-[#181715] border border-[#F4EFE6]/10 rounded-xl p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6">
                <p className="text-xs text-[#C8A253] mb-2">
                  {calibration ? 'Acoustic Vocal Analysis' : 'Manual Sa Selection (No Microphone)'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-3">
                  {calibration ? `Recommended Sa: ${previewSaNote}` : `Selected Sa: ${previewSaNote}`}
                </h2>
                <p className="text-sm text-[#A9A192] leading-relaxed mb-6">
                  {calibration
                    ? calibration.rationale
                    : 'Listen to the Tanpura drone and pure Sa tone on the right to pick a tonic pitch that feels relaxed for your voice. You can re-run microphone calibration anytime from the dashboard.'}
                </p>

                {calibration && (
                  <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#F4EFE6]/10 mb-6">
                    <div>
                      <p className="text-xs text-[#A9A192] mb-1">Speech Baseline</p>
                      <p className="font-mono-tabular text-lg font-medium">
                        {calibration.speechMedianHz.toFixed(1)} Hz
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A9A192] mb-1">Sung Span</p>
                      <p className="font-mono-tabular text-lg font-medium">
                        {Math.round(calibration.singingMinHz)}–{Math.round(calibration.singingMaxHz)} Hz
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A9A192] mb-1">Register</p>
                      <p className="text-sm font-medium text-[#C8A253] pt-0.5">
                        {calibration.vocalRegister}
                      </p>
                    </div>
                  </div>
                )}

                {/* Test Tanpura & Reference Sa */}
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <button
                    type="button"
                    onClick={handleToggleTanpura}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      tanpuraOn
                        ? 'bg-[#C8A253] text-[#111110] border-[#C8A253]'
                        : 'bg-[#111110] text-[#F4EFE6] border-[#F4EFE6]/15 hover:border-[#C8A253]/60'
                    }`}
                  >
                    {tanpuraOn ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {tanpuraOn ? 'Stop Tanpura Drone' : `Hear Tanpura (${previewSaNote})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => audioSynth.playReferenceSwar('S', previewSaHz, 1.8)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#F4EFE6]/15 text-[#F4EFE6] hover:border-[#C8A253]/60 transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#C8A253]" />
                    Play Pure Sa Tone
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveCalibration}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#C8A253] text-[#111110] text-sm font-semibold rounded-lg hover:bg-[#D8B467] transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Confirm Sa & Enter Studio
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-2 px-4 py-3 text-xs text-[#A9A192] hover:text-[#F4EFE6] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Recalibrate
                  </button>
                </div>
              </div>

              {/* Manual Pitch Adjustment Grid */}
              <div className="lg:col-span-6 bg-[#111110] border border-[#F4EFE6]/10 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-xl font-semibold">Fine-Tune Starting Sa</h3>
                  <span className="font-mono-tabular text-sm text-[#C8A253]">
                    {previewSaNote} · {previewSaHz.toFixed(2)} Hz
                  </span>
                </div>
                <p className="text-xs text-[#A9A192] mb-4">
                  Click any standard harmonium/tanpura pitch below to hear it and adjust if you
                  prefer a slightly higher or lower tonic.
                </p>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-5">
                  {SA_PRESETS.map((preset) => {
                    const selected = Math.abs(preset.frequencyHz - previewSaHz) < 0.8;
                    const isRecommended =
                      calibration !== null && preset.note === calibration.recommendedSaNote;
                    return (
                      <button
                        key={preset.note}
                        type="button"
                        onClick={() => handleSelectSaPreset(preset.frequencyHz, preset.note)}
                        className={`px-3 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#C8A253]/20 border-[#C8A253] text-[#F4EFE6]'
                            : 'bg-[#181715] border-[#F4EFE6]/10 text-[#A9A192] hover:border-[#F4EFE6]/30 hover:text-[#F4EFE6]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tabular text-xs font-semibold">
                            {preset.note}
                          </span>
                          {isRecommended && (
                            <span className="text-[10px] text-[#C8A253]">Rec</span>
                          )}
                        </div>
                        <div className="font-mono-tabular text-[11px] opacity-75">
                          {Math.round(preset.frequencyHz)} Hz
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Fine Hz micro-trimmer */}
                <div className="border-t border-[#F4EFE6]/10 pt-4">
                  <div className="flex items-center justify-between text-xs text-[#A9A192] mb-2">
                    <span>Fine Frequency Trim</span>
                    <span className="font-mono-tabular text-[#F4EFE6]">
                      {previewSaHz.toFixed(1)} Hz
                    </span>
                  </div>
                  <input
                    type="range"
                    min={98}
                    max={277}
                    step={0.5}
                    value={previewSaHz}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPreviewSaHz(val);
                      audioSynth.setSaHz(val);
                    }}
                    className="riyaz-slider w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
