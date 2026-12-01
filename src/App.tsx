/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, useState } from 'react';
import { TopNav } from './components/TopNav';
import { HeroSection } from './components/HeroSection';
import { DemoAndWalkthroughBar } from './components/DemoAndWalkthroughBar';
import { MissionOverview } from './components/MissionOverview';
import { DisasterDigitalTwin } from './components/DisasterDigitalTwin';
import { InteractiveDisasterMap } from './components/InteractiveDisasterMap';
import { AiImageVideoAnalysis } from './components/AiImageVideoAnalysis';
import { ResqPriorityEngine } from './components/ResqPriorityEngine';
import { ResqIntelligenceTimeline } from './components/ResqIntelligenceTimeline';
import { GeoreferencingLab } from './components/GeoreferencingLab';
import { DataFusionCenter } from './components/DataFusionCenter';
import { ResqMissionPlanner } from './components/ResqMissionPlanner';
import { VideoAndReportCenter } from './components/VideoAndReportCenter';
import { AgentPipelineVisual } from './components/AgentPipelineVisual';
import { AnalyticsAndTelemetry } from './components/AnalyticsAndTelemetry';
import { DownloadLinkBar } from './components/DownloadLinkBar';
import { FloatingDownloadBar } from './components/FloatingDownloadBar';
import { SAMPLE_SCENARIOS } from './data/scenarios';
import type {
  DisasterScenario,
  MissionStatus,
  MissionTask,
  SelectedTwinObject,
} from './types/disaster';

interface BoundaryProps {
  fallbackTitle: string;
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class SectionErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`[RESQVERSE ${this.props.fallbackTitle}]`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
          <div className="rounded-xl border border-amber-400/40 bg-amber-950/30 p-5 text-xs text-amber-200 flex items-center justify-between gap-4">
            <span>{this.props.fallbackTitle} encountered a rendering error in this browser frame.</span>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-3 py-1.5 rounded bg-amber-400 text-slate-950 font-semibold cursor-pointer"
            >
              Reload Module
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [scenarios, setScenarios] = useState<DisasterScenario[]>(SAMPLE_SCENARIOS);
  const [activeScenarioId, setActiveScenarioId] = useState<string>(SAMPLE_SCENARIOS[0].id);
  const [timelineProgress, setTimelineProgress] = useState<number>(100);
  const [analysisProgressPct, setAnalysisProgressPct] = useState<number>(100);
  const [selectedObject, setSelectedObject] = useState<SelectedTwinObject>(
    SAMPLE_SCENARIOS[0].rescueZones[0]
      ? { kind: 'rescueZone', item: SAMPLE_SCENARIOS[0].rescueZones[0] }
      : null
  );
  const [highlightedZoneId, setHighlightedZoneId] = useState<string | undefined>(
    SAMPLE_SCENARIOS[0].rescueZones[0]?.id
  );
  const [meanErrorMeters, setMeanErrorMeters] = useState<number | null>(null);
  const [hasUploadedVideo, setHasUploadedVideo] = useState<boolean>(false);
  const [commandPulseKey, setCommandPulseKey] = useState<number>(0);
  const [commandBanner, setCommandBanner] = useState<string | null>(null);
  const [taskOverrides, setTaskOverrides] = useState<Record<string, Record<string, MissionStatus>>>(
    {}
  );

  const activeScenario =
    scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];

  const activeTasks: MissionTask[] = activeScenario.missionTasks.map((task) => ({
    ...task,
    status: taskOverrides[activeScenario.id]?.[task.id] ?? task.status,
  }));

  const scrollToElement = (id: string) => {
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const targetTop = Math.max(0, rect.top + window.scrollY - 76);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  const handleLaunchCommand = () => {
    setCommandPulseKey((k) => k + 1);
    setCommandBanner(
      `Disaster Command Active (${activeScenario.sectorCode}) — Select a Demo Scenario below or run AI Analysis.`
    );
    scrollToElement('demo-command-bar');
  };

  const handleExploreDemo = (preferredId?: string) => {
    const demo =
      scenarios.find((s) => s.id === preferredId) ??
      scenarios.find((s) => s.provenance === 'demo_dataset') ??
      scenarios[0];
    setActiveScenarioId(demo.id);
    setTimelineProgress(85);
    setAnalysisProgressPct(100);
    setCommandPulseKey((k) => k + 1);
    setHighlightedZoneId(demo.rescueZones[0]?.id);
    if (demo.rescueZones[0]) {
      setSelectedObject({ kind: 'rescueZone', item: demo.rescueZones[0] });
    }
    setCommandBanner(`Demo Loaded: ${demo.disasterType} (${demo.sectorCode})`);
    scrollToElement('digital-twin');
  };

  const handleSelectScenario = (id: string) => {
    const chosen = scenarios.find((s) => s.id === id) ?? scenarios[0];
    setActiveScenarioId(chosen.id);
    setSelectedObject(
      chosen.rescueZones[0] ? { kind: 'rescueZone', item: chosen.rescueZones[0] } : null
    );
    setHighlightedZoneId(chosen.rescueZones[0]?.id);
    setTimelineProgress(100);
    setAnalysisProgressPct(100);
    setCommandPulseKey((k) => k + 1);
    setCommandBanner(`Active Mission: ${chosen.disasterType} (${chosen.sectorCode})`);
  };

  const handleUploadAnalyzedScenario = (newScenario: DisasterScenario) => {
    setScenarios((prev) => [newScenario, ...prev]);
    setActiveScenarioId(newScenario.id);
    setSelectedObject(
      newScenario.rescueZones[0]
        ? { kind: 'rescueZone', item: newScenario.rescueZones[0] }
        : null
    );
    setHighlightedZoneId(newScenario.rescueZones[0]?.id);
    setTimelineProgress(100);
    setAnalysisProgressPct(100);
    setCommandPulseKey((k) => k + 1);
  };

  const handleUpdateTaskStatus = (taskId: string, status: MissionStatus) => {
    setTaskOverrides((prev) => ({
      ...prev,
      [activeScenario.id]: {
        ...(prev[activeScenario.id] ?? {}),
        [taskId]: status,
      },
    }));
  };

  const handleJumpToMission = (zoneId?: string) => {
    setHighlightedZoneId(zoneId);
    scrollToElement('mission-planner');
  };

  const handleFooterNav = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    scrollToElement(sectionId);
  };

  return (
    <div className="min-h-screen bg-[#0E1E46] text-slate-100 flex flex-col">
      <TopNav onLaunchCommand={handleLaunchCommand} onNavigate={scrollToElement} />

      <main className="flex-1">
        <HeroSection
          onLaunchCommand={handleLaunchCommand}
          onExploreDemo={() => handleExploreDemo()}
        />

        <DemoAndWalkthroughBar
          scenarios={scenarios}
          activeScenario={activeScenario}
          onSelectScenario={handleSelectScenario}
          onLaunchDemo={handleExploreDemo}
          onJumpToSection={scrollToElement}
          commandBanner={commandBanner}
        />

        <DownloadLinkBar
          id="quick-download-bar"
          scenario={activeScenario}
          tasks={activeTasks}
          meanErrorMeters={meanErrorMeters}
        />

        <MissionOverview
          scenario={activeScenario}
          analysisProgressPct={analysisProgressPct}
          pulseKey={commandPulseKey}
        />

        <DisasterDigitalTwin
          scenarios={scenarios}
          activeScenario={activeScenario}
          onSelectScenario={handleSelectScenario}
          onOpenUploadSection={() => scrollToElement('image-video-analysis')}
          timelineProgress={timelineProgress}
          selectedObject={selectedObject}
          onSelectObject={setSelectedObject}
          onJumpToMission={handleJumpToMission}
        />

        <SectionErrorBoundary fallbackTitle="Interactive Geographical Map">
          <InteractiveDisasterMap
            scenario={activeScenario}
            timelineProgress={timelineProgress}
            onJumpToSection={scrollToElement}
            onSelectGeoreferencedDemo={() => handleSelectScenario(SAMPLE_SCENARIOS[0].id)}
          />
        </SectionErrorBoundary>

        <AiImageVideoAnalysis
          activeScenario={activeScenario}
          onAnalysisComplete={handleUploadAnalyzedScenario}
          onPipelineProgressChange={setAnalysisProgressPct}
          onJumpToSection={scrollToElement}
        />

        <ResqPriorityEngine
          scenario={activeScenario}
          onJumpToZoneMission={handleJumpToMission}
        />

        <ResqIntelligenceTimeline
          scenario={activeScenario}
          timelineProgress={timelineProgress}
          onChangeProgress={setTimelineProgress}
        />

        <GeoreferencingLab
          scenario={activeScenario}
          onMeanErrorChange={setMeanErrorMeters}
        />

        <DataFusionCenter
          scenario={activeScenario}
          hasUploadedVideo={hasUploadedVideo}
        />

        <ResqMissionPlanner
          scenario={activeScenario}
          tasks={activeTasks}
          highlightedZoneId={highlightedZoneId}
          onUpdateTaskStatus={handleUpdateTaskStatus}
        />

        <SectionErrorBoundary fallbackTitle="Disaster Analytics & Telemetry">
          <AnalyticsAndTelemetry scenario={activeScenario} />
        </SectionErrorBoundary>

        <VideoAndReportCenter
          scenario={activeScenario}
          meanErrorMeters={meanErrorMeters}
          onVideoLoadedStateChange={setHasUploadedVideo}
        />

        <AgentPipelineVisual
          agentLogs={activeScenario.agentLogs}
          missionTasks={activeTasks}
          scenarioTitle={activeScenario.title}
        />

        <DownloadLinkBar
          id="download-link-bar"
          scenario={activeScenario}
          tasks={activeTasks}
          meanErrorMeters={meanErrorMeters}
        />
      </main>

      <footer className="border-t border-sky-400/25 bg-gradient-to-r from-[#0C1A3E] via-[#122554] to-[#0D2247] pt-10 pb-24">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display text-base font-bold tracking-tight text-white">
              RESQVERSE AI
            </p>
            <p className="text-xs text-cyan-300">
              From Disaster Imagery to Life-Saving Intelligence.
            </p>
            <p className="text-xs text-sky-200/80">
              Agentic AI-Powered Disaster Assessment &amp; Response System · PromptWars × TechSpark
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-sky-200">
            <a
              href="#demo-command-bar"
              onClick={(e) => handleFooterNav(e, 'demo-command-bar')}
              className="hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Demo Mode
            </a>
            <a
              href="#digital-twin"
              onClick={(e) => handleFooterNav(e, 'digital-twin')}
              className="hover:text-emerald-300 transition-colors cursor-pointer"
            >
              Digital Twin
            </a>
            <a
              href="#disaster-map"
              onClick={(e) => handleFooterNav(e, 'disaster-map')}
              className="hover:text-sky-300 transition-colors cursor-pointer"
            >
              Geo Map
            </a>
            <a
              href="#priority-engine"
              onClick={(e) => handleFooterNav(e, 'priority-engine')}
              className="hover:text-amber-300 transition-colors cursor-pointer"
            >
              Priority Index
            </a>
            <a
              href="#analytics-architecture"
              onClick={(e) => handleFooterNav(e, 'analytics-architecture')}
              className="hover:text-violet-300 transition-colors cursor-pointer"
            >
              Analytics &amp; API
            </a>
            <a
              href="#download-link-bar"
              onClick={(e) => handleFooterNav(e, 'download-link-bar')}
              className="hover:text-rose-300 transition-colors cursor-pointer"
            >
              Downloads
            </a>
          </div>
        </div>
      </footer>

      <FloatingDownloadBar
        scenario={activeScenario}
        tasks={activeTasks}
        meanErrorMeters={meanErrorMeters}
      />
    </div>
  );
}
