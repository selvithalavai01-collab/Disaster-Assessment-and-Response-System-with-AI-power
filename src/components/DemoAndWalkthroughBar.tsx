import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';

interface DemoAndWalkthroughBarProps {
  scenarios: DisasterScenario[];
  activeScenario: DisasterScenario;
  onSelectScenario: (id: string) => void;
  onLaunchDemo: (id?: string) => void;
  onJumpToSection: (sectionId: string) => void;
  commandBanner?: string | null;
}

interface JourneyStep {
  stepNumber: number;
  title: string;
  targetId: string;
  summary: string;
}

const JUDGE_JOURNEY_STEPS: JourneyStep[] = [
  {
    stepNumber: 1,
    title: 'Landing Page',
    targetId: 'top',
    summary: 'Review the RESQVERSE AI mission brief and core disaster intelligence capabilities.',
  },
  {
    stepNumber: 2,
    title: 'Launch Disaster Command',
    targetId: 'mission-overview',
    summary: 'Inspect Mission Overview KPIs, affected area, vehicles, and persons at risk.',
  },
  {
    stepNumber: 3,
    title: 'Select Demo Scenario or Upload Images',
    targetId: 'demo-command-bar',
    summary: 'Switch between Urban Flood, Earthquake, and Cyclone simulated scenarios or upload your own.',
  },
  {
    stepNumber: 4,
    title: 'Run AI Analysis',
    targetId: 'image-video-analysis',
    summary: 'Execute the 6-stage pipeline with EXIF GNSS extraction and Gemini Vision inference.',
  },
  {
    stepNumber: 5,
    title: 'View Detection Results',
    targetId: 'image-video-analysis',
    summary: 'Inspect bounding boxes, confidence scores, object classes, and toggle detection overlays.',
  },
  {
    stepNumber: 6,
    title: 'Explore Disaster Digital Twin',
    targetId: 'digital-twin',
    summary: 'Toggle 6 spatial layers on the interactive Twin and Leaflet + OpenStreetMap view.',
  },
  {
    stepNumber: 7,
    title: 'Review Agent Collaboration',
    targetId: 'ai-agents',
    summary: 'Trace how 5 specialized AI agents pass evidence from Vision to Emergency Planning.',
  },
  {
    stepNumber: 8,
    title: 'Generate Emergency Action Plan',
    targetId: 'mission-planner',
    summary: 'Prioritize P1–P3 dispatch units and ask Agent 5 tactical routing questions.',
  },
  {
    stepNumber: 9,
    title: 'Download Disaster Assessment Report',
    targetId: 'download-link-bar',
    summary: 'Export PDF reports, GeoJSON, CSV, JSON, Map PNGs, or Action Plans in one click.',
  },
];

export const DemoAndWalkthroughBar: React.FC<DemoAndWalkthroughBarProps> = ({
  scenarios,
  activeScenario,
  onSelectScenario,
  onLaunchDemo,
  onJumpToSection,
  commandBanner,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [showWalkthrough, setShowWalkthrough] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [scenarioNotice, setScenarioNotice] = useState<string | null>(null);

  const demoScenarios = scenarios.filter((s) => s.provenance === 'demo_dataset');
  const currentStep = JUDGE_JOURNEY_STEPS[stepIndex];

  const handleStepSelect = (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(JUDGE_JOURNEY_STEPS.length - 1, nextIdx));
    setStepIndex(bounded);
    onJumpToSection(JUDGE_JOURNEY_STEPS[bounded].targetId);
  };

  const demoCardPalette = [
    {
      active: 'border-cyan-300 bg-gradient-to-br from-cyan-600/35 to-sky-700/35 shadow-lg shadow-cyan-500/15',
      idle: 'border-cyan-500/30 bg-cyan-950/35 hover:border-cyan-300/70',
      tag: 'text-cyan-300',
    },
    {
      active: 'border-amber-300 bg-gradient-to-br from-amber-600/35 to-orange-700/35 shadow-lg shadow-amber-500/15',
      idle: 'border-amber-500/30 bg-amber-950/30 hover:border-amber-300/70',
      tag: 'text-amber-300',
    },
    {
      active: 'border-violet-300 bg-gradient-to-br from-violet-600/35 to-indigo-700/35 shadow-lg shadow-violet-500/15',
      idle: 'border-violet-500/30 bg-violet-950/30 hover:border-violet-300/70',
      tag: 'text-violet-300',
    },
  ];

  return (
    <section
      id="demo-command-bar"
      className="relative z-10 scroll-mt-20 border-b border-indigo-400/25 bg-gradient-to-r from-[#112250] via-[#16275B] to-[#102956]"
      aria-label="Demo Mode and Guided Walkthrough"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-6 lg:px-10 space-y-5">
        {commandBanner && (
          <div className="rounded-xl border border-emerald-400/50 bg-emerald-950/45 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-100">
            <span className="font-mono font-semibold text-emerald-300">{commandBanner}</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onJumpToSection('image-video-analysis')}
                className="px-2.5 py-1 rounded bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 cursor-pointer"
              >
                Run AI Analysis →
              </button>
              <button
                type="button"
                onClick={() => onJumpToSection('mission-planner')}
                className="px-2.5 py-1 rounded border border-emerald-400/50 bg-emerald-500/20 text-emerald-100 font-semibold hover:bg-emerald-500/30 cursor-pointer"
              >
                Mission Planner →
              </button>
            </div>
          </div>
        )}
        {/* Top Row: Tagline + Provenance + Launch Demo + 3 Scenario Switchers */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 1, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-xl border border-sky-400/30 bg-[#152B62]/85 p-4 sm:p-5 space-y-4 shadow-lg shadow-indigo-950/30"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span
                  className={
                    activeScenario.provenance === 'live_gemini_ai'
                      ? 'text-emerald-300 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  {activeScenario.provenance === 'live_gemini_ai'
                    ? 'LIVE GEMINI VISION ANALYSIS'
                    : 'SIMULATED DEMO MODE'}
                </span>
                <span className="text-sky-400/60" aria-hidden="true">
                  ·
                </span>
                <span className="text-cyan-200">
                  From Disaster Imagery to Life-Saving Intelligence.
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Interactive Judge Demo Scenarios
              </h2>
              <p className="text-xs text-sky-200/80">
                All preloaded scenarios contain clearly labeled simulated demo imagery, detections,
                markers, agent reasoning, and response recommendations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onLaunchDemo(demoScenarios[0]?.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 active:scale-[0.98] text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-md shadow-cyan-500/20"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Launch Demo</span>
              </button>

              <button
                type="button"
                onClick={() => onJumpToSection('image-video-analysis')}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-300" />
                <span>Upload Real Imagery</span>
              </button>

              <button
                type="button"
                onClick={() => setShowWalkthrough((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-indigo-400/40 bg-indigo-500/20 hover:bg-indigo-500/30 text-xs font-medium text-indigo-100 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-amber-300" />
                <span>{showWalkthrough ? 'Hide 9-Step Guide' : 'Show 9-Step Guide'}</span>
              </button>
            </div>
          </div>

          {/* 3 Color-Coded Demo Scenario Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {demoScenarios.map((item, idx) => {
              const isSelected = item.id === activeScenario.id;
              const palette = demoCardPalette[idx % demoCardPalette.length];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectScenario(item.id);
                    setScenarioNotice(
                      `Selected ${item.disasterType} (${item.sectorCode}) — Simulated scenario data loaded.`
                    );
                    onJumpToSection('digital-twin');
                  }}
                  className={`text-left rounded-lg border p-3.5 transition-all cursor-pointer ${
                    isSelected ? palette.active : palette.idle
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={palette.tag}>
                      DEMO 0{idx + 1} · SIMULATED DATA
                    </span>
                    <span className="text-sky-100/80 tabular-nums">
                      {item.kpis.detectedPersonsAtRisk} at risk
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white">{item.disasterType}</p>
                  <p className="mt-0.5 text-xs text-sky-100/75 line-clamp-1">{item.locationName}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-sky-100/85 tabular-nums">
                    <span>{item.kpis.affectedAreaSqKm} km² affected</span>
                    <span className={palette.tag}>
                      {isSelected ? 'Active Mission · View Twin →' : 'Load Scenario →'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {scenarioNotice && (
            <div className="rounded-lg border border-cyan-400/40 bg-cyan-950/35 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-cyan-200">{scenarioNotice}</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToSection('image-video-analysis')}
                  className="px-2.5 py-1 rounded bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 cursor-pointer"
                >
                  Run AI Analysis →
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToSection('mission-planner')}
                  className="px-2.5 py-1 rounded border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/20 font-semibold cursor-pointer"
                >
                  Generate Emergency Plan →
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Non-blocking 9-Step Judge Guided Walkthrough */}
        {showWalkthrough && (
          <div className="rounded-xl border border-violet-400/30 bg-[#172861]/85 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>30-Second Guided Mission Walkthrough</span>
                <span className="text-indigo-300/60" aria-hidden="true">
                  ·
                </span>
                <span className="text-cyan-200 tabular-nums">
                  Step {currentStep.stepNumber} of {JUDGE_JOURNEY_STEPS.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => handleStepSelect(stepIndex - 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-indigo-400/35 bg-indigo-950/60 text-xs text-sky-100 hover:border-cyan-300 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToSection(currentStep.targetId)}
                  className="px-3 py-1 rounded bg-cyan-400/20 border border-cyan-300/55 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/30 cursor-pointer"
                >
                  Jump to Step
                </button>
                <button
                  type="button"
                  disabled={stepIndex === JUDGE_JOURNEY_STEPS.length - 1}
                  onClick={() => handleStepSelect(stepIndex + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-indigo-400/35 bg-indigo-950/60 text-xs text-sky-100 hover:border-cyan-300 disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStepIndex(0)}
                  aria-label="Reset walkthrough to step 1"
                  className="p-1 rounded border border-indigo-400/35 text-sky-200 hover:text-cyan-300 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Stepper Progress Track */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
              {JUDGE_JOURNEY_STEPS.map((step, idx) => {
                const active = idx === stepIndex;
                const done = idx < stepIndex;
                return (
                  <button
                    key={step.stepNumber}
                    type="button"
                    onClick={() => handleStepSelect(idx)}
                    className={`text-left rounded-md px-2 py-1.5 border transition-colors cursor-pointer ${
                      active
                        ? 'border-cyan-300 bg-gradient-to-br from-cyan-500/35 to-blue-600/35 text-white'
                        : done
                        ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-100'
                        : 'border-indigo-400/25 bg-indigo-950/45 text-sky-200/80 hover:text-white hover:border-sky-300/45'
                    }`}
                  >
                    <span className="block font-mono text-[10px] tabular-nums opacity-85">
                      0{step.stepNumber}
                    </span>
                    <span className="block text-[11px] font-medium truncate">{step.title}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-sky-100">
              <span className="font-semibold text-amber-300">{currentStep.title}:</span>{' '}
              {currentStep.summary}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
