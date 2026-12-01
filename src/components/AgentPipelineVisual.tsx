import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  Globe2,
  Loader2,
  Play,
  Route,
  ShieldCheck,
} from 'lucide-react';
import type { AgentLogEntry, MissionTask } from '../types/disaster';

interface AgentPipelineVisualProps {
  agentLogs: AgentLogEntry[];
  missionTasks: MissionTask[];
  scenarioTitle: string;
}

const AGENT_DEFINITIONS = [
  {
    agentNumber: 1 as const,
    id: 'vision' as const,
    name: 'Vision Intelligence Agent',
    icon: Eye,
    accent: 'text-cyan-300 border-cyan-500/35 bg-cyan-500/10',
    defaultTask: 'Detects people, buildings, vehicles, and critical anomalies from imagery.',
  },
  {
    agentNumber: 2 as const,
    id: 'geospatial' as const,
    name: 'Geospatial Intelligence Agent',
    icon: Globe2,
    accent: 'text-blue-300 border-blue-500/35 bg-blue-500/10',
    defaultTask: 'Uses drone GNSS, camera orientation, and intrinsics to estimate real locations.',
  },
  {
    agentNumber: 3 as const,
    id: 'damage' as const,
    name: 'Damage Assessment Agent',
    icon: Flame,
    accent: 'text-amber-300 border-amber-500/35 bg-amber-500/10',
    defaultTask: 'Analyzes affected buildings, flooded regions, and structural damage severity.',
  },
  {
    agentNumber: 4 as const,
    id: 'infrastructure' as const,
    name: 'Infrastructure & Accessibility Agent',
    icon: Route,
    accent: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
    defaultTask: 'Evaluates road passability, hospitals, shelters, population, and resources.',
  },
  {
    agentNumber: 5 as const,
    id: 'planning' as const,
    name: 'Emergency Response Planning Agent',
    icon: ShieldCheck,
    accent: 'text-rose-300 border-rose-500/35 bg-rose-500/10',
    defaultTask: 'Combines all agent outputs into a prioritized, explainable response plan.',
  },
];

export const AgentPipelineVisual: React.FC<AgentPipelineVisualProps> = ({
  agentLogs,
  missionTasks,
  scenarioTitle,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [workflowStep, setWorkflowStep] = useState<number>(5);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const intervalRef = React.useRef<number | null>(null);

  useEffect(() => {
    setWorkflowStep(5);
    setIsRunning(false);
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [scenarioTitle]);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
      }
    };
  }, []);

  const handleRunChainedWorkflow = () => {
    if (isRunning) return;
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
    }
    setIsRunning(true);
    setWorkflowStep(0);
    setSelectedIdx(0);

    let step = 0;
    intervalRef.current = window.setInterval(() => {
      step += 1;
      setWorkflowStep(step);
      if (step < AGENT_DEFINITIONS.length) {
        setSelectedIdx(step);
      }
      if (step >= AGENT_DEFINITIONS.length) {
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setIsRunning(false);
      }
    }, 850);
  };

  const getLogFor = (id: AgentLogEntry['agentId'], num: number): AgentLogEntry => {
    const found = agentLogs.find((l) => l.agentId === id || l.agentNumber === num);
    if (found) return found;
    return {
      agentNumber: num as 1 | 2 | 3 | 4 | 5,
      agentId: id,
      agentName: AGENT_DEFINITIONS[num - 1].name,
      role: 'Specialist Agent',
      status: 'verified',
      durationMs: 320,
      confidence: 92,
      taskDescription: AGENT_DEFINITIONS[num - 1].defaultTask,
      inputSummary: 'Upstream imagery and telemetry payload',
      outputSummary: 'Structured assessment passed downstream',
      finding: 'Assessment verified and integrated into shared response plan.',
      evidence: 'Cross-checked against multi-agent context.',
    };
  };

  const selectedDef = AGENT_DEFINITIONS[selectedIdx];
  const selectedLog = getLogFor(selectedDef.id, selectedDef.agentNumber);

  return (
    <section
      id="ai-agents"
      className="scroll-mt-20 border-t border-violet-400/25 bg-gradient-to-b from-[#172159] to-[#122556] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono text-cyan-300">
              AI Agent Collaboration Center · 5-Agent Chained Architecture
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Collaborative Multi-Agent Intelligence System
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              Five specialized AI agents communicate sequentially—passing bounding boxes,
              georeferenced coordinates, damage masks, and road graphs into a shared final
              emergency response plan for <span className="text-slate-200">{scenarioTitle}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunChainedWorkflow}
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Executing Agent Handoff...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Animate Agent Collaboration</span>
              </>
            )}
          </button>
        </div>

        {/* 5-Agent Chained Workflow Diagram */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {AGENT_DEFINITIONS.map((def, idx) => {
            const Icon = def.icon;
            const log = getLogFor(def.id, def.agentNumber);
            const isSelected = selectedIdx === idx;
            const agentState =
              workflowStep > idx
                ? 'verified'
                : workflowStep === idx && isRunning
                ? 'processing'
                : 'waiting';

            return (
              <div key={def.id} className="relative flex flex-col">
                <button
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex-1 text-left rounded-xl border p-4 flex flex-col justify-between gap-4 transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-cyan-400 bg-slate-900/95 shadow-lg shadow-cyan-500/10'
                      : agentState === 'processing'
                      ? 'border-amber-400/70 bg-amber-950/20'
                      : 'border-slate-800 bg-[#192B64] hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border ${def.accent}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>

                      <span className="text-[11px] font-mono">
                        {agentState === 'verified' && (
                          <span className="text-emerald-300 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                          </span>
                        )}
                        {agentState === 'processing' && (
                          <span className="text-amber-300 inline-flex items-center gap-1">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Running
                          </span>
                        )}
                        {agentState === 'waiting' && (
                          <span className="text-slate-500">Queued</span>
                        )}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-mono text-slate-400">
                        Agent {def.agentNumber}
                      </p>
                      <h3 className="text-sm font-semibold text-white leading-snug mt-0.5">
                        {def.name}
                      </h3>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {log.taskDescription || def.defaultTask}
                    </p>
                  </div>

                  {/* Explicit Input -> Output Handoff Summary */}
                  <div className="space-y-2 border-t border-slate-800 pt-3 text-[11px]">
                    <div>
                      <span className="font-mono text-slate-500 block">Input:</span>
                      <span className="text-slate-300 line-clamp-2">{log.inputSummary}</span>
                    </div>
                    <div>
                      <span className="font-mono text-cyan-400 block">Output Passed:</span>
                      <span className="text-cyan-100 line-clamp-2">{log.outputSummary}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 font-mono text-slate-400">
                      <span>Reliability</span>
                      <span className="text-emerald-300 tabular-nums">{log.confidence}%</span>
                    </div>
                  </div>
                </button>

                {/* Animated Packet Connector to Next Agent (Desktop xl) */}
                {idx < AGENT_DEFINITIONS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden xl:flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-6 h-6 rounded-full bg-[#172159] border border-cyan-500/40 text-cyan-300 overflow-hidden"
                  >
                    {isRunning && workflowStep === idx + 1 ? (
                      <span className="animate-packet-flow absolute inset-y-0 w-3 bg-cyan-400/70 blur-[1px]" />
                    ) : null}
                    <ArrowRight className="w-3.5 h-3.5 relative z-10" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Agent Deep-Dive + Shared Final Response Plan Synthesis */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-xl border border-cyan-500/20 bg-[#192B64] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <p className="text-xs font-mono text-cyan-300">
                  Agent {selectedLog.agentNumber} Explainability Report · {selectedLog.durationMs} ms
                </p>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  {selectedLog.agentName}
                </h3>
              </div>
              <span className="font-mono text-xs text-emerald-300 tabular-nums">
                Confidence: {selectedLog.confidence}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-indigo-950/65 rounded-lg border border-slate-800 p-4">
              <div>
                <p className="font-mono text-slate-400 mb-1">Upstream Input</p>
                <p className="text-slate-200 leading-relaxed">{selectedLog.inputSummary}</p>
              </div>
              <div>
                <p className="font-mono text-cyan-300 mb-1">Downstream Output</p>
                <p className="text-cyan-100 leading-relaxed">{selectedLog.outputSummary}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-mono text-slate-400">Explanation of Findings</p>
              <p className="text-sm text-slate-100 leading-relaxed">{selectedLog.finding}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{selectedLog.evidence}</p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#192B64] p-6 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <p className="text-xs font-mono text-rose-300">
                Shared Output · Agent 5 Convergence
              </p>
              <h3 className="text-base font-semibold text-white mt-0.5">
                Unified Emergency Response Plan
              </h3>
            </div>

            <div className="space-y-2.5">
              {missionTasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span
                      className={
                        task.priority === 'P1' ? 'text-rose-300 font-semibold' : 'text-amber-300'
                      }
                    >
                      {task.priority} · {task.assignedUnit}
                    </span>
                    <span className="text-slate-400 tabular-nums">ETA {task.etaMinutes}m</span>
                  </div>
                  <p className="text-xs font-medium text-white">{task.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
