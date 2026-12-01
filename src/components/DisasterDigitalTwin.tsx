import React, { useState } from 'react';
import {
  Activity,
  Building2,
  Crosshair,
  Eye,
  Flame,
  HeartPulse,
  Layers,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldAlert,
  SplitSquareHorizontal,
  Truck,
  Upload,
  Users,
  Waves,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  DigitalTwinLayerState,
  DisasterScenario,
  SelectedTwinObject,
  TwinViewMode,
} from '../types/disaster';

interface DisasterDigitalTwinProps {
  scenarios: DisasterScenario[];
  activeScenario: DisasterScenario;
  onSelectScenario: (id: string) => void;
  onOpenUploadSection: () => void;
  timelineProgress: number;
  selectedObject: SelectedTwinObject;
  onSelectObject: (obj: SelectedTwinObject) => void;
  onJumpToMission: (zoneId?: string) => void;
}

const DEFAULT_LAYERS: DigitalTwinLayerState = {
  floodZones: true,
  buildings: true,
  entities: true,
  roads: true,
  facilities: true,
  rescueZones: true,
  geoGrid: true,
  scanSweep: true,
};

export const DisasterDigitalTwin: React.FC<DisasterDigitalTwinProps> = ({
  scenarios,
  activeScenario,
  onSelectScenario,
  onOpenUploadSection,
  timelineProgress,
  selectedObject,
  onSelectObject,
  onJumpToMission,
}) => {
  const [viewMode, setViewMode] = useState<TwinViewMode>('composite');
  const [layers, setLayers] = useState<DigitalTwinLayerState>(DEFAULT_LAYERS);
  const [zoom, setZoom] = useState<number>(1);
  const [cursorGeo, setCursorGeo] = useState<{ label: string; x: number; y: number } | null>(null);
  const [splitCompare, setSplitCompare] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(50);

  const isBeforePhase = timelineProgress < 25;
  const isPeakOrAfter = timelineProgress >= 25;
  const hasDistinctBefore = activeScenario.beforeImageUrl !== activeScenario.duringImageUrl;

  const toggleLayer = (key: keyof DigitalTwinLayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

    if (activeScenario.hasGeoreference && activeScenario.centerCoords && activeScenario.geoSpan) {
      const lat =
        activeScenario.centerCoords.lat + ((50 - yPct) / 100) * activeScenario.geoSpan.latDelta;
      const lon =
        activeScenario.centerCoords.lon + ((xPct - 50) / 100) * activeScenario.geoSpan.lonDelta;
      setCursorGeo({
        label: `${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`,
        x: Math.round(xPct),
        y: Math.round(yPct),
      });
    } else {
      const xPx = Math.round((xPct / 100) * activeScenario.imageDimensions.width);
      const yPx = Math.round((yPct / 100) * activeScenario.imageDimensions.height);
      setCursorGeo({
        label: `Pixel (${xPx}px, ${yPx}px)`,
        x: Math.round(xPct),
        y: Math.round(yPct),
      });
    }
  };

  const regionFill = (hazard: string, severity: string) => {
    if (hazard === 'fire')
      return severity === 'critical' ? 'rgba(239, 68, 68, 0.28)' : 'rgba(245, 158, 11, 0.22)';
    if (hazard === 'landslide') return 'rgba(245, 158, 11, 0.26)';
    return severity === 'critical' ? 'rgba(34, 211, 238, 0.25)' : 'rgba(59, 130, 246, 0.22)';
  };

  const regionStroke = (hazard: string, severity: string) => {
    if (hazard === 'fire') return '#ef4444';
    if (hazard === 'landslide') return '#f59e0b';
    return severity === 'critical' ? '#22d3ee' : '#60a5fa';
  };

  const roadStrokeColor = (status: string) => {
    if (isBeforePhase) return '#10b981';
    switch (status) {
      case 'passable':
        return '#10b981';
      case 'congested':
        return '#f59e0b';
      case 'submerged':
        return '#38bdf8';
      case 'blocked':
        return '#ef4444';
      default:
        return '#94a3b8';
    }
  };

  const buildingBadgeStyle = (status: string) => {
    if (isBeforePhase) return 'bg-emerald-500/20 border-emerald-400 text-emerald-300';
    switch (status) {
      case 'collapsed':
        return 'bg-rose-500/25 border-rose-400 text-rose-200';
      case 'severe':
        return 'bg-amber-500/25 border-amber-400 text-amber-200';
      case 'moderate':
        return 'bg-sky-500/25 border-sky-400 text-sky-200';
      default:
        return 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
    }
  };

  return (
    <section id="digital-twin" className="scroll-mt-20 bg-gradient-to-b from-[#0E2852] to-[#122658] py-14 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-6">
        {/* Section Header + Scenario Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5 border-b border-slate-800/80 pb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-300">
              <span>Disaster Digital Twin</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{activeScenario.sectorCode}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{activeScenario.sourcePlatform}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Interactive Sector Twin &amp; Explainable Inspector
            </h2>
            <p className="text-sm text-slate-400">
              {activeScenario.locationName} · {activeScenario.boundingBoxLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {scenarios.map((sc) => {
              const active = sc.id === activeScenario.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScenario(sc.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {sc.isCustomUpload ? `Live Upload: ${sc.title.slice(0, 20)}` : sc.disasterType}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenUploadSection}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Imagery / Video</span>
            </button>
          </div>
        </div>

        {/* Main 3-Column Aerospace Split Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Control Rail */}
          <aside className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#153063]/90 p-5 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              {/* View Modes */}
              <div className="space-y-2.5">
                <p className="text-xs font-mono text-slate-400">Spectral &amp; Twin View</p>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-800">
                  {(
                    [
                      ['composite', 'Composite'],
                      ['satellite', 'Satellite'],
                      ['thermal', 'SAR / IR'],
                      ['vector', 'Vector Map'],
                    ] as Array<[TwinViewMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === mode
                          ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Digital Twin Layers */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-mono text-slate-400">Digital Twin Layers</p>
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                </div>

                <div className="space-y-1.5">
                  {(
                    [
                      ['floodZones', 'Affected & Flooded Regions', 'bg-cyan-400'],
                      ['buildings', 'Building Damage Markers', 'bg-amber-400'],
                      ['entities', 'Stranded People & Vehicles', 'bg-rose-400'],
                      ['roads', 'Road Accessibility Network', 'bg-emerald-400'],
                      ['facilities', 'Hospitals, Shelters & Helipads', 'bg-blue-400'],
                      ['rescueZones', 'High-Priority Rescue Zones', 'bg-rose-500'],
                      ['geoGrid', 'Geodetic Coordinate Grid', 'bg-slate-400'],
                      ['scanSweep', 'Orbital Telemetry Scan', 'bg-cyan-300'],
                    ] as Array<[keyof DigitalTwinLayerState, string, string]>
                  ).map(([key, label, swatch]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleLayer(key)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        layers[key]
                          ? 'border-slate-700 bg-slate-900/90 text-slate-100'
                          : 'border-slate-800/60 bg-slate-950/50 text-slate-500'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${
                            layers[key] ? swatch : 'bg-slate-700'
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">
                        {layers[key] ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Split Compare Trigger */}
            {hasDistinctBefore && (
              <div className="pt-4 border-t border-slate-800 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setSplitCompare((v) => !v)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    splitCompare
                      ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400/50'
                  }`}
                >
                  <SplitSquareHorizontal className="w-4 h-4" />
                  <span>{splitCompare ? 'Exit Before/After Curtain' : 'Before / During Curtain'}</span>
                </button>
                {splitCompare && (
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Before and after split comparison position"
                    className="w-full resq-slider"
                  />
                )}
              </div>
            )}
          </aside>

          {/* Center Interactive Digital Twin Map Viewport */}
          <div className="lg:col-span-6 flex flex-col rounded-xl border border-cyan-500/20 bg-[#060C1A] overflow-hidden">
            {/* Viewport Top HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 bg-slate-950/80 text-xs font-mono">
              <div className="flex items-center gap-3 text-slate-300">
                <span className="text-cyan-300">
                  {isBeforePhase
                    ? 'T-48h Pre-Event Baseline'
                    : timelineProgress < 75
                    ? 'T+00h Peak Disaster Twin'
                    : activeScenario.capturedAt}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="tabular-nums">
                  {cursorGeo
                    ? cursorGeo.label
                    : activeScenario.hasGeoreference && activeScenario.centerCoords
                    ? `${activeScenario.centerCoords.lat.toFixed(4)}°N, ${activeScenario.centerCoords.lon.toFixed(4)}°E`
                    : `${activeScenario.imageDimensions.width}×${activeScenario.imageDimensions.height}px`}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
                  aria-label="Zoom out"
                  className="p-1.5 rounded border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-slate-300 tabular-nums">{zoom.toFixed(1)}x</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(1))))}
                  aria-label="Zoom in"
                  className="p-1.5 rounded border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    onSelectObject(null);
                  }}
                  aria-label="Reset view"
                  className="p-1.5 rounded border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive 16:9 Canvas Stage */}
            <div
              className="relative w-full aspect-video overflow-hidden bg-[#0E234B] cursor-crosshair select-none"
              onMouseMove={handleMouseMoveCanvas}
              onMouseLeave={() => setCursorGeo(null)}
            >
              <div
                className="relative w-full h-full transition-transform duration-200 ease-out origin-center"
                style={{ transform: `scale(${zoom})` }}
              >
                {/* Base Satellite / UAV Image */}
                {viewMode !== 'vector' && (
                  <img
                    src={
                      isBeforePhase ? activeScenario.beforeImageUrl : activeScenario.duringImageUrl
                    }
                    alt={activeScenario.title}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${
                      viewMode === 'thermal'
                        ? 'hue-rotate-[165deg] saturate-150 contrast-125 brightness-90'
                        : 'brightness-90 contrast-105'
                    }`}
                  />
                )}

                {/* Before-After Split Curtain Overlay */}
                {splitCompare && hasDistinctBefore && viewMode !== 'vector' && (
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  >
                    <img
                      src={activeScenario.beforeImageUrl}
                      alt="Pre-disaster baseline satellite imagery"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-950/85 border border-slate-700 text-[11px] font-mono text-emerald-300">
                      BEFORE DISASTER
                    </span>
                  </div>
                )}

                {splitCompare && hasDistinctBefore && (
                  <div
                    className="absolute inset-y-0 w-0.5 bg-cyan-300 pointer-events-none z-30"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <span className="absolute top-3 left-2 px-2 py-1 rounded bg-slate-950/85 border border-cyan-500/40 text-[11px] font-mono text-cyan-200 whitespace-nowrap">
                      DURING / IMPACT
                    </span>
                  </div>
                )}

                {viewMode === 'vector' && (
                  <div className="absolute inset-0 bg-[#050B18] geo-grid-bg" />
                )}

                {layers.geoGrid && (
                  <div className="absolute inset-0 geo-grid-fine pointer-events-none opacity-80" />
                )}

                {layers.scanSweep && !isBeforePhase && (
                  <div className="animate-twin-scan absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-cyan-400/12 to-cyan-400/25 border-r border-cyan-400/40 pointer-events-none" />
                )}

                {/* Tactical SVG Vector Polygons & Road Network */}
                {viewMode !== 'satellite' && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full"
                  >
                    {layers.floodZones &&
                      isPeakOrAfter &&
                      activeScenario.affectedRegions.map((reg) => {
                        const pts = reg.polygon.map((p) => `${p.x},${p.y}`).join(' ');
                        const isSelected =
                          selectedObject?.kind === 'region' && selectedObject.item.id === reg.id;
                        return (
                          <polygon
                            key={reg.id}
                            points={pts}
                            fill={regionFill(reg.hazardType, reg.severity)}
                            stroke={regionStroke(reg.hazardType, reg.severity)}
                            strokeWidth={isSelected ? '0.65' : '0.35'}
                            strokeDasharray="1.2 0.8"
                            className="cursor-pointer transition-opacity hover:opacity-90"
                            onClick={() => onSelectObject({ kind: 'region', item: reg })}
                          />
                        );
                      })}

                    {layers.roads &&
                      activeScenario.roadSegments.map((road) => {
                        const pts = road.points.map((p) => `${p.x},${p.y}`).join(' ');
                        const isSelected =
                          selectedObject?.kind === 'road' && selectedObject.item.id === road.id;
                        return (
                          <polyline
                            key={road.id}
                            points={pts}
                            fill="none"
                            stroke={roadStrokeColor(road.status)}
                            strokeWidth={isSelected ? '1.3' : '0.85'}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray={!isBeforePhase && road.status === 'blocked' ? '1.5 1.2' : undefined}
                            className="cursor-pointer opacity-90 hover:opacity-100"
                            onClick={() => onSelectObject({ kind: 'road', item: road })}
                          />
                        );
                      })}

                    {layers.rescueZones &&
                      isPeakOrAfter &&
                      activeScenario.rescueZones.map((zone) => {
                        const isSelected =
                          selectedObject?.kind === 'rescueZone' &&
                          selectedObject.item.id === zone.id;
                        const stroke =
                          zone.priority === 'P1'
                            ? '#f43f5e'
                            : zone.priority === 'P2'
                            ? '#f59e0b'
                            : '#38bdf8';
                        return (
                          <circle
                            key={zone.id}
                            cx={zone.x}
                            cy={zone.y}
                            r={zone.radius}
                            fill={
                              zone.priority === 'P1'
                                ? 'rgba(244, 63, 94, 0.14)'
                                : 'rgba(245, 158, 11, 0.10)'
                            }
                            stroke={stroke}
                            strokeWidth={isSelected ? '0.7' : '0.45'}
                            strokeDasharray="1.4 0.9"
                            className="cursor-pointer"
                            onClick={() => onSelectObject({ kind: 'rescueZone', item: zone })}
                          />
                        );
                      })}
                  </svg>
                )}

                {/* Interactive HTML Markers */}
                {viewMode !== 'satellite' && (
                  <div className="absolute inset-0 pointer-events-none">
                    {layers.buildings &&
                      activeScenario.detectedBuildings.map((bld) => {
                        const isSelected =
                          selectedObject?.kind === 'building' && selectedObject.item.id === bld.id;
                        return (
                          <button
                            key={bld.id}
                            type="button"
                            title={bld.label}
                            onClick={() => onSelectObject({ kind: 'building', item: bld })}
                            style={{ left: `${bld.x}%`, top: `${bld.y}%` }}
                            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-md border flex items-center justify-center transition-transform duration-150 hover:scale-115 cursor-pointer ${buildingBadgeStyle(
                              bld.status
                            )} ${isSelected ? 'ring-2 ring-white scale-115 z-20' : 'z-10'}`}
                          >
                            <Building2 className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}

                    {layers.entities &&
                      isPeakOrAfter &&
                      activeScenario.detectedEntities.map((ent) => {
                        const isSelected =
                          selectedObject?.kind === 'entity' && selectedObject.item.id === ent.id;
                        const colorClass =
                          ent.category === 'person_stranded'
                            ? 'bg-rose-600/90 border-rose-300 text-white'
                            : ent.category === 'vehicle_trapped'
                            ? 'bg-amber-500/90 border-amber-200 text-slate-950'
                            : 'bg-cyan-500/90 border-cyan-200 text-slate-950';
                        return (
                          <button
                            key={ent.id}
                            type="button"
                            title={`${ent.label} (${ent.count})`}
                            onClick={() => onSelectObject({ kind: 'entity', item: ent })}
                            style={{ left: `${ent.x}%`, top: `${ent.y}%` }}
                            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-1.5 h-6 rounded-full border flex items-center gap-1 text-[10px] font-mono font-bold transition-transform duration-150 hover:scale-110 cursor-pointer ${colorClass} ${
                              isSelected ? 'ring-2 ring-white scale-110 z-20' : 'z-10'
                            }`}
                          >
                            {ent.category === 'person_stranded' ? (
                              <Users className="w-3 h-3" />
                            ) : ent.category === 'vehicle_trapped' ? (
                              <Truck className="w-3 h-3" />
                            ) : (
                              <Navigation className="w-3 h-3" />
                            )}
                            <span className="tabular-nums">{ent.count}</span>
                          </button>
                        );
                      })}

                    {layers.facilities &&
                      activeScenario.facilities.map((fac) => {
                        const isSelected =
                          selectedObject?.kind === 'facility' && selectedObject.item.id === fac.id;
                        return (
                          <button
                            key={fac.id}
                            type="button"
                            title={fac.name}
                            onClick={() => onSelectObject({ kind: 'facility', item: fac })}
                            style={{ left: `${fac.x}%`, top: `${fac.y}%` }}
                            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-lg border bg-blue-950/90 border-blue-400 text-blue-200 flex items-center justify-center transition-transform duration-150 hover:scale-110 cursor-pointer ${
                              isSelected ? 'ring-2 ring-white scale-110 z-20' : 'z-10'
                            }`}
                          >
                            {fac.type === 'hospital' ? (
                              <HeartPulse className="w-3.5 h-3.5 text-emerald-300" />
                            ) : fac.type === 'helipad' ? (
                              <span className="font-mono text-xs font-bold text-cyan-300">H</span>
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-blue-300" />
                            )}
                          </button>
                        );
                      })}

                    {layers.rescueZones &&
                      isPeakOrAfter &&
                      activeScenario.rescueZones.map((zone) => (
                        <button
                          key={`lbl-${zone.id}`}
                          type="button"
                          onClick={() => onSelectObject({ kind: 'rescueZone', item: zone })}
                          style={{ left: `${zone.x}%`, top: `${Math.max(8, zone.y - zone.radius)}%` }}
                          className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-slate-950/90 border text-[10px] font-mono font-semibold whitespace-nowrap cursor-pointer ${
                            zone.priority === 'P1'
                              ? 'border-rose-400/80 text-rose-200'
                              : 'border-amber-400/80 text-amber-200'
                          }`}
                        >
                          {zone.priority} · {zone.estimatedVictims} at risk
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Compact Map Legend Strip */}
            <div className="px-4 py-2.5 border-t border-slate-800 bg-indigo-950/65 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-300">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <Waves className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Hazard Basin</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-1 rounded bg-emerald-400" />
                  <span>Passable Road</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-1 rounded bg-rose-500" />
                  <span>Blocked / Collapsed</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-rose-400" />
                  <span>Stranded Civilians</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Medical / Helipad</span>
                </span>
              </div>
              <span className="font-mono text-slate-400">Click any marker to inspect AI evidence</span>
            </div>
          </div>

          {/* Right Explainable AI Inspector Panel */}
          <aside className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#153063]/90 p-5 flex flex-col justify-between gap-5">
            {selectedObject ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
                    <Crosshair className="w-4 h-4 shrink-0" />
                    <span>Explainable AI Inspector</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectObject(null)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Overview
                  </button>
                </div>

                {selectedObject.kind === 'rescueZone' && (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-rose-300">
                      {selectedObject.item.priority} Priority Rescue Zone ·{' '}
                      {selectedObject.item.confidence}% confidence
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedObject.item.title}
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs bg-indigo-950/65 rounded-lg p-3 border border-slate-800">
                      <div>
                        <span className="text-slate-400 block">Victims</span>
                        <span className="font-mono text-white font-semibold tabular-nums">
                          ~{selectedObject.item.estimatedVictims}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Location</span>
                        <span className="font-mono text-cyan-300 text-[11px] tabular-nums">
                          {selectedObject.item.coordinates}
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-mono text-slate-400 mb-1">Agent Rationale</p>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        {selectedObject.item.rationale}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-mono text-slate-400 mb-1">Recommended Response</p>
                      <p className="text-xs font-medium text-cyan-200">
                        {selectedObject.item.recommendedUnit}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToMission(selectedObject.item.id)}
                      className="w-full py-2.5 px-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Open in ResQ Mission Planner
                    </button>
                  </div>
                )}

                {selectedObject.kind === 'building' && (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-amber-300">
                      Structure Assessment · {selectedObject.item.confidence}% confidence
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedObject.item.label}
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs bg-indigo-950/65 rounded-lg p-3 border border-slate-800">
                      <div>
                        <span className="text-slate-400 block">Damage State</span>
                        <span className="font-mono text-white capitalize">
                          {isBeforePhase ? 'Intact' : selectedObject.item.status}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Est. Occupants</span>
                        <span className="font-mono text-white tabular-nums">
                          {selectedObject.item.occupantEstimate}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">
                      Type: {selectedObject.item.structureType}
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {selectedObject.item.notes}
                    </p>
                  </div>
                )}

                {selectedObject.kind === 'entity' && (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-rose-300">
                      Detected Object Cluster · {selectedObject.item.urgency.toUpperCase()} Urgency
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedObject.item.label}
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs bg-indigo-950/65 rounded-lg p-3 border border-slate-800">
                      <div>
                        <span className="text-slate-400 block">Detected Count</span>
                        <span className="font-mono text-white font-semibold tabular-nums">
                          {selectedObject.item.count}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Location</span>
                        <span className="font-mono text-cyan-300 text-[11px] tabular-nums">
                          {selectedObject.item.coordinates}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {selectedObject.item.notes}
                    </p>
                  </div>
                )}

                {selectedObject.kind === 'road' && (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-emerald-300">
                      Road Accessibility Segment
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedObject.item.name}
                    </h3>
                    <p className="text-xs font-mono text-slate-200">
                      Condition:{' '}
                      <span className="uppercase">
                        {isBeforePhase ? 'passable' : selectedObject.item.status}
                      </span>
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {selectedObject.item.notes}
                    </p>
                  </div>
                )}

                {selectedObject.kind === 'region' && (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-cyan-300">
                      Affected Zone · {selectedObject.item.areaSqKm} km²
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedObject.item.label}
                    </h3>
                    <p className="text-xs font-mono text-amber-300">
                      Severity: {selectedObject.item.severity.toUpperCase()} ·{' '}
                      {selectedObject.item.depthOrIntensity}
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {selectedObject.item.rationale}
                    </p>
                  </div>
                )}

                {selectedObject.kind === 'facility' && (
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-blue-300">
                      Emergency Facility · {selectedObject.item.type.toUpperCase()}
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedObject.item.name}
                    </h3>
                    <p className="text-xs font-mono text-emerald-300">
                      Status: {selectedObject.item.status} · {selectedObject.item.capacity}
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {selectedObject.item.notes}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
                    <Activity className="w-4 h-4 shrink-0" />
                    <span>AI Situational Briefing</span>
                  </div>
                  <Eye className="w-4 h-4 text-slate-500" />
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeScenario.executiveSummary}
                </p>

                <div className="space-y-2 pt-2">
                  <p className="text-xs font-mono text-slate-400">Priority Rescue Zones</p>
                  {activeScenario.rescueZones.map((zone) => (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => onSelectObject({ kind: 'rescueZone', item: zone })}
                      className="w-full text-left rounded-lg border border-slate-800 bg-indigo-950/65 hover:border-cyan-400/50 p-3 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span
                          className={
                            zone.priority === 'P1'
                              ? 'text-rose-300 font-semibold'
                              : 'text-amber-300 font-semibold'
                          }
                        >
                          {zone.priority} Criticality
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          ~{zone.estimatedVictims} civilians
                        </span>
                      </div>
                      <p className="text-xs font-medium text-white truncate">{zone.title}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onJumpToMission()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
              >
                {activeScenario.disasterType.toLowerCase().includes('fire') ? (
                  <Flame className="w-4 h-4 text-amber-300" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-cyan-300" />
                )}
                <span>Convert Findings to Mission Plan</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
