import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardList,
  Copy,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Link2,
  MapPin,
} from 'lucide-react';
import type { DisasterScenario, MissionTask } from '../types/disaster';
import {
  computeResqPriorityIndex,
  createScenarioDownloadLinks,
  type DownloadFormatId,
  type ScenarioDownloadLinkEntry,
} from '../utils/exports';

interface DownloadLinkBarProps {
  id?: string;
  scenario: DisasterScenario;
  tasks: MissionTask[];
  meanErrorMeters: number | null;
}

const FORMAT_META: Array<{
  id: DownloadFormatId;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  classes: string;
}> = [
  {
    id: 'pdf',
    label: 'PDF Report',
    sub: '8-section dossier',
    icon: FileText,
    classes:
      'bg-gradient-to-br from-cyan-500 to-teal-600 hover:from-cyan-400 hover:to-teal-500 border-cyan-300/70 text-white shadow-lg shadow-cyan-500/25',
  },
  {
    id: 'geojson',
    label: 'GeoJSON Layer',
    sub: 'GIS map coordinates',
    icon: MapPin,
    classes:
      'bg-gradient-to-br from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 border-emerald-300/70 text-white shadow-lg shadow-emerald-500/25',
  },
  {
    id: 'csv',
    label: 'CSV Detections',
    sub: 'Tabular records',
    icon: FileSpreadsheet,
    classes:
      'bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 border-blue-300/70 text-white shadow-lg shadow-blue-500/25',
  },
  {
    id: 'json',
    label: 'JSON Telemetry',
    sub: 'Full API payload',
    icon: FileJson,
    classes:
      'bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 border-amber-300/70 text-white shadow-lg shadow-amber-500/25',
  },
  {
    id: 'png',
    label: 'Map Snapshot PNG',
    sub: 'Tactical vector render',
    icon: ImageIcon,
    classes:
      'bg-gradient-to-br from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 border-violet-300/70 text-white shadow-lg shadow-violet-500/25',
  },
  {
    id: 'md',
    label: 'Action Plan (.md)',
    sub: 'Dispatch checklist',
    icon: ClipboardList,
    classes:
      'bg-gradient-to-br from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 border-rose-300/70 text-white shadow-lg shadow-rose-500/25',
  },
];

export const DownloadLinkBar: React.FC<DownloadLinkBarProps> = ({
  id = 'download-link-bar',
  scenario,
  tasks,
  meanErrorMeters,
}) => {
  const [recentExport, setRecentExport] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [downloadLinks, setDownloadLinks] = useState<Record<
    DownloadFormatId,
    ScenarioDownloadLinkEntry
  > | null>(null);

  const priorityResults = useMemo(() => computeResqPriorityIndex(scenario), [scenario]);

  useEffect(() => {
    const bundle = createScenarioDownloadLinks(
      scenario,
      priorityResults,
      tasks,
      meanErrorMeters
    );
    setDownloadLinks(bundle.links);
    return () => {
      bundle.revokeAll();
    };
  }, [scenario, priorityResults, tasks, meanErrorMeters]);

  const handleLinkClick = (label: string, hasUrl: boolean, e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!hasUrl) {
      e.preventDefault();
      return;
    }
    setRecentExport(label);
    window.setTimeout(() => {
      setRecentExport((prev) => (prev === label ? null : prev));
    }, 2600);
  };

  const handleCopyWebsiteLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2400);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2400);
    }
  };

  return (
    <section
      id={id}
      className="scroll-mt-20 border-y border-sky-400/25 bg-gradient-to-r from-[#13295C] via-[#1B2B6B] to-[#11355E] py-7"
      aria-label="Multi-Colored Disaster Assessment Download Link Bar"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Database className="w-4 h-4 text-cyan-300 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Multi-Format Download Link Bar
            </h2>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-mono text-cyan-200">{scenario.sectorCode}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {recentExport ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 font-semibold">
                <Check className="w-4 h-4" />
                <span>Downloaded: {recentExport}</span>
              </div>
            ) : (
              <p className="text-xs text-sky-200/90 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>Direct download links for PDF, GeoJSON, CSV, JSON, PNG &amp; Action Plan</span>
              </p>
            )}

            <button
              type="button"
              onClick={handleCopyWebsiteLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-300/50 bg-cyan-400/15 hover:bg-cyan-400/25 text-xs font-semibold text-cyan-100 transition-colors cursor-pointer"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-emerald-200">Copied URL!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Copy Website Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {FORMAT_META.map((item) => {
            const Icon = item.icon;
            const entry = downloadLinks?.[item.id];
            return (
              <a
                key={item.id}
                href={entry?.url || '#'}
                download={entry?.filename || `${scenario.sectorCode.toLowerCase()}-${item.id}`}
                onClick={(e) => handleLinkClick(item.label, Boolean(entry?.url), e)}
                aria-disabled={!entry?.url}
                className={`group block rounded-xl border px-3.5 py-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${item.classes}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-4 h-4 shrink-0 text-white" />
                  <Download className="w-3.5 h-3.5 text-white/85 group-hover:translate-y-0.5 transition-transform" />
                </div>
                <p className="mt-2 text-xs font-bold text-white leading-tight">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-white/90 truncate">{item.sub}</p>
                <p className="mt-1 text-[10px] font-mono text-white/75 truncate">
                  {entry?.filename ?? `${scenario.sectorCode.toLowerCase()}.${item.id}`}
                </p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
