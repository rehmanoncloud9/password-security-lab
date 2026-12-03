import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { CheckCircle2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";

export interface SecurityGuardianProps {
  readonly hasInput: boolean;
  readonly inputLength: number;
  readonly score: 0 | 1 | 2 | 3 | 4 | null;
  readonly entropyBits: number | null;
  readonly weaknessCount: number;
  readonly topWeaknessLabel: string | null;
  readonly isTyping: boolean;
}

type GuardianPosture = "idle" | "critical" | "weak" | "moderate" | "strong" | "very-strong";

function resolvePosture(hasInput: boolean, score: 0 | 1 | 2 | 3 | 4 | null): GuardianPosture {
  if (!hasInput || score === null) return "idle";
  if (score === 0) return "critical";
  if (score === 1) return "weak";
  if (score === 2) return "moderate";
  if (score === 3) return "strong";
  return "very-strong";
}

export function SecurityGuardianScene({
  hasInput,
  inputLength,
  score,
  entropyBits,
  weaknessCount,
  topWeaknessLabel,
  isTyping,
}: SecurityGuardianProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false });
  const scanTimer = useRef<number | null>(null);
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimer.current !== null) window.clearTimeout(scanTimer.current);
      if (rafId.current !== null) window.cancelAnimationFrame(rafId.current);
    };
  }, []);

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    if (rafId.current !== null) window.cancelAnimationFrame(rafId.current);
    rafId.current = window.requestAnimationFrame(() => {
      setPointer({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
        active: true,
      });
    });
  }

  function handlePointerLeave() {
    if (rafId.current !== null) window.cancelAnimationFrame(rafId.current);
    setPointer({ x: 0, y: 0, active: false });
  }

  function triggerInteractiveScan() {
    setIsScanning(true);
    if (scanTimer.current !== null) window.clearTimeout(scanTimer.current);
    scanTimer.current = window.setTimeout(() => setIsScanning(false), 950);
  }

  const posture = resolvePosture(hasInput, score);
  const isStrong = posture === "strong" || posture === "very-strong";
  const isWeak = posture === "critical" || posture === "weak";

  const gazeX = isTyping
    ? Math.min(3.5, Math.max(-3.5, ((inputLength % 16) - 8) * 0.42))
    : pointer.active
      ? pointer.x * 4.2
      : hasInput
        ? Math.min(3.5, Math.max(-3.5, ((inputLength % 16) - 8) * 0.42))
        : 0;
  const gazeY = isTyping ? 1.4 : pointer.active ? pointer.y * 2.4 : 0;

  const intruderX =
    posture === "idle"
      ? 695
      : posture === "critical"
        ? 550
        : posture === "weak"
          ? 585
          : posture === "moderate"
            ? 645
            : posture === "strong"
              ? 725
              : 758;

  const intruderScaleX = isStrong ? -1 : 1;
  const intruderOpacity = posture === "very-strong" ? 0.65 : posture === "strong" ? 0.78 : 0.96;
  const domeStrength =
    posture === "idle"
      ? 0.55
      : posture === "critical"
        ? 0.24
        : posture === "weak"
          ? 0.42
          : posture === "moderate"
            ? 0.74
            : 1;

  const statusMeta = (() => {
    switch (posture) {
      case "idle":
        return {
          title: "Vault Standby",
          subtitle: "Guardian watching · Enter a password below.",
        };
      case "critical":
        return {
          title: "Critical Vulnerability",
          subtitle: topWeaknessLabel ? `${topWeaknessLabel} · Intruder approaching.` : "Intruder approaching vault.",
        };
      case "weak":
        return {
          title: "Weak Protection",
          subtitle: topWeaknessLabel
            ? `${weaknessCount} finding(s): ${topWeaknessLabel}`
            : "Predictable pattern · Dome under pressure.",
        };
      case "moderate":
        return {
          title: "Moderate Defense",
          subtitle: `${entropyBits?.toFixed(1) ?? "0"} bits · Intruder held at perimeter.`,
        };
      case "strong":
        return {
          title: "Strong Password!",
          subtitle: "Intruder retreating from perimeter.",
        };
      case "very-strong":
        return {
          title: "Strong Password!",
          subtitle: "Intruder gave up and left.",
        };
    }
  })();

  return (
    <section
      className={`guardian-cinema-stage posture-${posture}${isTyping ? " is-typing" : ""}${isScanning ? " is-scanning" : ""}`}
      aria-label={`Security Guardian scene: ${statusMeta.title}. ${statusMeta.subtitle}`}
      onClick={triggerInteractiveScan}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          "--ptr-x": `${((pointer.x + 1) * 50).toFixed(1)}%`,
          "--ptr-y": `${((pointer.y + 1) * 50).toFixed(1)}%`,
        } as CSSProperties
      }
      title="Click to run a local perimeter pulse"
    >
      {/* Floating Luminous Glass Status Pill */}
      <div className={`guardian-floating-toast posture-${posture}`} role="status">
        <span className="toast-icon-ring" aria-hidden="true">
          {isWeak ? (
            <ShieldAlert size={16} />
          ) : isStrong ? (
            <CheckCircle2 size={16} />
          ) : (
            <ShieldCheck size={16} />
          )}
        </span>
        <div className="toast-copy">
          <strong>{statusMeta.title}</strong>
          <span>{statusMeta.subtitle}</span>
        </div>
      </div>

      <svg
        className="guardian-cinema-svg"
        viewBox="0 0 920 270"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={`${statusMeta.title} — ${statusMeta.subtitle}`}
      >
        <defs>
          {/* Controlled Volumetric Bloom Filter */}
          <filter id="cinemaBloom" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Ambient Chamber Atmosphere */}
          <radialGradient id="chamberAura" cx="46%" cy="46%" r="55%">
            <stop offset="0%" stopColor="var(--cinema-glow)" stopOpacity="0.48" />
            <stop offset="52%" stopColor="var(--cinema-glow-soft)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#060a13" stopOpacity="0" />
          </radialGradient>

          {/* Reflective Obsidian Floor */}
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(19, 31, 54, 0.8)" />
            <stop offset="100%" stopColor="rgba(6, 10, 18, 0.98)" />
          </linearGradient>

          {/* Floor Cyan Reflection Pool */}
          <radialGradient id="floorReflection" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--cinema-dome)" stopOpacity="0.42" />
            <stop offset="60%" stopColor="var(--cinema-dome)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--cinema-dome)" stopOpacity="0" />
          </radialGradient>

          {/* Exit Corridor Red/Warm Glow on Right */}
          <radialGradient id="exitPortalGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#dc2626" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#080c16" stopOpacity="0" />
          </radialGradient>

          {/* 3D Vault Metallic Gradient */}
          <radialGradient id="vaultMetalGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#4c6287" />
            <stop offset="48%" stopColor="#1e2b45" />
            <stop offset="100%" stopColor="#0b111f" />
          </radialGradient>

          {/* Energy Dome Gradient */}
          <radialGradient id="energyDomeGrad" cx="50%" cy="48%" r="52%">
            <stop offset="0%" stopColor="var(--cinema-dome)" stopOpacity="0.06" />
            <stop offset="72%" stopColor="var(--cinema-dome)" stopOpacity={0.16 + domeStrength * 0.18} />
            <stop offset="100%" stopColor="var(--cinema-dome)" stopOpacity={0.38 + domeStrength * 0.4} />
          </radialGradient>

          {/* 3D Robot Glossy Ceramic Body */}
          <radialGradient id="robotHelmGrad" cx="32%" cy="24%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="44%" stopColor="#e2edfc" />
            <stop offset="82%" stopColor="#8fa5c8" />
            <stop offset="100%" stopColor="#52688d" />
          </radialGradient>

          <linearGradient id="robotVisorGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#070e1c" />
            <stop offset="100%" stopColor="#172540" />
          </linearGradient>

          {/* Holographic Console Surface */}
          <linearGradient id="holoGlassGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.24)" />
            <stop offset="100%" stopColor="rgba(37, 99, 235, 0.08)" />
          </linearGradient>

          {/* Subtle Hex Pattern for Energy Dome */}
          <pattern id="hexDomePattern" width="22" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M11 0 L22 5.5 L22 14.5 L11 20 L0 14.5 L0 5.5 Z"
              fill="none"
              stroke="var(--cinema-dome)"
              strokeWidth="0.7"
              strokeOpacity={0.18 + domeStrength * 0.25}
            />
          </pattern>
        </defs>

        {/* Background Atmosphere */}
        <rect width="920" height="270" fill="url(#chamberAura)" />

        {/* Architectural Wall Panels & Columns */}
        <rect x="24" y="14" width="146" height="198" rx="6" fill="rgba(255,255,255,0.015)" stroke="rgba(148,184,255,0.07)" />
        <rect x="752" y="22" width="144" height="190" rx="6" fill="rgba(255,255,255,0.015)" stroke="rgba(148,184,255,0.07)" />

        {/* Right Exit Portal Glow */}
        <ellipse cx="880" cy="146" rx="82" ry="102" fill="url(#exitPortalGlow)" />
        <rect x="866" y="80" width="32" height="128" rx="4" fill="rgba(239,68,68,0.14)" stroke="rgba(248,113,113,0.42)" strokeWidth="1.2" />

        {/* Reflective Floor */}
        <path d="M0 208 L920 208 L920 270 L0 270 Z" fill="url(#floorGrad)" />
        <line x1="0" y1="208" x2="920" y2="208" stroke="rgba(148,197,255,0.22)" strokeWidth="1" />

        {/* Floor Light Reflections */}
        <ellipse cx="242" cy="226" rx="140" ry="22" fill="url(#floorReflection)" />
        <ellipse cx="486" cy="228" rx="155" ry="24" fill="url(#floorReflection)" />

        {/* CENTER: Massive Precision Circular Vault + Hexagonal Energy Dome */}
        <g className="cinema-vault" transform="translate(486, 134)">
          <circle cx="0" cy="0" r="102" fill="url(#vaultMetalGrad)" stroke="rgba(148,197,255,0.28)" strokeWidth="2.2" />
          <circle className="vault-energy-ring" cx="0" cy="0" r="88" fill="#09101d" stroke="var(--cinema-dome)" strokeOpacity="0.52" strokeWidth="1.8" strokeDasharray="12 6" filter="url(#cinemaBloom)" />

          {/* Vault Perimeter Bolts */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 95}
              cy={Math.sin((deg * Math.PI) / 180) * 95}
              r="2.8"
              fill="#64748b"
            />
          ))}

          {/* Radial Steel Ribs */}
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1={Math.cos((deg * Math.PI) / 180) * -78}
              y1={Math.sin((deg * Math.PI) / 180) * -78}
              x2={Math.cos((deg * Math.PI) / 180) * 78}
              y2={Math.sin((deg * Math.PI) / 180) * 78}
              stroke="rgba(148,184,255,0.16)"
              strokeWidth="4.5"
            />
          ))}

          {/* Protective Hexagonal Energy Dome */}
          <ellipse
            className="vault-dome-shell"
            cx="0"
            cy="6"
            rx="126"
            ry="108"
            fill="url(#hexDomePattern)"
            stroke="var(--cinema-dome)"
            strokeOpacity={0.35 + domeStrength * 0.62}
            strokeWidth={isWeak ? 1.5 : 2.4}
            strokeDasharray={isWeak ? "7 7" : "none"}
            filter="url(#cinemaBloom)"
          />
          <ellipse cx="0" cy="6" rx="126" ry="108" fill="url(#energyDomeGrad)" />

          {/* Glowing Concentric Core Ring */}
          <circle cx="0" cy="0" r="56" fill="none" stroke="var(--cinema-dome)" strokeOpacity={0.3 + domeStrength * 0.55} strokeWidth="2.5" filter="url(#cinemaBloom)" />

          {/* Center Glowing Shield + Padlock */}
          <path
            d="M0 -36 L32 -22 V5 C32 26, 16 40, 0 47 C-16 40, -32 26, -32 5 V-22 Z"
            fill="rgba(10, 20, 40, 0.9)"
            stroke="var(--cinema-dome)"
            strokeWidth="2.4"
            filter="url(#cinemaBloom)"
          />
          <rect x="-10" y="-2" width="20" height="17" rx="3.5" fill="var(--cinema-dome)" />
          <path
            d="M-6 -2 V-8.5 A6 6 0 0 1 6 -8.5 V-2"
            fill="none"
            stroke="var(--cinema-dome)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>

        {/* LEFT: Guardian Levitation Console & Flanking Holographic HUD Panels */}
        <g transform="translate(242, 208)">
          <ellipse cx="0" cy="4" rx="92" ry="16" fill="url(#floorReflection)" />
          <path d="M-86 0 L-68 -14 L68 -14 L86 0 Z" fill="#131e33" stroke="var(--cinema-dome)" strokeOpacity="0.65" strokeWidth="1.5" />
          <line x1="-68" y1="-10" x2="68" y2="-10" stroke="var(--cinema-dome)" strokeWidth="2" filter="url(#cinemaBloom)" />
        </g>

        {/* Flanking Holographic HUD Panels with Cursor Parallax */}
        <g
          className="guardian-hud-panels"
          opacity="0.92"
          style={{
            transform: `translate(${(pointer.x * 7).toFixed(1)}px, ${(pointer.y * 4).toFixed(1)}px)`,
          }}
        >
          {/* Left HUD */}
          <g transform="translate(118, 128) skewY(-5)">
            <rect x="0" y="0" width="76" height="54" rx="8" fill="url(#holoGlassGrad)" stroke="rgba(56, 189, 248, 0.55)" strokeWidth="1.2" />
            <line x1="10" y1="14" x2="48" y2="14" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" />
            <rect className="hud-bar hud-bar-1" x="10" y="24" width="10" height="20" rx="2" fill="#38bdf8" opacity="0.7" />
            <rect className="hud-bar hud-bar-2" x="24" y="30" width="10" height="14" rx="2" fill="#38bdf8" opacity="0.5" />
            <rect className="hud-bar hud-bar-3" x="38" y="20" width="10" height="24" rx="2" fill="#38bdf8" opacity="0.85" />
            <rect className="hud-bar hud-bar-4" x="52" y="27" width="10" height="17" rx="2" fill="#38bdf8" opacity="0.6" />
          </g>
          {/* Right HUD */}
          <g transform="translate(306, 134) skewY(6)">
            <rect x="0" y="0" width="68" height="46" rx="8" fill="url(#holoGlassGrad)" stroke="rgba(56, 189, 248, 0.55)" strokeWidth="1.2" />
            <path d="M10 32 L22 22 L34 27 L46 15 L58 20" fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="10" y1="10" x2="40" y2="10" stroke="rgba(186, 230, 253, 0.65)" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>

        {/* 3D-Shaded Expressive Robot Guardian */}
        <g
          className="guardian-character"
          transform={`translate(242, ${isTyping ? 132 : 136})`}
        >
          {/* Left & Right Articulated Arms */}
          <rect x="-48" y="6" width="16" height="36" rx="8" fill="url(#robotHelmGrad)" stroke="rgba(148,184,255,0.45)" />
          <rect x="32" y="6" width="16" height="36" rx="8" fill="url(#robotHelmGrad)" stroke="rgba(148,184,255,0.45)" />

          {/* Torso */}
          <rect x="-32" y="2" width="64" height="54" rx="22" fill="url(#robotHelmGrad)" stroke="rgba(148,184,255,0.5)" strokeWidth="1.2" />
          {/* Chest Shield Emblem */}
          <path
            d="M0 15 L14 20 V30 C14 38, 7 43, 0 46 C-7 43, -14 38, -14 30 V20 Z"
            fill="#0b1528"
            stroke="var(--cinema-dome)"
            strokeWidth="1.75"
            filter="url(#cinemaBloom)"
          />
          <path d="M-4 30 L-1 33 L5 26" fill="none" stroke="var(--cinema-dome)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Ear Pods */}
          <rect x="-47" y="-44" width="11" height="26" rx="5.5" fill="#1e293b" stroke="var(--cinema-dome)" strokeWidth="1.6" />
          <rect x="36" y="-44" width="11" height="26" rx="5.5" fill="#1e293b" stroke="var(--cinema-dome)" strokeWidth="1.6" />

          {/* Glossy Spherical Head */}
          <rect x="-38" y="-66" width="76" height="64" rx="30" fill="url(#robotHelmGrad)" stroke="rgba(255,255,255,0.55)" strokeWidth="1.25" />

          {/* Dark Curved Visor */}
          <rect x="-28" y="-50" width="56" height="34" rx="16" fill="url(#robotVisorGrad)" stroke="rgba(148,197,255,0.35)" strokeWidth="1" />

          {/* Expressive Glowing Eyes */}
          <g transform={`translate(${gazeX}, ${gazeY})`} filter="url(#cinemaBloom)">
            {isWeak ? (
              <>
                <line x1="-18" y1="-40" x2="-7" y2="-36" stroke="var(--cinema-dome)" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="18" y1="-40" x2="7" y2="-36" stroke="var(--cinema-dome)" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="-12" cy="-31" r="4.6" fill="var(--cinema-dome)" />
                <circle cx="12" cy="-31" r="4.6" fill="var(--cinema-dome)" />
              </>
            ) : isStrong ? (
              <>
                <path d="M-19 -34 Q-12 -39 -6 -32 L-19 -30 Z" fill="var(--cinema-dome)" />
                <path d="M19 -34 Q12 -39 6 -32 L19 -30 Z" fill="var(--cinema-dome)" />
              </>
            ) : (
              <>
                <ellipse cx="-12" cy="-33" rx="4.5" ry={isTyping ? 5.5 : 4.8} fill="var(--cinema-dome)" />
                <ellipse cx="12" cy="-33" rx="4.5" ry={isTyping ? 5.5 : 4.8} fill="var(--cinema-dome)" />
              </>
            )}
          </g>
        </g>

        {/* RIGHT: Hooded Intruder Silhouette */}
        <g
          className="guardian-intruder"
          style={{
            transform: `translate(${intruderX}px, 166px) scaleX(${intruderScaleX})`,
            opacity: intruderOpacity,
          }}
        >
          <ellipse cx="0" cy="46" rx="22" ry="5" fill="rgba(0,0,0,0.55)" />
          <path d="M-7 16 L-12 44 M7 16 L12 44" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
          <path d="M-16 -14 C-16 -24, 16 -24, 16 -14 L19 18 H-19 Z" fill="#172033" stroke="rgba(148,163,184,0.22)" />
          <rect x="6" y="-8" width="13" height="22" rx="4" fill="#0f172a" stroke="rgba(239,68,68,0.55)" strokeWidth="1" />
          <circle cx="12.5" cy="2" r="3" fill="#ef4444" filter="url(#cinemaBloom)" />
          <circle cx="-2" cy="-28" r="11.5" fill="#111827" stroke="rgba(148,163,184,0.28)" />
          {isWeak && (
            <line
              x1="-18"
              y1="-14"
              x2="-110"
              y2="-24"
              stroke="#ef4444"
              strokeWidth="1.6"
              strokeDasharray="4 4"
              filter="url(#cinemaBloom)"
            />
          )}
        </g>
      </svg>

      <div className="cinema-caption-bar">
        <span>
          <Lock size={11} aria-hidden="true" /> Local score-driven simulation · No camera, no network
        </span>
        <span>Illustrative security posture (not a guarantee)</span>
      </div>
    </section>
  );
}
