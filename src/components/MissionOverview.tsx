import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Car,
  CheckCircle2,
  Compass,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';

interface MissionOverviewProps {
  scenario: DisasterScenario;
  analysisProgressPct: number;
  pulseKey?: number;
}

function useAnimatedNumber(target: number, decimals = 0, pulseKey = 0): string {
  const [display, setDisplay] = useState<number>(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(target);
      return;
    }

    const startVal = 0;
    const duration = 650;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(startVal + (target - startVal) * eased);
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, pulseKey]);

  return decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();
}

export const MissionOverview: React.FC<MissionOverviewProps> = ({
  scenario,
  analysisProgressPct,
  pulseKey = 0,
}) => {
  const areaText = useAnimatedNumber(scenario.kpis.affectedAreaSqKm, 1, pulseKey);
  const buildingsText = useAnimatedNumber(scenario.kpis.damagedStructures, 0, pulseKey);
  const vehiclesText = useAnimatedNumber(scenario.kpis.detectedVehicles, 0, pulseKey);
  const peopleText = useAnimatedNumber(scenario.kpis.detectedPersonsAtRisk, 0, pulseKey);
  const zonesText = useAnimatedNumber(scenario.kpis.criticalZones, 0, pulseKey);
  const progressText = useAnimatedNumber(analysisProgressPct, 0, pulseKey);

  const provenanceLabel =
    scenario.provenance === 'live_gemini_ai'
      ? 'Live Gemini Vision AI Inference'
      : 'Calibrated Demo Scenario Dataset';

  return (
    <section
      id="mission-overview"
      className="scroll-mt-20 border-b border-sky-400/20 bg-gradient-to-r from-[#0F2A52] via-[#13295C] to-[#192359] py-10 lg:py-12"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-6">
        {/* Scenario Identity & Provenance Strip */}
        <div className="rounded-xl border border-sky-400/30 bg-[#152E64]/85 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg shadow-sky-950/30">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-cyan-300 font-semibold">Mission Overview</span>
              <span aria-hidden="true" className="text-sky-400/50">·</span>
              <span
                className={
                  scenario.provenance === 'live_gemini_ai'
                    ? 'text-emerald-300 font-semibold'
                    : 'text-amber-300 font-semibold'
                }
              >
                Data Source: {provenanceLabel}
              </span>
              <span aria-hidden="true" className="text-sky-400/50">·</span>
              <span className="text-sky-200/80">{scenario.capturedAt}</span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {scenario.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-sky-100/90 pt-0.5">
              <span>
                Disaster Type:{' '}
                <strong className="font-semibold text-white">{scenario.disasterType}</strong>
              </span>
              <span aria-hidden="true" className="text-sky-400/40">|</span>
              <span>
                Mission Status:{' '}
                <strong className="font-semibold text-cyan-300">
                  {scenario.missionStatusLabel}
                </strong>
              </span>
              <span aria-hidden="true" className="text-sky-400/40">|</span>
              <span>
                Georeference:{' '}
                <strong
                  className={
                    scenario.hasGeoreference
                      ? 'font-mono text-emerald-300'
                      : 'font-mono text-amber-300'
                  }
                >
                  {scenario.hasGeoreference && scenario.centerCoords
                    ? `${scenario.centerCoords.lat.toFixed(4)}°N, ${scenario.centerCoords.lon.toFixed(4)}°E`
                    : 'Pixel Space Only (No GNSS Embedded)'}
                </strong>
              </span>
            </div>
          </div>

          {/* Analysis Progress Meter */}
          <div className="lg:w-72 shrink-0 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-sky-200 flex items-center gap-1.5">
                {analysisProgressPct >= 100 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Activity className="w-3.5 h-3.5 text-cyan-300" />
                )}
                <span>Analysis Progress</span>
              </span>
              <span className="text-cyan-300 font-semibold tabular-nums">{progressText}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-indigo-950/80 border border-sky-400/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, analysisProgressPct))}%` }}
              />
            </div>
            <p className="text-[11px] font-mono text-sky-200/80">
              {scenario.sourcePlatform}
            </p>
          </div>
        </div>

        {/* 6 Color-Coded Animated KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <div className="rounded-xl border border-cyan-400/45 bg-gradient-to-br from-cyan-600/30 to-teal-700/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-cyan-100">
              <span>Total Affected Area</span>
              <Compass className="w-4 h-4 text-cyan-300 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {areaText} <span className="text-xs font-normal text-cyan-200">km²</span>
            </p>
            <p className="text-[11px] text-cyan-200/80">Hazard footprint</p>
          </div>

          <div className="rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-600/30 to-orange-700/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-amber-100">
              <span>Detected Buildings</span>
              <Building2 className="w-4 h-4 text-amber-300 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-bold text-amber-200 tabular-nums">
              {buildingsText}
            </p>
            <p className="text-[11px] text-amber-200/80">Damaged / affected</p>
          </div>

          <div className="rounded-xl border border-blue-400/45 bg-gradient-to-br from-blue-600/35 to-indigo-700/35 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-blue-100">
              <span>Detected Vehicles</span>
              <Car className="w-4 h-4 text-blue-300 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-bold text-blue-200 tabular-nums">
              {vehiclesText}
            </p>
            <p className="text-[11px] text-blue-200/80">Trapped or staged</p>
          </div>

          <div className="rounded-xl border border-rose-400/45 bg-gradient-to-br from-rose-600/35 to-pink-700/35 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-rose-100">
              <span>Detected People</span>
              <Users className="w-4 h-4 text-rose-300 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-bold text-rose-200 tabular-nums">
              {peopleText}
            </p>
            <p className="text-[11px] text-rose-200/80">Estimated at risk</p>
          </div>

          <div className="rounded-xl border border-violet-400/45 bg-gradient-to-br from-violet-600/35 to-purple-700/35 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-violet-100">
              <span>Critical Zones</span>
              <AlertTriangle className="w-4 h-4 text-violet-300 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {zonesText}
            </p>
            <p className="text-[11px] text-violet-200/80">Priority rescue sectors</p>
          </div>

          <div className="rounded-xl border border-emerald-400/45 bg-gradient-to-br from-emerald-600/30 to-green-700/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-emerald-100">
              <span>Road Accessibility</span>
              <ShieldAlert className="w-4 h-4 text-emerald-300 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-bold text-emerald-200 tabular-nums">
              {scenario.kpis.accessibleRoadPct}
              <span className="text-sm font-normal text-emerald-100/80">%</span>
            </p>
            <p className="text-[11px] text-emerald-200/80">Corridors passable</p>
          </div>
        </div>
      </div>
    </section>
  );
};
