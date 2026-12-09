import { useEffect, useRef } from 'react';
import { PitchSample } from '../audio/useMicrophonePitch';
import { SWAR_MAP, parseSwarToken, swarTokenToFrequency } from '../music/hindustaniTheory';

interface PitchCanvasGraphProps {
  history: PitchSample[];
  saHz: number;
  targetSequence: string[];
  activeTargetIndex: number | null;
  isListening: boolean;
  signalQuality: 'silent' | 'noisy' | 'clear';
  isDemoMode?: boolean;
  hasMicrophone?: boolean | null;
  height?: number;
}

export function PitchCanvasGraph({
  history,
  saHz,
  targetSequence,
  activeTargetIndex,
  isListening,
  signalQuality,
  isDemoMode = false,
  hasMicrophone = null,
  height = 290,
}: PitchCanvasGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth || 720;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Clear canvas with deep charcoal studio surface
    ctx.fillStyle = '#151412';
    ctx.fillRect(0, 0, width, height);

    // Determine vertical cents window from targetSequence
    const parsedTargets = targetSequence.map((token) => {
      const parsed = parseSwarToken(token);
      const swar = SWAR_MAP.find((s) => s.id === parsed.swarId) || SWAR_MAP[0];
      const freq = swarTokenToFrequency(token, saHz);
      const cents = 1200 * Math.log2(freq / saHz);
      return { token, label: parsed.label, devanagari: swar.devanagari, cents };
    });

    const targetCentsValues = parsedTargets.map((t) => t.cents);
    const minTarget = targetCentsValues.length > 0 ? Math.min(...targetCentsValues) : 0;
    const maxTarget = targetCentsValues.length > 0 ? Math.max(...targetCentsValues) : 1200;

    // Give generous padding above/below target span (at least -200 to +1400 or centered around single note)
    const minCents =
      parsedTargets.length === 1
        ? Math.round(minTarget - 350)
        : Math.min(-180, Math.round(minTarget - 220));
    const maxCents =
      parsedTargets.length === 1
        ? Math.round(maxTarget + 350)
        : Math.max(1380, Math.round(maxTarget + 220));

    const padLeft = 56;
    const padRight = 20;
    const padTop = 20;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const centsToY = (c: number) => {
      const norm = (c - minCents) / Math.max(1, maxCents - minCents);
      return padTop + plotH * (1 - norm);
    };

    // Draw reference swar guide lines across octave (-1200 to +2400)
    const guideSwars = ['S', 'R', 'G', 'm', 'M', 'P', 'd', 'D', 'n', 'N'];
    for (let oct = -1; oct <= 1; oct++) {
      for (const sId of guideSwars) {
        const swar = SWAR_MAP.find((s) => s.id === sId);
        if (!swar) continue;
        const cents = oct * 1200 + 1200 * Math.log2(swar.ratio);
        if (cents < minCents || cents > maxCents) continue;

        const y = centsToY(cents);
        const isSa = sId === 'S';
        const isTarget = parsedTargets.some((t) => Math.abs(t.cents - cents) < 4);
        const isActiveTarget =
          activeTargetIndex !== null &&
          parsedTargets[activeTargetIndex] &&
          Math.abs(parsedTargets[activeTargetIndex].cents - cents) < 4;

        // Highlight active target swar tolerance band (±18 cents)
        if (isActiveTarget || (parsedTargets.length === 1 && isTarget)) {
          const yTop = centsToY(cents + 18);
          const yBot = centsToY(cents - 18);
          ctx.fillStyle = 'rgba(200, 162, 83, 0.11)';
          ctx.fillRect(padLeft, yTop, plotW, Math.max(2, yBot - yTop));
        }

        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        if (isActiveTarget || (parsedTargets.length === 1 && isTarget)) {
          ctx.strokeStyle = 'rgba(200, 162, 83, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([]);
        } else if (isTarget) {
          ctx.strokeStyle = 'rgba(200, 162, 83, 0.38)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
        } else if (isSa) {
          ctx.strokeStyle = 'rgba(244, 239, 230, 0.2)';
          ctx.lineWidth = 1;
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = 'rgba(244, 239, 230, 0.06)';
          ctx.lineWidth = 1;
          ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Label key swaras on left axis
        if (isSa || isTarget || isActiveTarget || sId === 'P') {
          const label =
            oct === -1 ? `.${swar.shortName}` : oct === 1 ? `${swar.shortName}'` : swar.shortName;
          ctx.fillStyle =
            isActiveTarget || (parsedTargets.length === 1 && isTarget)
              ? '#E2BF70'
              : isSa
              ? '#F4EFE6'
              : '#8A8275';
          ctx.font =
            isActiveTarget || (parsedTargets.length === 1 && isTarget)
              ? '600 12px "IBM Plex Mono", monospace'
              : '400 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, padLeft - 10, y);
        }
      }
    }

    // Time window: last 8.5 seconds right-aligned
    const now = history.length > 0 ? history[history.length - 1].timestamp : Date.now();
    const windowMs = 8500;
    const startMs = now - windowMs;

    const timeToX = (ts: number) => {
      const norm = (ts - startMs) / windowMs;
      return padLeft + norm * plotW;
    };

    // Subtle vertical time gridlines
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.04)';
    ctx.lineWidth = 1;
    for (let sec = 2; sec <= 8; sec += 2) {
      const x = timeToX(now - sec * 1000);
      if (x > padLeft && x < width - padRight) {
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, height - padBottom);
        ctx.stroke();
      }
    }

    // Draw continuous pitch trace broken cleanly on unvoiced/noisy frames
    let segmentStarted = false;
    let lastX = 0;
    let lastY = 0;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < history.length; i++) {
      const s = history[i];
      if (s.timestamp < startMs) continue;
      if (s.frequencyHz === null || s.centsFromSa === null) {
        segmentStarted = false;
        continue;
      }

      // Clamp cents to visible plot area cleanly
      const clampedCents = Math.max(minCents + 10, Math.min(maxCents - 10, s.centsFromSa));
      const x = timeToX(s.timestamp);
      const y = centsToY(clampedCents);

      // Break path if gap > 220ms or sudden > 450 cent octave glitch
      const prevSample = i > 0 ? history[i - 1] : null;
      const dt = prevSample ? s.timestamp - prevSample.timestamp : 0;
      const prevCents = prevSample?.centsFromSa ?? clampedCents;
      if (!segmentStarted || dt > 220 || Math.abs(s.centsFromSa - prevCents) > 500) {
        segmentStarted = true;
        lastX = x;
        lastY = y;
        continue;
      }

      // Color segment by closeness to nearest target swar
      let nearestTargetDiff = Infinity;
      for (const t of parsedTargets) {
        const diff = Math.abs(s.centsFromSa - t.cents);
        if (diff < nearestTargetDiff) nearestTargetDiff = diff;
      }

      let strokeColor = '#F4EFE6';
      if (nearestTargetDiff <= 18) {
        strokeColor = '#6EE7B7'; // Emerald-mint in-tune resonance
      } else if (nearestTargetDiff <= 40) {
        strokeColor = '#E2BF70'; // Warm gold approaching pitch
      } else {
        strokeColor = '#F59E0B'; // Amber off-center
      }

      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      lastX = x;
      lastY = y;
    }

    // Draw live cursor dot at most recent voiced point
    const latest = history[history.length - 1];
    if (latest && latest.frequencyHz !== null && latest.centsFromSa !== null && isListening) {
      const clampedCents = Math.max(minCents + 10, Math.min(maxCents - 10, latest.centsFromSa));
      const cx = timeToX(latest.timestamp);
      const cy = centsToY(clampedCents);

      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 162, 83, 0.28)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#F4EFE6';
      ctx.fill();
    }

    // Demo mode canvas watermark so simulated traces are never confused with live vocal input
    if (isDemoMode) {
      ctx.fillStyle = 'rgba(200, 162, 83, 0.9)';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('DEMO MODE · SIMULATED PITCH (NOT REAL VOICE)', width - padRight, 10);
    }

    // Empty/idle hint overlay text on canvas when not listening
    if (!isListening && history.length === 0) {
      ctx.fillStyle = 'rgba(169, 161, 146, 0.78)';
      ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        hasMicrophone === false
          ? 'No microphone detected — use Demo Mode below to preview the pitch trace, or play the Tanpura'
          : 'Press Start Listening to see your live vocal pitch trace against the target swar',
        padLeft + plotW / 2,
        padTop + plotH / 2
      );
    } else if (isListening && !isDemoMode && signalQuality === 'noisy') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('Unsteady or noisy signal — sing a clear sustained vowel', width - padRight, 10);
    }
  }, [
    history,
    saHz,
    targetSequence,
    activeTargetIndex,
    isListening,
    signalQuality,
    isDemoMode,
    hasMicrophone,
    height,
  ]);

  return (
    <div
      ref={containerRef}
      className="w-full rounded-xl overflow-hidden border border-[#F4EFE6]/10 bg-[#151412]"
    >
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
}
