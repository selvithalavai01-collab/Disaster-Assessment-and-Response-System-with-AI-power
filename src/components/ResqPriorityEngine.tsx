import React, { useState } from 'react';
import { Gauge, Info, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';
import {
  computeResqPriorityIndex,
  DEFAULT_PRIORITY_WEIGHTS,
  type PriorityWeights,
} from '../utils/exports';

interface ResqPriorityEngineProps {
  scenario: DisasterScenario;
  onJumpToZoneMission: (zoneId: string) => void;
}

export const ResqPriorityEngine: React.FC<ResqPriorityEngineProps> = ({
  scenario,
  onJumpToZoneMission,
}) => {
  const [weights, setWeights] = useState<PriorityWeights>(DEFAULT_PRIORITY_WEIGHTS);
  const scoredZones = computeResqPriorityIndex(scenario, weights);

  const levelStyles = (level: 'Critical' | 'High' | 'Medium' | 'Low') => {
    switch (level) {
      case 'Critical':
        return 'border-rose-500/45 bg-rose-950/25 text-rose-300';
      case 'High':
        return 'border-amber-500/45 bg-amber-950/25 text-amber-300';
      case 'Medium':
        return 'border-cyan-500/40 bg-cyan-950/25 text-cyan-300';
      default:
        return 'border-emerald-500/40 bg-emerald-950/25 text-emerald-300';
    }
  };

  return (
    <section
      id="priority-engine"
      className="scroll-mt-20 border-t border-rose-400/25 bg-gradient-to-b from-[#1C2054] to-[#142556] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-8">
        {/* Header & Disclaimer */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-rose-300">
              <Gauge className="w-4 h-4 shrink-0" />
              <span>Damage Assessment &amp; Priority Engine · ResQ Priority Index</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Transparent ResQ Priority Index Scoring
            </h2>
            <p className="text-sm text-slate-400">
              Scores each affected zone from 0 to 100 across five transparent operational factors
              so emergency coordinators can inspect why every site is ranked Critical, High, Medium,
              or Low.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setWeights(DEFAULT_PRIORITY_WEIGHTS)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-medium text-slate-200 transition-colors cursor-pointer self-start lg:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
            <span>Reset Default Weights</span>
          </button>
        </div>

        {/* Formula Transparency Card + Non-Official Disclaimer */}
        <div className="rounded-xl border border-cyan-500/20 bg-[#192B63] p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-cyan-300">Visible Scoring Formula</p>
              <p className="font-mono text-xs sm:text-sm text-slate-100">
                ResQ Index = ({weights.damageSeverity}% × Damage Severity +{' '}
                {weights.peopleAffected}% × People Affected + {weights.roadInaccessibility}% × Road
                Inaccessibility + {weights.facilityProximity}% × Facility Distance +{' '}
                {weights.resourceGap}% × Resource Gap) ÷ Total Weight
              </p>
            </div>
            <div className="flex items-start gap-2 text-[11px] text-amber-200/90 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-2 shrink-0 max-w-sm">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Transparent demo priority heuristic for triage decision support — not an official
                government or NDMA/FEMA severity standard.
              </span>
            </div>
          </div>

          {/* Interactive Weight Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {(
              [
                ['damageSeverity', 'Damage Severity'],
                ['peopleAffected', 'People Affected'],
                ['roadInaccessibility', 'Road Inaccessibility'],
                ['facilityProximity', 'Facility Proximity Risk'],
                ['resourceGap', 'Resource Availability Gap'],
              ] as Array<[keyof PriorityWeights, string]>
            ).map(([key, label]) => (
              <label key={key} className="block space-y-1.5 text-xs">
                <span className="flex items-center justify-between text-slate-300">
                  <span>{label}</span>
                  <span className="font-mono text-cyan-300 tabular-nums">{weights[key]}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={weights[key]}
                  onChange={(e) =>
                    setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className="w-full resq-slider"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Scored Zones Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {scoredZones.map((item) => (
            <div
              key={item.zoneId}
              className="rounded-xl border border-slate-800 bg-[#192B63]/90 p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-mono font-semibold ${levelStyles(
                        item.level
                      )}`}
                    >
                      {item.level}
                    </span>
                    <h3 className="mt-2.5 text-base font-semibold text-white">{item.title}</h3>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">{item.coordinates}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono text-3xl font-bold text-white tabular-nums">
                      {item.score}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">/ 100 Index</p>
                  </div>
                </div>

                {/* Human-readable explanation */}
                <p className="text-xs text-slate-200 leading-relaxed bg-indigo-950/65 rounded-lg border border-slate-800 p-3">
                  {item.explanation}
                </p>

                {/* Factor Breakdown Bars */}
                <div className="space-y-2 text-[11px]">
                  <div className="flex items-center justify-between text-slate-400 font-mono">
                    <span className="flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3 h-3 text-cyan-400" />
                      <span>Factor Breakdown</span>
                    </span>
                    <span>0–100 scale</span>
                  </div>
                  {(
                    [
                      ['Damage Severity', item.factors.damageSeverity, 'bg-rose-400'],
                      ['People Affected', item.factors.peopleAffected, 'bg-amber-400'],
                      ['Road Inaccessibility', item.factors.roadInaccessibility, 'bg-cyan-400'],
                      ['Facility Distance', item.factors.facilityProximity, 'bg-blue-400'],
                      ['Resource Gap', item.factors.resourceGap, 'bg-slate-400'],
                    ] as Array<[string, number, string]>
                  ).map(([fname, fval, barClass]) => (
                    <div key={fname} className="space-y-1">
                      <div className="flex justify-between text-slate-300">
                        <span>{fname}</span>
                        <span className="font-mono tabular-nums">{fval}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barClass}`}
                          style={{ width: `${fval}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onJumpToZoneMission(item.zoneId)}
                className="w-full py-2.5 px-3 rounded-lg border border-cyan-400/35 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
              >
                Review Dispatch Plan for Zone
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
