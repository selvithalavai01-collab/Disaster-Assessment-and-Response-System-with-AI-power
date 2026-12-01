import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Film,
  Loader2,
  Pause,
  Play,
  Upload,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';
import {
  computeResqPriorityIndex,
  downloadAssessmentJson,
  downloadDetectionsCsv,
  downloadGeoJson,
  downloadMapVisualizationPng,
  downloadPdfReport,
} from '../utils/exports';

interface VideoAndReportCenterProps {
  scenario: DisasterScenario;
  meanErrorMeters: number | null;
  onVideoLoadedStateChange: (loaded: boolean) => void;
}

export const VideoAndReportCenter: React.FC<VideoAndReportCenterProps> = ({
  scenario,
  meanErrorMeters,
  onVideoLoadedStateChange,
}) => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(12);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const priorityResults = computeResqPriorityIndex(scenario);

  // Demo simulated playback timer when no local MP4/WebM is loaded
  useEffect(() => {
    if (videoUrl || !isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((t) => (t >= duration ? 0 : Number((t + 0.5).toFixed(1))));
    }, 500);
    return () => window.clearInterval(id);
  }, [videoUrl, isPlaying, duration]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const handleVideoFile = (file: File | undefined) => {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const nextUrl = URL.createObjectURL(file);
    setVideoUrl(nextUrl);
    setVideoName(file.name);
    setCurrentTime(0);
    setIsPlaying(false);
    setExportStatus(null);
    onVideoLoadedStateChange(true);
  };

  const togglePlay = () => {
    if (videoRef.current && videoUrl) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const stepFrame = (deltaSeconds: number) => {
    if (videoRef.current && videoUrl) {
      videoRef.current.pause();
      setIsPlaying(false);
      const next = Math.max(0, Math.min(videoRef.current.duration || 10, videoRef.current.currentTime + deltaSeconds));
      videoRef.current.currentTime = next;
      setCurrentTime(next);
    } else {
      setIsPlaying(false);
      setCurrentTime((t) => Math.max(0, Math.min(duration, Number((t + deltaSeconds).toFixed(1)))));
    }
  };

  const handleExportAnnotatedVideo = async () => {
    setExportStatus(null);
    if (!videoRef.current || !videoUrl) {
      // Export clean annotated frame PNG when using demo still frame
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 0, 0, 1280, 720);
        scenario.detectedObjects.forEach((obj) => {
          const [ymin, xmin, ymax, xmax] = obj.bbox;
          const x = (xmin / 100) * 1280;
          const y = (ymin / 100) * 720;
          const w = ((xmax - xmin) / 100) * 1280;
          const h = ((ymax - ymin) / 100) * 720;
          ctx.strokeStyle = obj.objectClass === 'person' ? '#fb7185' : '#22d3ee';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, w, h);
          ctx.fillStyle = '#050914';
          ctx.fillRect(x, Math.max(0, y - 22), 210, 22);
          ctx.fillStyle = '#22d3ee';
          ctx.font = 'bold 12px monospace';
          ctx.fillText(`${obj.objectClass} (${obj.confidence}%)`, x + 6, Math.max(15, y - 6));
        });
        canvas.toBlob((blob) => {
          if (!blob) {
            setExportStatus('Unable to encode annotated PNG in browser canvas.');
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${scenario.sectorCode.toLowerCase()}-annotated-frame.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(url), 1200);
          setExportStatus('Annotated keyframe PNG exported. Upload an MP4/WebM to record a full annotated video.');
        }, 'image/png');
      };
      img.onerror = () => {
        setExportStatus('Frame export failed while decoding source image.');
      };
      img.src = scenario.duringImageUrl;
      return;
    }

    // Record real WebM clip with burned-in detection overlays when video file is loaded
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof MediaRecorder === 'undefined') {
      setExportStatus('Browser MediaRecorder unavailable for WebM encoding.');
      return;
    }

    setIsExportingVideo(true);
    const stream = canvas.captureStream(24);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resqverse-annotated-${Date.now()}.webm`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
      setIsExportingVideo(false);
      setExportStatus('Annotated WebM video clip exported with live detection overlays.');
    };

    video.currentTime = 0;
    await video.play();
    recorder.start();

    const startMs = performance.now();
    const drawFrame = () => {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (showOverlay) {
        scenario.detectedObjects.forEach((obj) => {
          const [ymin, xmin, ymax, xmax] = obj.bbox;
          const x = (xmin / 100) * canvas.width;
          const y = (ymin / 100) * canvas.height;
          const w = ((xmax - xmin) / 100) * canvas.width;
          const h = ((ymax - ymin) / 100) * canvas.height;
          ctx.strokeStyle = obj.objectClass === 'person' ? '#fb7185' : '#22d3ee';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x, y, w, h);
          ctx.fillStyle = 'rgba(5,9,20,0.85)';
          ctx.fillRect(x, Math.max(0, y - 18), 165, 18);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '11px monospace';
          ctx.fillText(`${obj.objectClass} ${obj.confidence}%`, x + 4, Math.max(12, y - 5));
        });
      }
      ctx.fillStyle = 'rgba(5,9,20,0.8)';
      ctx.fillRect(12, 12, 260, 24);
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`RESQVERSE AI  T+${video.currentTime.toFixed(2)}s`, 20, 28);

      if (performance.now() - startMs < 3500 && !video.ended) {
        requestAnimationFrame(drawFrame);
      } else {
        video.pause();
        recorder.stop();
      }
    };
    requestAnimationFrame(drawFrame);
  };

  return (
    <section
      id="video-report-center"
      className="scroll-mt-20 border-t border-cyan-400/25 bg-gradient-to-b from-[#0F2954] to-[#13285C] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Film className="w-4 h-4 shrink-0" />
              <span>Annotated Video Workspace &amp; Report Generation</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              UAV Video Frame Inspector &amp; Multi-Format Report Export
            </h2>
            <p className="text-sm text-slate-400">
              Scrub drone reconnaissance footage frame-by-frame with toggleable detection overlays,
              or preview and export the complete assessment report in PDF, CSV, JSON, GeoJSON, and
              Map PNG formats.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => handleVideoFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{videoName ? `Loaded: ${videoName}` : 'Load Local UAV Video'}</span>
            </button>

            <button
              type="button"
              disabled={isExportingVideo}
              onClick={handleExportAnnotatedVideo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Encoding WebM...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>{videoUrl ? 'Export Annotated WebM' : 'Export Annotated Frame'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {exportStatus && (
          <p className="text-xs font-mono text-emerald-300">{exportStatus}</p>
        )}

        {/* Video Analysis Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-xl border border-cyan-500/20 bg-[#162D60] overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800 bg-indigo-950/65 text-xs font-mono">
              <span className="text-cyan-300">
                {videoUrl ? `Live Video Stream: ${videoName}` : 'Demo Recon Frame Scrubber'}
              </span>
              <span className="text-slate-300 tabular-nums">
                Timestamp: {currentTime.toFixed(1)}s / {duration.toFixed(1)}s
              </span>
            </div>

            <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
              {videoUrl ? (
                <video
                  ref={videoRef}
                  src={videoUrl}
                  playsInline
                  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 10)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onEnded={() => setIsPlaying(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={scenario.duringImageUrl}
                  alt={`Video recon frame for ${scenario.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}

              {showOverlay &&
                scenario.detectedObjects.map((obj) => {
                  const [ymin, xmin, ymax, xmax] = obj.bbox;
                  return (
                    <div
                      key={obj.id}
                      style={{
                        top: `${ymin}%`,
                        left: `${xmin}%`,
                        height: `${Math.max(4, ymax - ymin)}%`,
                        width: `${Math.max(4, xmax - xmin)}%`,
                      }}
                      className="absolute border-2 border-cyan-400 bg-cyan-400/10 pointer-events-none"
                    >
                      <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded-xs bg-slate-950/90 border border-cyan-400/50 text-[10px] font-mono text-cyan-200 whitespace-nowrap">
                        {obj.objectClass} · {obj.confidence}%
                      </span>
                    </div>
                  );
                })}
            </div>

            {/* Frame Navigation & Overlay Controls */}
            <div className="p-4 border-t border-slate-800 bg-indigo-950/65 space-y-3">
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={currentTime}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setCurrentTime(next);
                  if (videoRef.current && videoUrl) videoRef.current.currentTime = next;
                }}
                aria-label="Video frame scrubber"
                className="w-full resq-slider"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepFrame(-0.5)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev Frame</span>
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepFrame(0.5)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                  >
                    <span>Next Frame</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOverlay((v) => !v)}
                  className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                >
                  {showOverlay ? 'Overlays: ON' : 'Overlays: OFF'}
                </button>
              </div>
            </div>
          </div>

          {/* Detection Summary & Quick Export Deck */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#162D60] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <p className="text-xs font-mono text-cyan-300">Frame Detection Summary</p>
                <h3 className="text-base font-semibold text-white mt-0.5">
                  Tracked Objects &amp; Export Package
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                  <span className="text-slate-400 block">Tracked Objects</span>
                  <span className="font-mono text-xl font-bold text-white tabular-nums">
                    {scenario.detectedObjects.length}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                  <span className="text-slate-400 block">Persons Flagged</span>
                  <span className="font-mono text-xl font-bold text-rose-300 tabular-nums">
                    {scenario.kpis.detectedPersonsAtRisk}
                  </span>
                </div>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto resq-scroll pr-1">
                {scenario.detectedObjects.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between text-xs rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                  >
                    <span className="text-slate-200 truncate pr-2">{o.label}</span>
                    <span className="font-mono text-cyan-300 tabular-nums shrink-0">
                      {o.confidence}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-2.5">
              <p className="text-xs font-mono text-slate-400">One-Click Export Suite</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => downloadPdfReport(scenario, priorityResults, meanErrorMeters)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadDetectionsCsv(scenario)}
                  className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 cursor-pointer"
                >
                  CSV Records
                </button>
                <button
                  type="button"
                  onClick={() => downloadAssessmentJson(scenario, priorityResults)}
                  className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 cursor-pointer"
                >
                  JSON Report
                </button>
                <button
                  type="button"
                  onClick={() => downloadGeoJson(scenario)}
                  className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 cursor-pointer"
                >
                  GeoJSON
                </button>
                <button
                  type="button"
                  onClick={() => downloadMapVisualizationPng(scenario)}
                  className="col-span-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 cursor-pointer"
                >
                  Export Map Visualization PNG
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Structured Disaster Assessment Report Preview */}
        <div className="rounded-xl border border-slate-800 bg-[#162D60] p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-mono text-cyan-300">Live Report Preview</p>
              <h3 className="text-xl font-bold text-white mt-0.5">
                RESQVERSE AI Disaster Assessment Dossier — {scenario.sectorCode}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => downloadPdfReport(scenario, priorityResults, meanErrorMeters)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Full PDF Report</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">01. Mission Overview</p>
              <p className="text-white font-semibold">{scenario.title}</p>
              <p className="text-slate-400">{scenario.disasterType} · {scenario.missionStatusLabel}</p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">02. Affected Area Summary</p>
              <p className="text-white font-semibold tabular-nums">
                {scenario.kpis.affectedAreaSqKm} km² Impacted
              </p>
              <p className="text-slate-400">
                {scenario.affectedRegions.map((r) => r.label).join('; ')}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">03. Object Detection Results</p>
              <p className="text-white font-semibold tabular-nums">
                {scenario.detectedObjects.length} bounding boxes · {scenario.kpis.detectedVehicles} vehicles
              </p>
              <p className="text-slate-400">
                {scenario.kpis.detectedPersonsAtRisk} estimated persons at risk
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">04. Damage Assessment</p>
              <p className="text-white font-semibold tabular-nums">
                {scenario.kpis.damagedStructures} affected structures
              </p>
              <p className="text-slate-400">
                {scenario.kpis.accessibleRoadPct}% road network passable
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">05. Geospatial Records</p>
              <p className="text-white font-semibold">
                {scenario.hasGeoreference ? 'GNSS Orthorectified' : 'Pixel Space Only'}
              </p>
              <p className="text-slate-400">{scenario.boundingBoxLabel}</p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">06. Priority Locations</p>
              <p className="text-white font-semibold">
                Top: {priorityResults[0]?.title ?? 'Sector Alpha'}
              </p>
              <p className="text-slate-400 tabular-nums">
                Score {priorityResults[0]?.score ?? 0}/100 ({priorityResults[0]?.level ?? 'High'})
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">07. Emergency Recommendations</p>
              <p className="text-white font-semibold tabular-nums">
                {scenario.missionTasks.length} decision-support tasks
              </p>
              <p className="text-slate-400">
                {scenario.missionTasks[0]?.title ?? 'Immediate sector triage'}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-cyan-300">08. Accuracy Evaluation</p>
              <p className="text-white font-semibold tabular-nums">
                {meanErrorMeters !== null ? `${meanErrorMeters.toFixed(2)} m mean error` : 'Unmeasured'}
              </p>
              <p className="text-slate-400">
                {meanErrorMeters !== null
                  ? meanErrorMeters <= 10
                    ? 'Within ≤10m target threshold'
                    : 'Exceeds 10m target threshold'
                  : 'Supply ground-truth coords to measure'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
