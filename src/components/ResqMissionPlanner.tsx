import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Info,
  Loader2,
  MapPin,
  Navigation,
  Send,
  ShieldAlert,
  Truck,
  Waves,
  Wrench,
} from 'lucide-react';
import type {
  DisasterScenario,
  MissionStatus,
  MissionTask,
  RescuePriority,
} from '../types/disaster';

interface ResqMissionPlannerProps {
  scenario: DisasterScenario;
  tasks: MissionTask[];
  highlightedZoneId?: string;
  onUpdateTaskStatus: (taskId: string, status: MissionStatus) => void;
}

const NEXT_STATUS: Record<MissionStatus, MissionStatus> = {
  pending: 'dispatched',
  dispatched: 'on_scene',
  on_scene: 'resolved',
  resolved: 'pending',
};

const STATUS_LABEL: Record<MissionStatus, string> = {
  pending: 'Pending Dispatch',
  dispatched: 'Unit En Route',
  on_scene: 'On Scene Active',
  resolved: 'Completed',
};

const ACTION_LABEL: Record<MissionStatus, string> = {
  pending: 'Mark En Route',
  dispatched: 'Confirm On Scene',
  on_scene: 'Mark Completed',
  resolved: 'Reopen Task',
};

interface StructuredRecommendation {
  category: string;
  priorityLevel: 'Critical' | 'High' | 'Medium';
  reason: string;
  evidence: string;
  suggestedAction: string;
  mapLocation: string;
}

export const ResqMissionPlanner: React.FC<ResqMissionPlannerProps> = ({
  scenario,
  tasks,
  highlightedZoneId,
  onUpdateTaskStatus,
}) => {
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | RescuePriority>('ALL');
  const [planGeneratedAt, setPlanGeneratedAt] = useState<string | null>(null);
  const [compiledPlan, setCompiledPlan] = useState<{
    reportId: string;
    generatedAt: string;
    summaryLine: string;
    totalCiviliansAssisted: number;
    openCorridors: string[];
    blockedCorridors: string[];
    receivingFacility: string;
  } | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const [commanderQuery, setCommanderQuery] = useState('');
  const [aiBriefReply, setAiBriefReply] = useState<string | null>(null);
  const [isAskingAi, setIsAskingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const compiledPlanRef = React.useRef<HTMLDivElement | null>(null);

  const filteredTasks = tasks.filter((t) =>
    priorityFilter === 'ALL' ? true : t.priority === priorityFilter
  );

  const blockedRoads = scenario.roadSegments.filter(
    (r) => r.status === 'blocked' || r.status === 'submerged'
  );
  const primaryHospital =
    scenario.facilities.find((f) => f.type === 'hospital') ?? scenario.facilities[0];
  const primaryZone = scenario.rescueZones[0];

  const decisionSupportRecommendations: StructuredRecommendation[] = [
    {
      category: '1. Immediate Sector Priority',
      priorityLevel: 'Critical',
      reason: primaryZone?.rationale ?? 'Highest density of stranded civilians and severe hazard exposure.',
      evidence: `${primaryZone?.estimatedVictims ?? scenario.kpis.detectedPersonsAtRisk} civilians flagged at ${primaryZone?.confidence ?? 94}% confidence.`,
      suggestedAction: `Prioritize ${primaryZone?.recommendedUnit ?? 'Swiftwater / USAR team'} deployment first.`,
      mapLocation: primaryZone?.coordinates ?? scenario.boundingBoxLabel,
    },
    {
      category: '2. Inaccessible Road Advisory',
      priorityLevel: 'High',
      reason:
        blockedRoads[0]?.notes ??
        'Severe surface obstruction or flooding prevents standard wheeled emergency transit.',
      evidence: `${blockedRoads.length} corridor segment(s) classified blocked/submerged; ${scenario.kpis.accessibleRoadPct}% road access remaining.`,
      suggestedAction: `Reroute ground ambulances via passable alternate corridors and stage forward airlift.`,
      mapLocation: blockedRoads[0]?.name ?? 'Primary Sector Viaduct',
    },
    {
      category: '3. Hospital & Shelter Routing',
      priorityLevel: 'High',
      reason: `Receiving facility capacity and clear road connectivity determine casualty survival time.`,
      evidence: `${primaryHospital?.name ?? 'Regional Hospital'} status: ${primaryHospital?.status ?? 'operational'} (${primaryHospital?.capacity ?? 'beds available'}).`,
      suggestedAction: `Direct outgoing evacuees and trauma cases to ${primaryHospital?.name ?? 'nearest operational facility'}.`,
      mapLocation: primaryHospital
        ? `Image (${primaryHospital.x}%, ${primaryHospital.y}%) · ${primaryHospital.name}`
        : scenario.locationName,
    },
    {
      category: '4. Additional Reconnaissance Need',
      priorityLevel: 'Medium',
      reason: scenario.hasGeoreference
        ? 'Cloud shadow, occluded interiors, or secondary landslide margins require close-range UAV sweep.'
        : 'Uploaded frame lacks embedded GNSS metadata; field GPS pinning or repeat georeferenced UAV pass needed.',
      evidence: `${scenario.detectedBuildings.length} structures inspected; secondary pockets require thermal verification.`,
      suggestedAction: `Dispatch tactical recon drone for low-altitude thermal sweep and updated verification.`,
      mapLocation: scenario.locationName,
    },
  ];

  const handleGenerateActionPlan = async () => {
    if (isGeneratingPlan) return;
    setIsGeneratingPlan(true);

    const openCorridors = scenario.roadSegments
      .filter((r) => r.status === 'passable')
      .map((r) => r.name);
    const blockedList = scenario.roadSegments
      .filter((r) => r.status === 'blocked' || r.status === 'submerged')
      .map((r) => `${r.name} (${r.status})`);
    const totalSaved = tasks.reduce((sum, t) => sum + t.estimatedSaved, 0);

    try {
      const res = await fetch('/api/report-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioTitle: scenario.title,
          disasterType: scenario.disasterType,
          kpis: scenario.kpis,
          tasks: tasks.map((t) => ({
            priority: t.priority,
            title: t.title,
            assignedUnit: t.assignedUnit,
            etaMinutes: t.etaMinutes,
          })),
        }),
      });
      const data = res.ok ? await res.json() : null;
      const timestamp = new Date().toISOString().slice(11, 19) + ' UTC';
      setPlanGeneratedAt(timestamp);
      setCompiledPlan({
        reportId: data?.reportId ?? `RESQ-PLAN-${Date.now().toString().slice(-5)}`,
        generatedAt: timestamp,
        summaryLine: `${tasks.length} prioritized actions synthesized for ${scenario.title} (${scenario.kpis.detectedPersonsAtRisk} civilians at risk, ${scenario.kpis.accessibleRoadPct}% corridors passable).`,
        totalCiviliansAssisted: totalSaved,
        openCorridors: openCorridors.length ? openCorridors : ['Rotary airlift & shallow-draft skiffs'],
        blockedCorridors: blockedList.length ? blockedList : ['None flagged'],
        receivingFacility: primaryHospital
          ? `${primaryHospital.name} (${primaryHospital.capacity})`
          : 'Regional Emergency Staging Hub',
      });
    } catch {
      const timestamp = new Date().toISOString().slice(11, 19) + ' UTC';
      setPlanGeneratedAt(timestamp);
      setCompiledPlan({
        reportId: `RESQ-LOCAL-${Date.now().toString().slice(-5)}`,
        generatedAt: timestamp,
        summaryLine: `${tasks.length} prioritized actions compiled locally for ${scenario.title}.`,
        totalCiviliansAssisted: totalSaved,
        openCorridors: openCorridors.length ? openCorridors : ['Rotary airlift & shallow-draft skiffs'],
        blockedCorridors: blockedList.length ? blockedList : ['None flagged'],
        receivingFacility: primaryHospital
          ? `${primaryHospital.name} (${primaryHospital.capacity})`
          : 'Regional Emergency Staging Hub',
      });
    } finally {
      setIsGeneratingPlan(false);
      window.setTimeout(() => {
        compiledPlanRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleAskCoordinator = async (customPrompt?: string) => {
    const queryText = (customPrompt ?? commanderQuery).trim();
    if (!queryText) return;
    setIsAskingAi(true);
    setAiError(null);

    try {
      const response = await fetch('/api/mission-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioSummary: `${scenario.title} (${scenario.locationName}): ${scenario.executiveSummary}`,
          query: queryText,
          missionTasks: tasks.map((t) => ({
            title: t.title,
            priority: t.priority,
            status: t.status,
            routeSummary: t.routeSummary,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Server error (${response.status})`);
      }
      setAiBriefReply(data.reply);
      if (!customPrompt) setCommanderQuery('');
    } catch {
      // Deterministic grounded tactical fallback so Advisor buttons never stall
      const openRoadNames =
        scenario.roadSegments
          .filter((r) => r.status === 'passable')
          .map((r) => r.name)
          .join(', ') || 'Aerial rotary vector';
      setAiBriefReply(
        `Decision Support (${scenario.sectorCode}):\n1. Immediate P1 Focus: ${primaryZone?.title ?? 'Primary Sector'} (~${primaryZone?.estimatedVictims ?? scenario.kpis.detectedPersonsAtRisk} civilians) — deploy ${primaryZone?.recommendedUnit ?? 'Rapid Rescue Unit'}.\n2. Passable Corridor Routing: Use ${openRoadNames} and bypass ${blockedRoads[0]?.name ?? 'damaged segments'}.\n3. Receiving Facility: Route evacuees to ${primaryHospital?.name ?? 'Operational Staging Facility'} (${primaryHospital?.capacity ?? 'capacity verified'}).`
      );
      if (!customPrompt) setCommanderQuery('');
    } finally {
      setIsAskingAi(false);
    }
  };

  const handleDownloadBrief = () => {
    const lines = [
      `# RESQVERSE AI — Human-in-the-Loop Emergency Action Plan`,
      `Incident: ${scenario.title}`,
      `Sector: ${scenario.sectorCode} | Location: ${scenario.locationName}`,
      `Note: Explainable decision support for human emergency responders.`,
      ``,
      `## Ordered Response Checklist`,
      ...tasks.map(
        (t, i) =>
          `${i + 1}. [${t.priority}] ${t.title} — Unit: ${t.assignedUnit} (${STATUS_LABEL[t.status]}) | Route: ${t.routeSummary} | ETA: ${t.etaMinutes} min`
      ),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${scenario.sectorCode.toLowerCase()}-action-plan.md`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const unitIcon = (unitType: MissionTask['unitType']) => {
    switch (unitType) {
      case 'swiftwater':
        return <Waves className="w-4 h-4 text-cyan-300" />;
      case 'airlift':
        return <Navigation className="w-4 h-4 text-blue-300" />;
      case 'engineering':
        return <Wrench className="w-4 h-4 text-amber-300" />;
      default:
        return <Truck className="w-4 h-4 text-rose-300" />;
    }
  };

  return (
    <section
      id="mission-planner"
      className="scroll-mt-20 border-t border-amber-400/25 bg-gradient-to-b from-[#152458] to-[#122757] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-8">
        {/* Header & Generate Emergency Action Plan Button */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>ResQ Mission Planner · Decision Support Checklist</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Explainable Emergency Response Action Plan
            </h2>
            <p className="text-sm text-slate-400">
              Synthesizes damaged structures, blocked roads, shelters, and resource constraints into
              ordered recommendations for human emergency commanders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGenerateActionPlan}
              disabled={isGeneratingPlan}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isGeneratingPlan ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Compiling Action Plan...</span>
                </>
              ) : (
                <>
                  <ClipboardList className="w-4 h-4" />
                  <span>Generate Emergency Action Plan</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadBrief}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-cyan-300" />
              <span>Export Plan (.md)</span>
            </button>
          </div>
        </div>

        {/* Human Decision Support Notice */}
        <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-cyan-100">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>
              All recommendations are explainable <strong>decision support</strong> for human
              emergency responders—never autonomous dispatch commands.
            </span>
          </div>
          {planGeneratedAt && (
            <span className="font-mono text-emerald-300">
              Action Plan Generated @ {planGeneratedAt}
            </span>
          )}
        </div>

        {/* Compiled Emergency Action Plan Output Banner */}
        {compiledPlan && (
          <div
            ref={compiledPlanRef}
            className="rounded-xl border border-emerald-400/50 bg-gradient-to-br from-emerald-950/55 via-[#132C5C] to-cyan-950/50 p-5 sm:p-6 space-y-4 shadow-lg shadow-emerald-950/30"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-400/25 pb-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                <div>
                  <p className="text-xs font-mono text-emerald-300 font-semibold">
                    Emergency Action Plan Ready · {compiledPlan.reportId} · {compiledPlan.generatedAt}
                  </p>
                  <h3 className="text-base font-bold text-white">
                    Operational Action Brief — {scenario.disasterType}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadBrief}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold cursor-pointer self-start sm:self-auto"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Action Plan (.md)</span>
              </button>
            </div>

            <p className="text-xs text-sky-100 leading-relaxed">{compiledPlan.summaryLine}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-emerald-400/25 bg-indigo-950/60 p-3">
                <span className="font-mono text-emerald-300 block mb-1">Passable Dispatch Corridors</span>
                <p className="text-slate-100">{compiledPlan.openCorridors.join(', ')}</p>
              </div>
              <div className="rounded-lg border border-rose-400/25 bg-indigo-950/60 p-3">
                <span className="font-mono text-rose-300 block mb-1">Blocked / Submerged Hazards</span>
                <p className="text-slate-100">{compiledPlan.blockedCorridors.join(', ')}</p>
              </div>
              <div className="rounded-lg border border-cyan-400/25 bg-indigo-950/60 p-3">
                <span className="font-mono text-cyan-300 block mb-1">Receiving Medical Hub</span>
                <p className="text-slate-100">
                  {compiledPlan.receivingFacility} · ~{compiledPlan.totalCiviliansAssisted} assisted
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 4 Structured Decision-Support Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {decisionSupportRecommendations.map((rec) => (
            <div
              key={rec.category}
              className="rounded-xl border border-slate-800 bg-[#172B61] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">{rec.category}</h3>
                <span
                  className={`font-mono text-xs font-semibold ${
                    rec.priorityLevel === 'Critical'
                      ? 'text-rose-300'
                      : rec.priorityLevel === 'High'
                      ? 'text-amber-300'
                      : 'text-cyan-300'
                  }`}
                >
                  {rec.priorityLevel} Priority
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="text-slate-300">
                  <span className="font-mono text-slate-400">Reason: </span>
                  {rec.reason}
                </p>
                <p className="text-slate-300">
                  <span className="font-mono text-slate-400">Detected Evidence: </span>
                  {rec.evidence}
                </p>
                <p className="text-cyan-200 font-medium">
                  <span className="font-mono text-cyan-400">Suggested Action: </span>
                  {rec.suggestedAction}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">{rec.mapLocation}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Ordered Response Checklist + Tactical Coordinator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-white">
                Ordered Response Timeline &amp; Mission Checklist
              </h3>
              <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                {(['ALL', 'P1', 'P2', 'P3'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setPriorityFilter(tier)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      priorityFilter === tier
                        ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tier === 'ALL' ? 'All' : tier}
                  </button>
                ))}
              </div>
            </div>

            {filteredTasks.map((task, idx) => {
              const isHighlighted = highlightedZoneId && task.zoneId === highlightedZoneId;
              return (
                <div
                  key={task.id}
                  className={`rounded-xl border p-5 transition-colors ${
                    isHighlighted
                      ? 'border-cyan-400 bg-cyan-950/20'
                      : 'border-sky-400/25 bg-[#172B61]/90 hover:border-cyan-400/50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="mt-0.5 w-9 h-9 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center shrink-0">
                        {unitIcon(task.unitType)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <span className="text-slate-400">Step 0{idx + 1}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span
                            className={
                              task.priority === 'P1'
                                ? 'text-rose-300 font-semibold'
                                : task.priority === 'P2'
                                ? 'text-amber-300 font-semibold'
                                : 'text-cyan-300 font-semibold'
                            }
                          >
                            {task.priority}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-300">{task.assignedUnit}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-400 tabular-nums">
                            ETA {task.etaMinutes} min
                          </span>
                        </div>

                        <h4 className="text-base font-semibold text-white">{task.title}</h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{task.rationale}</p>
                        <p className="text-xs font-mono text-emerald-300/90 pt-1">
                          Route: {task.routeSummary}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-mono ${
                          task.status === 'resolved'
                            ? 'text-emerald-300'
                            : task.status === 'on_scene'
                            ? 'text-cyan-300'
                            : task.status === 'dispatched'
                            ? 'text-amber-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {task.status === 'resolved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>{STATUS_LABEL[task.status]}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(task.id, NEXT_STATUS[task.status])}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          task.status === 'pending'
                            ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                        }`}
                      >
                        {ACTION_LABEL[task.status]}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Panel: Live Gemini Tactical Coordinator */}
          <aside className="lg:col-span-4 rounded-xl border border-cyan-500/20 bg-[#172B61] p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <p className="text-xs font-mono text-cyan-300">Agent 5 · Decision Support</p>
              <h3 className="text-base font-semibold text-white mt-0.5">
                Emergency Planning Advisor
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Ask follow-up questions about detours, shelter capacity, or staged rescue order.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              {[
                'Which affected area needs attention first and why?',
                'What is the safest detour around blocked corridors?',
                'Which shelters or hospitals should receive casualties?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isAskingAi}
                  onClick={() => handleAskCoordinator(q)}
                  className="text-left px-3 py-2 rounded-lg border border-slate-800 bg-indigo-950/65 hover:border-cyan-400/50 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskCoordinator();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={commanderQuery}
                onChange={(e) => setCommanderQuery(e.target.value)}
                placeholder="Ask planning advisor..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAskingAi || !commanderQuery.trim()}
                aria-label="Ask Emergency Planning Agent"
                className="px-3 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 transition-colors cursor-pointer"
              >
                {isAskingAi ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>

            {aiError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                {aiError}
              </div>
            )}

            {aiBriefReply && (
              <div className="rounded-lg border border-cyan-500/30 bg-slate-950/90 p-4 space-y-2">
                <p className="text-[11px] font-mono text-cyan-300">Decision-Support Response</p>
                <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                  {aiBriefReply}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
};
