import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DetectedSwarInfo,
  centsBetweenFrequencies,
  frequencyToSwar,
} from '../music/hindustaniTheory';
import { detectPitchYIN } from './yinPitchDetector';

export interface PitchSample {
  timestamp: number;
  frequencyHz: number | null;
  confidence: number;
  rms: number;
  centsFromSa: number | null;
  swarInfo: DetectedSwarInfo | null;
}

export interface MicrophonePitchState {
  isListening: boolean;
  hasMicrophone: boolean | null;
  permissionStatus: 'prompt' | 'granted' | 'denied' | 'unsupported';
  errorMessage: string | null;
  currentSample: PitchSample | null;
  stabilityScore: number; // 0..100 based on rolling cents std-dev of voiced frames
  signalQuality: 'silent' | 'noisy' | 'clear';
  history: PitchSample[];
}

const HISTORY_WINDOW_MS = 10000;

export function useMicrophonePitch(saHz: number) {
  const [state, setState] = useState<MicrophonePitchState>({
    isListening: false,
    hasMicrophone: null,
    permissionStatus: typeof navigator !== 'undefined' && navigator.mediaDevices ? 'prompt' : 'unsupported',
    errorMessage: null,
    currentSample: null,
    stabilityScore: 0,
    signalQuality: 'silent',
    history: [],
  });

  const saHzRef = useRef(saHz);
  saHzRef.current = saHz;

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSampleTimeRef = useRef<number>(0);
  const bufferRef = useRef<Float32Array | null>(null);
  const recentFreqsRef = useRef<number[]>([]);
  const historyRef = useRef<PitchSample[]>([]);

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    recentFreqsRef.current = [];

    setState((prev) => ({
      ...prev,
      isListening: false,
      currentSample: null,
      signalQuality: 'silent',
    }));
  }, []);

  const clearHistory = useCallback(() => {
    historyRef.current = [];
    recentFreqsRef.current = [];
    setState((prev) => ({
      ...prev,
      history: [],
      stabilityScore: 0,
    }));
  }, []);

  const startListening = useCallback(async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setState((prev) => ({
        ...prev,
        hasMicrophone: false,
        permissionStatus: 'unsupported',
        errorMessage:
          'Live microphone input is unavailable in this browser. Tanpura, Ragas, curriculum browsing, and Demo Mode remain fully usable.',
      }));
      return false;
    }

    try {
      const devices = navigator.mediaDevices.enumerateDevices
        ? await navigator.mediaDevices.enumerateDevices()
        : [];
      const hasInput = devices.some((d) => d.kind === 'audioinput');
      if (devices.length > 0 && !hasInput) {
        setState((prev) => ({
          ...prev,
          hasMicrophone: false,
          errorMessage:
            'No microphone detected on this device. Connect a microphone for live vocal detection, or use Demo Mode to preview pitch tracking.',
        }));
        return false;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = ctx.sampleRate > 48000 ? 4096 : 2048;
      analyser.smoothingTimeConstant = 0;

      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      bufferRef.current = new Float32Array(analyser.fftSize);
      recentFreqsRef.current = [];
      historyRef.current = [];

      setState((prev) => ({
        ...prev,
        isListening: true,
        hasMicrophone: true,
        permissionStatus: 'granted',
        errorMessage: null,
        history: [],
      }));

      const tick = (now: number) => {
        if (!analyserRef.current || !audioCtxRef.current || !bufferRef.current) return;

        // Run YIN pitch estimation ~30 times per second for crisp UI & low CPU
        if (now - lastSampleTimeRef.current >= 32) {
          lastSampleTimeRef.current = now;
          analyserRef.current.getFloatTimeDomainData(bufferRef.current as Float32Array<ArrayBuffer>);

          const yin = detectPitchYIN(bufferRef.current, audioCtxRef.current.sampleRate);
          const timestamp = Date.now();
          let stabilizedFreq: number | null = null;
          let swarInfo: DetectedSwarInfo | null = null;
          let centsFromSa: number | null = null;
          let signalQuality: 'silent' | 'noisy' | 'clear' = 'silent';

          if (yin.rms < 0.012) {
            signalQuality = 'silent';
            recentFreqsRef.current = [];
          } else if (!yin.isVoiced || yin.frequencyHz === null) {
            signalQuality = 'noisy';
          } else {
            signalQuality = 'clear';
            // 3-frame median smoothing to suppress transient octave glitches
            recentFreqsRef.current.push(yin.frequencyHz);
            if (recentFreqsRef.current.length > 3) {
              recentFreqsRef.current.shift();
            }
            const sorted = [...recentFreqsRef.current].sort((a, b) => a - b);
            stabilizedFreq = sorted[Math.floor(sorted.length / 2)];
            swarInfo = frequencyToSwar(stabilizedFreq, saHzRef.current);
            centsFromSa = centsBetweenFrequencies(stabilizedFreq, saHzRef.current);
          }

          const sample: PitchSample = {
            timestamp,
            frequencyHz: stabilizedFreq,
            confidence: yin.confidence,
            rms: yin.rms,
            centsFromSa,
            swarInfo,
          };

          const cutoff = timestamp - HISTORY_WINDOW_MS;
          const nextHistory = [...historyRef.current.filter((s) => s.timestamp >= cutoff), sample];
          historyRef.current = nextHistory;

          // Compute rolling pitch stability over last 1.2s of clear voiced frames
          const recentVoiced = nextHistory
            .filter((s) => s.timestamp >= timestamp - 1200 && s.frequencyHz !== null)
            .map((s) => s.frequencyHz as number);

          let stabilityScore = 0;
          if (recentVoiced.length >= 5) {
            const meanFreq = recentVoiced.reduce((acc, v) => acc + v, 0) / recentVoiced.length;
            const centsDiffs = recentVoiced.map((f) => centsBetweenFrequencies(f, meanFreq));
            const variance =
              centsDiffs.reduce((acc, d) => acc + d * d, 0) / centsDiffs.length;
            const stdDevCents = Math.sqrt(variance);
            // 0 cents stdDev -> 100%, 35+ cents stdDev -> 0%
            stabilityScore = Math.max(0, Math.min(100, Math.round(100 - (stdDevCents / 35) * 100)));
          }

          setState((prev) => ({
            ...prev,
            currentSample: sample,
            stabilityScore,
            signalQuality,
            history: nextHistory,
          }));
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
      return true;
    } catch (err) {
      const errName = err instanceof DOMException ? err.name : '';
      let msg =
        'No microphone detected or audio input could not start. Connect a microphone for live pitch detection, or use Demo Mode to preview the UI.';
      let nextHasMic: boolean | null = null;

      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        msg =
          'Microphone permission was denied. Enable microphone access in browser settings for live coaching, or continue with Tanpura and Demo Mode.';
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        nextHasMic = false;
        msg =
          'No microphone was detected on this PC. Connect a microphone for live vocal coaching, or use Demo Mode to test the pitch-tracking UI.';
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        msg =
          'Your microphone is busy or unavailable in another application. Close other audio apps or test the interface with Demo Mode.';
      }

      setState((prev) => ({
        ...prev,
        isListening: false,
        hasMicrophone: nextHasMic ?? prev.hasMicrophone,
        permissionStatus:
          errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
            ? 'denied'
            : prev.permissionStatus,
        errorMessage: msg,
      }));
      return false;
    }
  }, []);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      setState((prev) => ({ ...prev, hasMicrophone: false }));
      return;
    }
    let mounted = true;
    const probeDevices = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!mounted) return;
        const found = devices.some((d) => d.kind === 'audioinput');
        setState((prev) => ({ ...prev, hasMicrophone: found }));
      } catch {
        // Ignore device enumeration errors silently
      }
    };
    void probeDevices();
    navigator.mediaDevices.addEventListener?.('devicechange', probeDevices);
    return () => {
      mounted = false;
      navigator.mediaDevices.removeEventListener?.('devicechange', probeDevices);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    ...state,
    startListening,
    stopListening,
    clearHistory,
  };
}
