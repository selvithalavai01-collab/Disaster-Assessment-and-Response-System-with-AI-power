import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Layers,
  Pause,
  Play,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';

interface ResqIntelligenceTimelineProps {
  scenario: DisasterScenario;
  timelineProgress: number;
  onChangeProgress: (value: number) => void;
}

export const ResqIntelligenceTimeline: React.FC<ResqIntelligenceTimelineProps> = ({
  scenario,
  timelineProgress,
  onChangeProgress,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [curtainPos, setCurtainPos] = useState(52);
  const [showChangedOverlay, setShowChangedOverlay] = useState(true);
  const [customBeforeUrl, setCustomBeforeUrl] = useState<string | null>(null);
  const [customAfterUrl, setCustomAfterUrl] = useState<string | null>(null);

  const beforeRef = useRef<HTMLInputElement | null>(null);
  const afterRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCustomBeforeUrl(null);
    setCustomAfterUrl(null);
  }, [scenario.id]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      onChangeProgress(timelineProgress >= 100 ? 0 : Math.min(100, timelineProgress + 2));
    }, 120);
    return () => window.clearInterval(id);
  }, [isPlaying, timelineProgress, onChangeProgress]);

  const effectiveBeforeUrl = customBeforeUrl ?? scenario.beforeImageUrl;
  const effectiveAfterUrl = customAfterUrl ?? scenario.duringImageUrl;
  const hasTemporalPair = effectiveBeforeUrl !== effectiveAfterUrl;

  const readFileAsUrl = (file: File | undefined, cb: (url: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const phaseLabel =
    timelineProgress < 25
      ? 'Before Disaster (Baseline)'
      : timelineProgress < 75
      ? 'During Disaster (Peak Impact)'
      : 'After Impact (Active Response)';

  const activePoint = scenario.timelineCurve.reduce((prev, curr) =>
    Math.abs(curr.progress - timelineProgress) < Math.abs(prev.progress - timelineProgress)
      ? curr
      : prev
  );

  const chartPoints = (key: 'affectedAreaPct' | 'roadAccessPct' | 'evacuatedPct') =>
    scenario.timelineCurve
      .map((pt) => {
        const x = 6 + (pt.progress / 100) * 88;
        const y = 88 - (pt[key] / 100) * 74;
        return `${x},${y}`;
      })
      .join(' ');

  const scrubberX = 6 + (timelineProgress / 100) * 88;
  const newlyDamagedBuildings = scenario.detectedBuildings.filter(
    (b) => b.status !== 'intact'
  );

  return (
    <section
      id="intelligence-timeline"
      className="scroll-mt-20 border-t border-emerald-400/25 bg-gradient-to-b from-[#0E2D4E] to-[#112854] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-8">
        {/* Header & Stage Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Multi-Temporal Disaster Analysis · ResQ Intelligence Timeline</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Before / During / After Comparison &amp; Disaster Evolution View
            </h2>
            <p className="text-sm text-slate-400">
              Upload two images or inspect pre-loaded pairs with the draggable slider to highlight
              changed regions, newly damaged buildings, and flood boundary expansion.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeProgress(0);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                timelineProgress < 25
                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              Before
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeProgress(55);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                timelineProgress >= 25 && timelineProgress < 75
                  ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              During
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeProgress(100);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                timelineProgress >= 75
                  ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              After / Response
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play Evolution'}</span>
            </button>
          </div>
        </div>

        {/* Two-Image Comparison Uploader + Single-Image Warning */}
        <div className="rounded-xl border border-slate-800 bg-[#152F60]/90 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={beforeRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => readFileAsUrl(e.target.files?.[0], setCustomBeforeUrl)}
            />
            <input
              ref={afterRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => readFileAsUrl(e.target.files?.[0], setCustomAfterUrl)}
            />

            <button
              type="button"
              onClick={() => beforeRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-emerald-500/35 bg-emerald-950/20 hover:bg-emerald-950/40 text-xs font-medium text-emerald-200 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{customBeforeUrl ? 'Before Image Loaded' : 'Upload Before Image'}</span>
            </button>

            <button
              type="button"
              onClick={() => afterRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-500/35 bg-rose-950/20 hover:bg-rose-950/40 text-xs font-medium text-rose-200 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{customAfterUrl ? 'After Image Loaded' : 'Upload After Image'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowChangedOverlay((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                showChangedOverlay
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{showChangedOverlay ? 'Changed Regions: ON' : 'Changed Regions: OFF'}</span>
            </button>
          </div>

          {!hasTemporalPair && (
            <div className="flex items-center gap-2 text-xs text-amber-200 bg-amber-950/30 border border-amber-500/35 rounded-lg px-3.5 py-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Temporal comparison unavailable: only one image timestamp is loaded. Upload both a
                Before and After image above to enable change detection.
              </span>
            </div>
          )}
        </div>

        {/* Continuous Timeline Scrubber + Disaster Evolution View Strip */}
        <div className="rounded-xl border border-slate-800 bg-[#152F60]/90 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-cyan-300 font-semibold">{phaseLabel}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-300">{activePoint.timeLabel}</span>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Disaster Evolution Position: {timelineProgress}%
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={timelineProgress}
            onChange={(e) => {
              setIsPlaying(false);
              onChangeProgress(Number(e.target.value));
            }}
            aria-label="Disaster intelligence timeline slider"
            className="w-full resq-slider"
          />

          {/* Disaster Evolution View Cards */}
          <div className="space-y-2">
            <p className="text-xs font-mono text-slate-400">
              Disaster Evolution View — Temporal Progression Stages
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {scenario.timelineCurve.map((pt, idx) => {
                const isActive = Math.abs(pt.progress - timelineProgress) <= 18;
                const stageImg = idx === 0 ? effectiveBeforeUrl : effectiveAfterUrl;
                return (
                  <button
                    key={pt.timeLabel}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      onChangeProgress(pt.progress);
                    }}
                    className={`text-left rounded-lg border overflow-hidden transition-colors cursor-pointer ${
                      isActive
                        ? 'border-cyan-400/60 bg-cyan-500/10'
                        : 'border-slate-800/90 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="relative h-20 w-full overflow-hidden bg-slate-950">
                      <img
                        src={stageImg}
                        alt={pt.timeLabel}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${
                          idx === 1
                            ? 'brightness-90 saturate-125'
                            : idx >= 2
                            ? 'contrast-110'
                            : ''
                        }`}
                      />
                      <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-slate-950/85 text-[10px] font-mono text-cyan-200">
                        {pt.timeLabel}
                      </span>
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-rose-300">Impact {pt.affectedAreaPct}%</span>
                        <span className="text-emerald-300">Roads {pt.roadAccessPct}%</span>
                      </div>
                      <p className="text-xs text-slate-300 line-clamp-2">{pt.summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Split Curtain Visual Comparator + Change Highlight & Trajectory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Before / During Satellite Split Curtain with Changed Region Highlights */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#152F60] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 text-xs font-mono">
              <span className="text-slate-200 flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" />
                <span>Interactive Before / After Curtain &amp; Change Highlights</span>
              </span>
              <span className="text-slate-400 tabular-nums">Split: {curtainPos}%</span>
            </div>

            <div className="relative aspect-video w-full overflow-hidden bg-slate-950 select-none">
              <img
                src={effectiveAfterUrl}
                alt={`${scenario.title} post-impact`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Highlight Changed Flooded Regions & Newly Damaged Buildings */}
              {showChangedOverlay && hasTemporalPair && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {scenario.affectedRegions.map((reg) => (
                    <polygon
                      key={`chg-${reg.id}`}
                      points={reg.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="rgba(244, 63, 94, 0.20)"
                      stroke="#fb7185"
                      strokeWidth="0.6"
                      strokeDasharray="1.4 0.8"
                    />
                  ))}
                  {newlyDamagedBuildings.map((b) => (
                    <circle
                      key={`chgb-${b.id}`}
                      cx={b.x}
                      cy={b.y}
                      r="2.4"
                      fill="rgba(245, 158, 11, 0.45)"
                      stroke="#fbbf24"
                      strokeWidth="0.6"
                    />
                  ))}
                </svg>
              )}

              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - curtainPos}% 0 0)` }}
              >
                <img
                  src={effectiveBeforeUrl}
                  alt={`${scenario.title} pre-disaster baseline`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-slate-950/85 border border-emerald-400/50 text-[11px] font-mono text-emerald-300">
                  BEFORE DISASTER
                </span>
              </div>

              <span className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded bg-slate-950/85 border border-rose-400/50 text-[11px] font-mono text-rose-300">
                AFTER / IMPACT
              </span>

              <div
                className="absolute inset-y-0 w-0.5 bg-cyan-300 pointer-events-none z-10"
                style={{ left: `${curtainPos}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950 border-2 border-cyan-300 flex items-center justify-center text-cyan-200 text-xs font-mono shadow-lg">
                  ↔
                </div>
              </div>

              <input
                type="range"
                min={5}
                max={95}
                value={curtainPos}
                onChange={(e) => setCurtainPos(Number(e.target.value))}
                aria-label="Drag to compare before and after satellite imagery"
                className="absolute inset-0 z-20 w-full h-full opacity-0 cursor-ew-resize"
              />
            </div>
          </div>

          {/* Change Summary + Temporal Impact Trajectory SVG Chart */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#152F60] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-cyan-300">Detected Change &amp; Trajectory</p>
              <h3 className="text-base font-semibold text-white">
                Flood Expansion &amp; Newly Damaged Structures
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Changed Hazard Regions</span>
                <span className="font-mono text-lg font-bold text-rose-300 tabular-nums">
                  {hasTemporalPair ? scenario.affectedRegions.length : 'N/A'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Newly Damaged Buildings</span>
                <span className="font-mono text-lg font-bold text-amber-300 tabular-nums">
                  {hasTemporalPair ? newlyDamagedBuildings.length : 'N/A'}
                </span>
              </div>
            </div>

            <div className="relative w-full aspect-[16/9] bg-indigo-950/65 rounded-lg border border-slate-800/80 p-3">
              <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
                {[14, 39, 63, 88].map((y) => (
                  <line
                    key={y}
                    x1="6"
                    y1={y}
                    x2="94"
                    y2={y}
                    stroke="#1e293b"
                    strokeWidth="0.4"
                  />
                ))}

                <polyline
                  points={chartPoints('affectedAreaPct')}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={chartPoints('roadAccessPct')}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={chartPoints('evacuatedPct')}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.6"
                  strokeDasharray="2.2 1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <line
                  x1={scrubberX}
                  y1="8"
                  x2={scrubberX}
                  y2="92"
                  stroke="#38bdf8"
                  strokeWidth="0.8"
                  strokeDasharray="1.5 1.2"
                />
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs border-t border-slate-800 pt-3">
              <div>
                <span className="text-rose-300 font-mono block">Hazard Extent</span>
                <span className="font-mono text-lg font-semibold text-white tabular-nums">
                  {activePoint.affectedAreaPct}%
                </span>
              </div>
              <div>
                <span className="text-emerald-300 font-mono block">Road Access</span>
                <span className="font-mono text-lg font-semibold text-white tabular-nums">
                  {activePoint.roadAccessPct}%
                </span>
              </div>
              <div>
                <span className="text-cyan-300 font-mono block">Evacuated</span>
                <span className="font-mono text-lg font-semibold text-white tabular-nums">
                  {activePoint.evacuatedPct}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
