import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  MapPin,
} from 'lucide-react';
import type { DisasterScenario, MissionTask } from '../types/disaster';
import {
  computeResqPriorityIndex,
  createScenarioDownloadLinks,
  type DownloadFormatId,
  type ScenarioDownloadLinkEntry,
} from '../utils/exports';

interface FloatingDownloadBarProps {
  scenario: DisasterScenario;
  tasks: MissionTask[];
  meanErrorMeters: number | null;
}

const STICKY_FORMATS: Array<{
  id: DownloadFormatId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  classes: string;
}> = [
  {
    id: 'pdf',
    label: 'PDF Report',
    icon: FileText,
    classes:
      'bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950',
  },
  {
    id: 'geojson',
    label: 'GeoJSON',
    icon: MapPin,
    classes:
      'bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950',
  },
  {
    id: 'csv',
    label: 'CSV',
    icon: FileSpreadsheet,
    classes:
      'bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-400 hover:to-indigo-400 text-white',
  },
  {
    id: 'json',
    label: 'JSON',
    icon: FileJson,
    classes:
      'bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950',
  },
  {
    id: 'png',
    label: 'Map PNG',
    icon: ImageIcon,
    classes:
      'bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-400 hover:to-purple-400 text-white',
  },
  {
    id: 'md',
    label: 'Action Plan',
    icon: ClipboardList,
    classes:
      'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-400 hover:to-pink-400 text-white',
  },
];

export const FloatingDownloadBar: React.FC<FloatingDownloadBarProps> = ({
  scenario,
  tasks,
  meanErrorMeters,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [recentLabel, setRecentLabel] = useState<string | null>(null);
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

  const handleDownloadClick = (
    label: string,
    hasUrl: boolean,
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (!hasUrl) {
      e.preventDefault();
      return;
    }
    setRecentLabel(label);
    window.setTimeout(() => {
      setRecentLabel((prev) => (prev === label ? null : prev));
    }, 2400);
  };

  const handleCopyWebsiteLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    }
  };

  if (collapsed) {
    return (
      <div className="pointer-events-none fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-300/60 bg-gradient-to-r from-[#102454] to-[#173370] text-xs font-bold text-cyan-200 shadow-2xl shadow-cyan-950/60 hover:border-cyan-300 cursor-pointer"
        >
          <Download className="w-4 h-4 text-cyan-300" />
          <span>Download Link Bar ({scenario.sectorCode})</span>
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed bottom-3 inset-x-0 z-40 px-3 sm:px-6 flex justify-center"
      role="region"
      aria-label="Website Download Link Bar"
    >
      <div className="pointer-events-auto w-full max-w-[1320px] rounded-2xl border border-cyan-400/45 bg-gradient-to-r from-[#0E214F]/95 via-[#152B66]/95 to-[#102B5B]/95 backdrop-blur-md px-3.5 py-2.5 shadow-2xl shadow-slate-950/70 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-400/20 border border-cyan-300/40 text-cyan-300 shrink-0">
            <Download className="w-3.5 h-3.5" />
          </span>
          <div className="leading-tight">
            <p className="text-xs font-bold text-white flex items-center gap-2">
              <span>Website Download Link Bar</span>
              <span className="font-mono text-[11px] font-semibold text-cyan-300">
                {scenario.sectorCode}
              </span>
            </p>
            <p className="text-[11px] text-sky-200/80 hidden sm:block">
              {recentLabel ? (
                <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
                  <Check className="w-3 h-3" /> Downloaded {recentLabel}
                </span>
              ) : (
                'Direct file links + shareable link'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {STICKY_FORMATS.map((item) => {
            const Icon = item.icon;
            const entry = downloadLinks?.[item.id];
            return (
              <a
                key={item.id}
                href={entry?.url || '#'}
                download={entry?.filename || `${scenario.sectorCode.toLowerCase()}-${item.id}`}
                title={entry?.filename}
                onClick={(e) => handleDownloadClick(item.label, Boolean(entry?.url), e)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold shadow-md transition-transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap ${item.classes}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </a>
            );
          })}

          <button
            type="button"
            onClick={handleCopyWebsiteLink}
            title="Copy website URL"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-300/50 bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] sm:text-xs font-semibold text-cyan-100 cursor-pointer whitespace-nowrap"
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                <span className="text-emerald-200">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-cyan-300" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Minimize download link bar"
            title="Minimize download link bar"
            className="ml-0.5 p-1.5 rounded-lg border border-sky-400/30 bg-slate-900/70 hover:bg-slate-800 text-sky-200 hover:text-white cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
