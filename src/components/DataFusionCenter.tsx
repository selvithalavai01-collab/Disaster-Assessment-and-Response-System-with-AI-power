import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  Database,
  Info,
  Layers,
  Radio,
  Upload,
  XCircle,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';

interface DataFusionCenterProps {
  scenario: DisasterScenario;
  hasUploadedVideo: boolean;
}

interface DataSourceStatus {
  id: string;
  name: string;
  category: string;
  available: boolean;
  sourceDetail: string;
}

export const DataFusionCenter: React.FC<DataFusionCenterProps> = ({
  scenario,
  hasUploadedVideo,
}) => {
  const [showSarInfo, setShowSarInfo] = useState(true);
  const [customPopulationFeed, setCustomPopulationFeed] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const hasDistinctBefore = scenario.beforeImageUrl !== scenario.duringImageUrl;

  const sources: DataSourceStatus[] = [
    {
      id: 'sat',
      name: 'Satellite Imagery',
      category: 'Optical / Earth Observation',
      available: !scenario.isCustomUpload || scenario.sourcePlatform.toLowerCase().includes('satellite'),
      sourceDetail: scenario.isCustomUpload
        ? 'Uploaded Aerial Frame (Sample Sat Feed Offline)'
        : 'Demo Sentinel-2 Optical Composite',
    },
    {
      id: 'uav',
      name: 'UAV / Drone Imagery',
      category: 'Low-Altitude Reconnaissance',
      available: true,
      sourceDetail: scenario.sourcePlatform,
    },
    {
      id: 'video',
      name: 'Video Frames',
      category: 'Motion / Temporal Stream',
      available: hasUploadedVideo || scenario.sourcePlatform.toLowerCase().includes('video'),
      sourceDetail: hasUploadedVideo
        ? 'Live Uploaded Drone Video Stream'
        : 'Not Attached (Upload MP4/WebM in Video Center)',
    },
    {
      id: 'gis',
      name: 'Geographic Information Systems (GIS)',
      category: 'Vector Polygons & Boundaries',
      available: scenario.hasGeoreference,
      sourceDetail: scenario.hasGeoreference
        ? 'WGS84 Orthorectified GIS Layer'
        : 'Missing GNSS Reference (Pixel-Space Only)',
    },
    {
      id: 'roads',
      name: 'Road Networks',
      category: 'OpenStreetMap & Corridor Graph',
      available: scenario.roadSegments.length > 0,
      sourceDetail: `${scenario.roadSegments.length} corridor segments evaluated`,
    },
    {
      id: 'population',
      name: 'Population Data',
      category: 'Exposure & Density Estimates',
      available: true,
      sourceDetail: customPopulationFeed
        ? `Custom Feed: ${customPopulationFeed}`
        : `Estimated ${scenario.kpis.detectedPersonsAtRisk} civilians in sector (Demo Estimate)`,
    },
    {
      id: 'hospitals',
      name: 'Hospital & Shelter Locations',
      category: 'Critical Facilities Registry',
      available: scenario.facilities.length > 0,
      sourceDetail: `${scenario.facilities.length} facilities mapped with capacity telemetry`,
    },
    {
      id: 'resources',
      name: 'Emergency Resource Information',
      category: 'Units, Boats, Helicopters & Staging',
      available: scenario.missionTasks.length > 0,
      sourceDetail: `${scenario.missionTasks.length} response units assigned`,
    },
  ];

  const handleUploadCustomSource = (file: File | undefined) => {
    if (!file) return;
    setCustomPopulationFeed(`${file.name} (${Math.round(file.size / 1024)} KB)`);
  };

  return (
    <section
      id="data-fusion"
      className="scroll-mt-20 border-t border-emerald-400/25 bg-gradient-to-b from-[#0D2B4A] to-[#112754] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Database className="w-4 h-4 shrink-0" />
              <span>Satellite &amp; Multisource Data Fusion Center</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Multi-Source &amp; Multi-Temporal Intelligence Fusion
            </h2>
            <p className="text-sm text-slate-400">
              Tracks every imagery, GIS, infrastructure, population, and emergency resource feed
              powering the Digital Twin—clearly distinguishing active sources from missing feeds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,.csv,.geojson"
              className="hidden"
              onChange={(e) => handleUploadCustomSource(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-300" />
              <span>Attach Real GIS / Population Feed</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSarInfo((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                showSarInfo
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{showSarInfo ? 'Hide SAR Info Panel' : 'Show SAR Info Panel'}</span>
            </button>
          </div>
        </div>

        {/* Honest External Data API Notice */}
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 px-5 py-3.5 flex items-start gap-3 text-xs text-amber-200">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong className="font-semibold text-amber-100">
              Demonstration Data Source Transparency:
            </strong>{' '}
            Live ISRO Bhuvan / Sentinel-Hub satellite APIs are not connected via a live external
            telemetry feed in this sandbox. Preloaded scenarios use curated demonstration datasets,
            and you can replace them anytime by uploading your own imagery, video, or GeoJSON/CSV
            feeds.
          </span>
        </div>

        {/* 8-Source Availability Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sources.map((src) => (
            <div
              key={src.id}
              className={`rounded-xl border p-4 space-y-2.5 ${
                src.available
                  ? 'border-sky-400/25 bg-[#153060]'
                  : 'border-slate-700/60 bg-[#11244D]/80 opacity-90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-400">{src.category}</span>
                {src.available ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300">
                    <XCircle className="w-3.5 h-3.5" /> Missing
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-white">{src.name}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{src.sourceDetail}</p>
            </div>
          ))}
        </div>

        {/* Optional SAR Imagery Info Panel + Multi-Source Summary */}
        {showSarInfo && (
          <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-[#143366] to-[#112954] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
                <CloudOff className="w-4 h-4 shrink-0" />
                <span>All-Weather Observation · Synthetic Aperture Radar (SAR)</span>
              </div>
              <h3 className="text-lg font-semibold text-white">
                How SAR Observes Disaster Regions Under Cloud Cover &amp; at Night
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Optical satellite cameras cannot penetrate thick cyclone clouds, wildfire smoke
                plumes, or nighttime darkness. Active microwave{' '}
                <strong className="text-white">Synthetic Aperture Radar (SAR)</strong> transmits
                radar pulses that pass unimpeded through storms and smoke—detecting standing
                floodwater via specular backscatter drop and structural collapse via interferometric
                coherence loss.
              </p>
            </div>

            <div className="lg:col-span-4 rounded-lg border border-sky-400/25 bg-indigo-950/65 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-mono text-cyan-300">
                <Layers className="w-4 h-4 shrink-0" />
                <span>Fusion Readiness Status</span>
              </div>
              <div className="flex justify-between text-slate-300 pt-1">
                <span>Multi-Source Fusion</span>
                <span className="font-mono text-emerald-300">
                  {sources.filter((s) => s.available).length} / {sources.length} Sources
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Multi-Temporal Pair</span>
                <span className="font-mono text-cyan-300">
                  {hasDistinctBefore ? 'Before + During Ready' : 'Single Frame Only'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
