import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertCircle, Cpu, Server } from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';
import { computeResqPriorityIndex } from '../utils/exports';

interface AnalyticsAndTelemetryProps {
  scenario: DisasterScenario;
}

interface CapabilitiesPayload {
  aiInference: {
    geminiVisionConfigured: boolean;
    model: string;
    pythonYoloOpencvWorkerConfigured: boolean;
    pythonBlueprintPath: string;
  };
  integrationEndpoints: Array<{
    id: string;
    method: string;
    path: string;
    description: string;
  }>;
  limitations: string[];
}

export const AnalyticsAndTelemetry: React.FC<AnalyticsAndTelemetryProps> = ({ scenario }) => {
  const [capabilities, setCapabilities] = useState<CapabilitiesPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CapabilitiesPayload | null) => {
        if (active && data) setCapabilities(data);
      })
      .catch(() => {
        // Fallback handled silently without exposing internal errors
      });
    return () => {
      active = false;
    };
  }, []);

  const priorityData = computeResqPriorityIndex(scenario).map((p) => ({
    name: p.title.length > 18 ? `${p.title.slice(0, 16)}…` : p.title,
    score: p.score,
    damage: p.factors.damageSeverity,
    people: p.factors.peopleAffected,
    roadGap: p.factors.roadInaccessibility,
  }));

  return (
    <section
      id="analytics-architecture"
      className="scroll-mt-20 border-t border-indigo-400/25 bg-gradient-to-b from-[#152154] to-[#112554] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Activity className="w-4 h-4 shrink-0" />
              <span>Recharts Disaster Analytics &amp; Modular API Architecture</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Impact Curves, Priority Breakdown &amp; System Transparency
            </h2>
            <p className="text-sm text-sky-100/80">
              Quantitative charts derived from active scenario telemetry alongside live REST API
              integration endpoints and explicit system limitations.
            </p>
          </div>
          <p className="text-xs font-mono text-sky-200">
            Data Source:{' '}
            <span className="text-cyan-300">
              {scenario.provenance === 'live_gemini_ai'
                ? 'Live Gemini Vision Analysis'
                : 'Simulated Demo Scenario Telemetry'}
            </span>
          </p>
        </div>

        {/* Two Interactive Recharts Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 1: Temporal Impact vs Evacuation */}
          <div className="lg:col-span-6 rounded-xl border border-cyan-400/30 bg-[#172B60]/90 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-sky-400/20 pb-3">
              <div>
                <p className="text-xs font-mono text-cyan-300">Temporal Progression Curve</p>
                <h3 className="text-base font-semibold text-white">
                  Affected Area vs. Road Passability &amp; Evacuation (%)
                </h3>
              </div>
              <span className="text-xs font-mono text-sky-200 tabular-nums">
                {scenario.timelineCurve.length} checkpoints
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={scenario.timelineCurve}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(125,211,252,0.16)" />
                  <XAxis
                    dataKey="timeLabel"
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    stroke="#38bdf8"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    stroke="#38bdf8"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#132659',
                      borderColor: 'rgba(34,211,238,0.45)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    type="monotone"
                    dataKey="affectedAreaPct"
                    name="Affected Area %"
                    stroke="#fb7185"
                    fill="rgba(244,63,94,0.30)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="roadAccessPct"
                    name="Road Access %"
                    stroke="#22d3ee"
                    fill="rgba(34,211,238,0.22)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="evacuatedPct"
                    name="Evacuated %"
                    stroke="#34d399"
                    fill="rgba(16,185,129,0.22)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: ResQ Priority Factors by Zone */}
          <div className="lg:col-span-6 rounded-xl border border-amber-400/30 bg-[#172B60]/90 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-sky-400/20 pb-3">
              <div>
                <p className="text-xs font-mono text-amber-300">Priority Factor Decomposition</p>
                <h3 className="text-base font-semibold text-white">
                  Rescue Zone Score vs. Severity &amp; Access Risk
                </h3>
              </div>
              <span className="text-xs font-mono text-sky-200 tabular-nums">
                {priorityData.length} zones
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={priorityData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(125,211,252,0.16)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    stroke="#38bdf8"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    stroke="#38bdf8"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#132659',
                      borderColor: 'rgba(245,158,11,0.45)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="score" name="Priority Score" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="damage" name="Damage Factor" fill="#fbbf24" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="roadGap" name="Road Blockage" fill="#fb7185" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Modular API Integration Points & Limitations Disclosure */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-indigo-400/30 bg-[#172B60]/90 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-sky-400/20 pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-300" />
                <h3 className="text-base font-semibold text-white">
                  Modular API Integration Endpoints
                </h3>
              </div>
              <span className="text-xs font-mono text-emerald-300">
                {capabilities?.aiInference.geminiVisionConfigured
                  ? 'Gemini Vision API Ready'
                  : 'Express Gateway Active'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {(
                capabilities?.integrationEndpoints ?? [
                  { id: 'upload', method: 'POST', path: '/api/upload', description: 'Image & telemetry ingestion' },
                  { id: 'detect', method: 'POST', path: '/api/detect-objects', description: 'Object detection (YOLO / Gemini)' },
                  { id: 'georeference', method: 'POST', path: '/api/georeference', description: 'GNSS + camera intrinsics projection' },
                  { id: 'damage', method: 'POST', path: '/api/damage-assessment', description: 'Damage & Priority scoring' },
                  { id: 'agents', method: 'POST', path: '/api/agent-orchestrate', description: '5-Agent collaboration' },
                  { id: 'report', method: 'POST', path: '/api/report-generate', description: 'Assessment dossier export' },
                ]
              ).map((ep) => (
                <div
                  key={ep.id}
                  className="rounded-lg border border-sky-400/25 bg-indigo-950/55 px-3 py-2.5 flex items-start justify-between gap-2"
                >
                  <div>
                    <span className="font-mono text-cyan-300 font-semibold">{ep.path}</span>
                    <p className="text-sky-100/75 mt-0.5">{ep.description}</p>
                  </div>
                  <span className="font-mono text-[10px] text-emerald-200 border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 rounded">
                    {ep.method}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-amber-400/35 bg-gradient-to-br from-[#1B2B60] to-[#272255] p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-amber-300/20 pb-3">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <h3 className="text-base font-semibold text-white">
                System Limitations &amp; Python Worker Blueprint
              </h3>
            </div>

            <ul className="space-y-2 text-xs text-sky-100/90 leading-relaxed">
              {(
                capabilities?.limitations ?? [
                  'Preloaded demo scenarios use clearly marked simulated datasets rather than live satellite feeds.',
                  'Images without embedded EXIF GNSS tags remain in pixel space; GPS coordinates are never fabricated.',
                  'Optional Python FastAPI + YOLOv8 + OpenCV worker is provided in backend/main.py for dedicated GPU inference.',
                ]
              ).map((note, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-amber-300 mt-0.5">0{idx + 1}.</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>

            <div className="rounded-lg border border-sky-400/25 bg-indigo-950/60 p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-sky-100">
                <Cpu className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Optional Worker: FastAPI + YOLOv8 + OpenCV</span>
              </div>
              <span className="font-mono text-cyan-300">
                {capabilities?.aiInference.pythonYoloOpencvWorkerConfigured
                  ? 'Connected'
                  : 'backend/main.py'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
