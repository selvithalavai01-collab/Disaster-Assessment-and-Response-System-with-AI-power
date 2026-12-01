import React from 'react';

interface TopNavProps {
  onLaunchCommand: () => void;
  onNavigate?: (sectionId: string) => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onLaunchCommand, onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-sky-400/25 bg-[#0F214D]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, 'top')}
          className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-cyan-300 via-sky-200 to-indigo-200 bg-clip-text text-transparent whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-sm cursor-pointer"
        >
          RESQVERSE AI
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-sky-100/90">
          <a
            href="#digital-twin"
            onClick={(e) => handleLinkClick(e, 'digital-twin')}
            className="hover:text-cyan-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Digital Twin
          </a>
          <a
            href="#disaster-map"
            onClick={(e) => handleLinkClick(e, 'disaster-map')}
            className="hover:text-emerald-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Geo Map
          </a>
          <a
            href="#priority-engine"
            onClick={(e) => handleLinkClick(e, 'priority-engine')}
            className="hover:text-amber-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Priority Index
          </a>
          <a
            href="#mission-planner"
            onClick={(e) => handleLinkClick(e, 'mission-planner')}
            className="hover:text-rose-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mission Planner
          </a>
          <a
            href="#download-link-bar"
            onClick={(e) => handleLinkClick(e, 'download-link-bar')}
            className="hover:text-violet-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Downloads
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLaunchCommand}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-gradient-to-r from-cyan-300 to-sky-400 hover:from-cyan-200 hover:to-sky-300 active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-cyan-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F214D]"
          >
            Launch Disaster Command
          </button>
        </div>
      </div>
    </header>
  );
};
