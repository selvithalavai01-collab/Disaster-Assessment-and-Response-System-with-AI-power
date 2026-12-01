import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Compass, Layers, Play, Radar, ShieldAlert } from 'lucide-react';
import { HERO_SATELLITE_IMAGE } from '../data/scenarios';

interface HeroSectionProps {
  onLaunchCommand: () => void;
  onExploreDemo: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onLaunchCommand,
  onExploreDemo,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="top"
      className="relative scroll-mt-20 overflow-hidden border-b border-sky-400/25 bg-gradient-to-br from-[#0E2254] via-[#152B66] to-[#0D395B]"
    >
      {/* Cinematic orbital satellite flood backdrop with vibrant atmospheric color */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src={HERO_SATELLITE_IMAGE}
          alt="Orbital satellite scanning flooded metropolitan coastal estuary at twilight"
          referrerPolicy="no-referrer"
          onLoad={() => setImageLoaded(true)}
          className={`h-full w-full object-cover object-center transition-opacity duration-700 ${
            imageLoaded ? 'opacity-50' : 'opacity-0'
          }`}
        />
        {/* Measured multi-hue scrim for crisp legibility without flat black */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1E4B]/95 via-[#132961]/80 to-[#0C3559]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F2354] via-transparent to-[#112457]/60" />

        {/* Subtle animated geographic coordinate grid lines */}
        <div className="absolute inset-0 geo-grid-bg opacity-80" />

        {/* Subtle orbital satellite scan beam (compositor-only transform + opacity) */}
        <div className="animate-orbital-sweep absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-transparent via-cyan-400/15 to-cyan-300/30 border-b border-cyan-300/50" />

        {/* Precision geodetic reticle SVG overlay */}
        <svg
          className="hidden lg:block absolute right-12 top-1/2 -translate-y-1/2 w-[480px] h-[480px] opacity-40"
          viewBox="0 0 400 400"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="200" cy="200" r="170" stroke="#38BDF8" strokeWidth="0.9" strokeDasharray="4 6" />
          <circle cx="200" cy="200" r="120" stroke="#22D3EE" strokeWidth="0.9" />
          <circle cx="200" cy="200" r="64" stroke="#F59E0B" strokeWidth="0.9" strokeDasharray="2 4" />
          <line x1="200" y1="10" x2="200" y2="390" stroke="#38BDF8" strokeWidth="0.7" strokeOpacity="0.6" />
          <line x1="10" y1="200" x2="390" y2="200" stroke="#38BDF8" strokeWidth="0.7" strokeOpacity="0.6" />
          <rect x="132" y="138" width="136" height="92" stroke="#22D3EE" strokeWidth="1.2" strokeOpacity="0.8" />
          <path d="M132 152 V138 H146 M254 138 H268 V152 M132 216 V230 H146 M254 230 H268 V216" stroke="#22D3EE" strokeWidth="2" />
        </svg>
      </div>

      {/* Main Hero Content */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-6 pt-14 pb-12 lg:px-10 lg:pt-20 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-7 space-y-5"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-200 tracking-wide">
              <span className="text-cyan-300 font-semibold">RESQVERSE AI</span>
              <span aria-hidden="true" className="text-sky-400/60">·</span>
              <span className="text-sky-200">Agentic Disaster Assessment &amp; Response</span>
              <span aria-hidden="true" className="text-sky-400/60">·</span>
              <span className="text-amber-300">PromptWars × TechSpark</span>
            </div>

            <p className="text-sm sm:text-base font-semibold bg-gradient-to-r from-cyan-300 via-emerald-300 to-amber-300 bg-clip-text text-transparent tracking-wide">
              From Disaster Imagery to Life-Saving Intelligence.
            </p>

            <h1
              className="font-display font-bold tracking-tight text-white text-balance"
              style={{ fontSize: 'clamp(2.35rem, 4.3vw, 4rem)', lineHeight: 1.08 }}
            >
              See the Disaster. Understand the Impact. Save More Lives.
            </h1>

            <p className="max-w-2xl text-base sm:text-lg text-sky-100/90 leading-relaxed">
              Transform satellite and drone imagery into real-time disaster intelligence with
              collaborative AI agents. Generate interactive Digital Twins, track temporal impact,
              and dispatch prioritized rescue missions with explainable clarity.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onLaunchCommand}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 via-sky-300 to-emerald-300 hover:from-cyan-200 hover:to-emerald-200 active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-cyan-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <span>Launch Disaster Command</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600/85 to-violet-600/85 hover:from-indigo-500 hover:to-violet-500 border border-indigo-300/50 backdrop-blur-md rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-indigo-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                <Play className="w-4 h-4 text-amber-300 fill-current" />
                <span>Launch Demo</span>
              </button>
            </div>
          </motion.div>

          {/* Right Aerospace Telemetry Briefing Card */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
            className="lg:col-span-5"
          >
            <div className="rounded-xl border border-sky-400/35 bg-gradient-to-br from-[#13295E]/90 via-[#172864]/90 to-[#11365E]/90 backdrop-blur-md p-6 space-y-5 shadow-xl shadow-sky-950/40">
              <div className="flex items-center justify-between border-b border-sky-400/20 pb-4">
                <div>
                  <p className="text-xs font-mono text-cyan-300 tracking-wide">
                    Multi-Agent Earth Observation
                  </p>
                  <h2 className="text-base font-semibold text-white mt-0.5">
                    Autonomous Assessment Pipeline
                  </h2>
                </div>
                <Radar className="w-5 h-5 text-cyan-300 shrink-0" />
              </div>

              <div className="space-y-3.5 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sky-200/85">01. Vision Perception</span>
                  <span className="font-mono text-xs text-cyan-300 text-right tabular-nums">
                    Floods · Structures · Persons
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sky-200/85">02. Geospatial Mapping</span>
                  <span className="font-mono text-xs text-emerald-300 text-right tabular-nums">
                    WGS84 Sector Projection
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sky-200/85">03. Accessibility Graph</span>
                  <span className="font-mono text-xs text-amber-300 text-right tabular-nums">
                    Passable vs Blocked Corridors
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sky-200/85">04. Mission Coordinator</span>
                  <span className="font-mono text-xs text-rose-300 text-right tabular-nums">
                    P1–P3 Prioritized Dispatch
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-sky-400/20 flex items-center justify-between text-xs font-mono text-sky-200/80">
                <span>Optical · SAR · UAV Video Frames</span>
                <span className="text-emerald-300 font-semibold">Explainable Output</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column Color-Coded Operational Capabilities Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-sky-400/20">
          <div className="rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-900/55 to-sky-900/45 backdrop-blur-sm p-4">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-200">
              <Layers className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Disaster Digital Twin</span>
            </div>
            <p className="mt-2 text-xl font-semibold text-white tabular-nums">6 Interactive Layers</p>
            <p className="mt-1 text-xs text-cyan-100/80">
              Flood extents, building damage, victims, roads, facilities, and rescue zones.
            </p>
          </div>

          <div className="rounded-xl border border-indigo-400/40 bg-gradient-to-br from-indigo-900/55 to-violet-900/45 backdrop-blur-sm p-4">
            <div className="flex items-center gap-2 text-xs font-mono text-indigo-200">
              <Radar className="w-4 h-4 text-indigo-300 shrink-0" />
              <span>ResQ Intelligence Timeline</span>
            </div>
            <p className="mt-2 text-xl font-semibold text-white tabular-nums">Before · During · After</p>
            <p className="mt-1 text-xs text-indigo-100/80">
              Temporal impact scrubber and split-curtain satellite change comparison.
            </p>
          </div>

          <div className="rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-900/50 to-orange-900/40 backdrop-blur-sm p-4">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
              <span>ResQ Mission Planner</span>
            </div>
            <p className="mt-2 text-xl font-semibold text-white tabular-nums">P1 – P3 Routing</p>
            <p className="mt-1 text-xs text-amber-100/80">
              Converts AI detections into route-aware dispatch queues and unit assignments.
            </p>
          </div>

          <div className="rounded-xl border border-rose-400/40 bg-gradient-to-br from-rose-900/50 to-pink-900/40 backdrop-blur-sm p-4">
            <div className="flex items-center gap-2 text-xs font-mono text-rose-200">
              <Compass className="w-4 h-4 text-rose-300 shrink-0" />
              <span>Multimodal Ingestion</span>
            </div>
            <p className="mt-2 text-xl font-semibold text-white tabular-nums">Images &amp; UAV Video</p>
            <p className="mt-1 text-xs text-rose-100/80">
              Upload any disaster photo or drone clip for live Gemini Vision Digital Twin synthesis.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
