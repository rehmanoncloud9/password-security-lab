import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  Search,
  SlidersHorizontal,
  Sun,
  Moon,
  BookOpen,
  ChevronRight,
  Menu,
  X,
  FlaskConical,
  Lock,
} from "lucide-react";
import { NAVIGATION, TOP_NAVIGATION } from "../app/navigation.js";
import type { ApiHealth, PageId } from "../app/types.js";

interface AppShellProps {
  readonly page: PageId;
  readonly onNavigate: (page: PageId) => void;
  readonly theme: "light" | "dark";
  readonly onToggleTheme: () => void;
  readonly reducedMotion?: boolean;
  readonly onOpenSettings?: () => void;
  readonly api: ApiHealth | null;
  readonly apiError: string;
  readonly children: ReactNode;
  readonly rightPanel: ReactNode;
  readonly bottomPanels: ReactNode;
}

const TOP_GROUPS: Record<string, readonly PageId[]> = {
  Intelligence: ["analysis", "policy", "reuse"],
  Generator: ["generator"],
  "Hashing Lab": ["hashing"],
  "Attack Sim": ["attack"],
  Benchmarks: ["benchmarks"],
  Reports: ["reports"],
};

export function BrandLogo() {
  return (
    <span className="brand-symbol" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect
          x="3.25"
          y="3.25"
          width="17.5"
          height="17.5"
          rx="5.5"
          stroke="url(#psw-frame)"
          strokeWidth="1.6"
        />
        <path
          d="M12 7.25A4.75 4.75 0 1 0 16.75 12"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="1.85" fill="url(#psw-core)" />
        <path
          d="M12 13.85V16.75"
          stroke="url(#psw-core)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="psw-frame" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
            <stop stopColor="#60A5FA" />
            <stop offset="1" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id="psw-core" x1="10" y1="10" x2="14" y2="17" gradientUnits="userSpaceOnUse">
            <stop stopColor="#93C5FD" />
            <stop offset="1" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}

export function AppShell({
  page,
  onNavigate,
  theme,
  onToggleTheme,
  reducedMotion = false,
  onOpenSettings,
  api,
  apiError,
  children,
  rightPanel,
  bottomPanels,
}: AppShellProps) {
  const [query, setQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const cursorRaf = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cursorRaf.current !== null) window.cancelAnimationFrame(cursorRaf.current);
    };
  }, []);

  function handleAppPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion || !appRef.current) return;
    const x = event.clientX;
    const y = event.clientY;
    if (cursorRaf.current !== null) window.cancelAnimationFrame(cursorRaf.current);
    cursorRaf.current = window.requestAnimationFrame(() => {
      if (!appRef.current) return;
      appRef.current.style.setProperty("--cursor-x", `${x}px`);
      appRef.current.style.setProperty("--cursor-y", `${y}px`);
    });
  }

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
      if (event.key === "Escape" && mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [mobileNavOpen]);

  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return [];
    return NAVIGATION.filter((item) =>
      `${item.label} ${item.description}`.toLocaleLowerCase().includes(normalized),
    ).slice(0, 5);
  }, [query]);

  const activeTop = TOP_NAVIGATION.find((item) => TOP_GROUPS[item.label]?.includes(page))?.label;
  const activeNav = NAVIGATION.find((item) => item.id === page);
  const isResearchDomain = activeNav?.group === "RESEARCH LAB";

  function handleNavigate(next: PageId) {
    onNavigate(next);
    setMobileNavOpen(false);
  }

  function selectSearchResult(result: (typeof NAVIGATION)[number] | undefined) {
    if (!result) return;
    handleNavigate(result.id);
    setQuery("");
  }

  return (
    <div
      ref={appRef}
      onPointerMove={handleAppPointerMove}
      className={`application theme-${theme}${reducedMotion ? " reduce-motion" : ""}`}
    >
      <a className="skip-link" href="#main-content">
        Skip to workbench content
      </a>

      {/* Top Glass Navigation Bar */}
      <header className="global-header">
        <div className="header-left-zone">
          <button
            type="button"
            className="mobile-nav-toggle icon-action"
            aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((current) => !current)}
          >
            {mobileNavOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          <button
            type="button"
            className="product-brand"
            onClick={() => handleNavigate("analysis")}
            aria-label="Password Security Workbench home"
          >
            <BrandLogo />
            <span className="brand-copy">
              <strong>Password Security Workbench</strong>
              <small>Privacy-First Security Engineering</small>
            </span>
          </button>
        </div>

        {/* Center Segmented Navigation */}
        <nav className="top-navigation" aria-label="Primary sections">
          {TOP_NAVIGATION.map((item) => {
            const navMeta = NAVIGATION.find((n) => n.id === item.page);
            const NavIcon = navMeta?.icon;
            return (
              <button
                type="button"
                key={item.label}
                className={`top-nav-link ${activeTop === item.label ? "is-active" : ""}`}
                aria-current={activeTop === item.label ? "page" : undefined}
                onClick={() => handleNavigate(item.page)}
              >
                {NavIcon && <NavIcon size={14} aria-hidden="true" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Tools */}
        <div className="header-tools">
          <div className="global-search">
            <Search size={13} className="search-icon" aria-hidden="true" />
            <input
              ref={searchInput}
              aria-label="Search workbench modules"
              placeholder="Search modules..."
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") selectSearchResult(results[0]);
                if (event.key === "Escape") setQuery("");
              }}
            />
            <kbd>Ctrl K</kbd>
            {query && (
              <div className="search-results" role="listbox" aria-label="Matching modules">
                {results.length > 0 ? (
                  results.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        type="button"
                        role="option"
                        key={item.id}
                        onClick={() => selectSearchResult(item)}
                      >
                        <Icon size={15} aria-hidden="true" />
                        <span>
                          <strong>{item.label}</strong>
                          <small>{item.description}</small>
                        </span>
                        <ChevronRight size={13} aria-hidden="true" />
                      </button>
                    );
                  })
                ) : (
                  <p>No module matches “{query}”.</p>
                )}
              </div>
            )}
          </div>

          <button
            className="icon-action"
            type="button"
            onClick={() => handleNavigate("learning")}
            aria-label="Open engineering guides"
            title="Engineering Guides"
          >
            <BookOpen size={15} />
          </button>

          <button
            className={`theme-celestial-toggle is-${theme}`}
            type="button"
            role="switch"
            aria-checked={theme === "dark"}
            onClick={onToggleTheme}
            aria-label={`Settings: switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            <span className="celestial-track-icons" aria-hidden="true">
              <Sun size={12} className="celestial-sun" />
              <Moon size={12} className="celestial-moon" />
            </span>
            <span className="celestial-orb" aria-hidden="true">
              {theme === "light" ? <Sun size={12} /> : <Moon size={12} />}
            </span>
          </button>

          {onOpenSettings && (
            <button
              className="icon-action"
              type="button"
              onClick={onOpenSettings}
              aria-label="Open workbench preferences"
              title="Preferences & Session"
            >
              <SlidersHorizontal size={15} />
            </button>
          )}

          <div
            className={`local-session-badge ${isResearchDomain ? "is-research" : "is-personal"}`}
            title={
              isResearchDomain
                ? "Research Lab: synthetic targets only via loopback API"
                : "Personal Tools: 100% local browser execution"
            }
          >
            {isResearchDomain ? (
              <>
                <FlaskConical size={13} aria-hidden="true" />
                <span>Synthetic Lab</span>
              </>
            ) : (
              <>
                <Lock size={13} aria-hidden="true" />
                <span>On-Device</span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Workbench */}
      <div className="application-body">
        {mobileNavOpen && (
          <div
            className="sidebar-backdrop"
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        <aside
          className={`sidebar ${mobileNavOpen ? "is-open" : ""}`}
          aria-label="Laboratory navigation"
        >
          {/* Group 1: Personal Tools (100% Client-Side) */}
          <div className="navigation-group">
            <div className="group-header">
              <h2>PERSONAL TOOLS</h2>
              <span className="domain-pill domain-personal">On-Device</span>
            </div>
            <nav aria-label="PERSONAL TOOLS">
              {NAVIGATION.filter((item) => item.group === "PERSONAL TOOLS").map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`sidebar-link ${page === item.id ? "is-active" : ""}`}
                    aria-current={page === item.id ? "page" : undefined}
                    title={item.description}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Group 2: Research Lab (Synthetic Only · Python Loopback) */}
          <div className="navigation-group">
            <div className="group-header">
              <h2>RESEARCH LAB</h2>
              <span className="domain-pill domain-research">Synthetic</span>
            </div>
            <nav aria-label="RESEARCH LAB">
              {NAVIGATION.filter((item) => item.group === "RESEARCH LAB").map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`sidebar-link ${page === item.id ? "is-active" : ""}`}
                    aria-current={page === item.id ? "page" : undefined}
                    title={item.description}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Group 3: Documentation & Architecture */}
          <div className="navigation-group">
            <div className="group-header">
              <h2>ARCHITECTURE &amp; GUIDES</h2>
            </div>
            <nav aria-label="ARCHITECTURE AND GUIDES">
              {NAVIGATION.filter((item) => item.group === "DOCUMENTATION").map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`sidebar-link ${page === item.id ? "is-active" : ""}`}
                    aria-current={page === item.id ? "page" : undefined}
                    title={item.description}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Privacy by Design & Local Lab Service Card */}
          <div className="sidebar-resource-card privacy-design-card">
            <svg className="privacy-dome-art" viewBox="0 0 220 56" aria-hidden="true">
              <defs>
                <radialGradient id="sbDomeGlow" cx="50%" cy="85%" r="60%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                  <stop offset="65%" stopColor="#2563eb" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#090e1a" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="110" cy="48" rx="95" ry="42" fill="url(#sbDomeGlow)" />
              <path d="M 55 52 A 55 44 0 0 1 165 52" fill="none" stroke="rgba(125, 211, 252, 0.45)" strokeWidth="1.2" />
              <path d="M 74 52 A 36 28 0 0 1 146 52" fill="none" stroke="rgba(56, 189, 248, 0.35)" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="12" y1="52" x2="208" y2="52" stroke="rgba(148, 197, 255, 0.22)" strokeWidth="1" />
            </svg>
            <div className="privacy-card-hero">
              <span className="privacy-lock-tile" aria-hidden="true">
                <Lock size={16} />
              </span>
              <div>
                <strong>Privacy by Design</strong>
                <p>Your passwords are analyzed entirely on this device.</p>
              </div>
            </div>
            <div className="resource-state">
              <span className={`service-dot ${api ? "is-online" : "is-offline"}`} />
              <span>{api ? `Research API online · ${api.cpuPercent.toFixed(0)}% CPU` : "Research API offline"}</span>
            </div>
          </div>
        </aside>

        {/* Primary Workspace */}
        <div className="work-area">
          <div className="work-top">
            <main className="workspace" id="main-content" tabIndex={-1}>
              <div className="workspace-scene" key={page}>
                {children}
              </div>
            </main>
            <aside className="operations-rail is-collapsed" aria-label="Workbench operations">
              {rightPanel}
            </aside>
          </div>
          <section className={`lower-panels ${page === "overview" ? "" : "is-hidden-on-overview"}`} aria-label="Workbench status and actions">
            {bottomPanels}
          </section>
        </div>
      </div>

      <footer className="status-bar" aria-label="Application status">
        <div>
          <span className={`status-indicator ${api ? "is-online" : apiError ? "is-offline" : "is-checking"}`} />
          {api ? "RESEARCH LAB ONLINE" : apiError ? "PERSONAL TOOLS READY · LAB API OFFLINE" : "CHECKING LAB API"}
        </div>
        <span className="status-divider" />
        <span>ON-DEVICE ANALYSIS</span>
        <span className="status-spacer" />
        <span>ZERO TELEMETRY</span>
        <span className="status-divider" />
        <span>NO PERSISTENT SECRETS</span>
      </footer>
    </div>
  );
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unavailable";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB", "TiB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}
