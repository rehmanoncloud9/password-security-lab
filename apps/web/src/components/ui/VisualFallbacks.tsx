import { riskBandFromScore, type RepairKind } from "@psa/core";
import type { Tone } from "../3d/palette";
import type { VaultState } from "../3d/VaultAttackScene";
import type { StorageKind } from "../3d/StorageMachineScene";

const STROKE: Record<Tone, string> = {
  idle: "#7f8798",
  red: "#e5484d",
  amber: "#f5a623",
  green: "#30c46b",
  blue: "#4d94ff",
};

const BAND_FILL = {
  Low: "#30c46b",
  Moderate: "#f5a623",
  High: "#ff724c",
  Critical: "#e5484d",
} as const;

export function Scanner2DFallback({
  tone,
  length,
  badIndexes,
}: {
  tone: Tone;
  length: number;
  badIndexes: ReadonlySet<number>;
}) {
  const c = STROKE[tone];
  const slots = Math.min(Math.max(length, 8), 22);
  return (
    <svg viewBox="0 0 420 260" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id="scan-glow" cx="50%" cy="42%" r="42%">
          <stop offset="0%" stopColor={c} stopOpacity="0.22" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="210" cy="110" r="100" fill="url(#scan-glow)" />
      <circle cx="210" cy="110" r="76" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="4" />
      <circle cx="210" cy="110" r="56" fill="none" stroke={c} strokeWidth="3.5" strokeDasharray="9 6" />
      <circle cx="210" cy="110" r="24" fill={c} fillOpacity="0.16" stroke={c} strokeWidth="2" />
      <line x1="125" y1="110" x2="295" y2="110" stroke={c} strokeWidth="2.5" strokeOpacity="0.85" />
      <path d="M 140 206 Q 210 218 280 206" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2" />
      <g transform={`translate(${210 - (slots * 14) / 2}, 212)`}>
        {Array.from({ length: slots }, (_, i) => (
          <rect
            key={i}
            x={i * 14}
            y={i < length && badIndexes.has(i) ? -5 : 0}
            width="10"
            height={i < length && badIndexes.has(i) ? 18 : 13}
            rx="2.5"
            fill={i >= length ? "currentColor" : badIndexes.has(i) ? STROKE.red : c}
            fillOpacity={i >= length ? 0.14 : 0.88}
          />
        ))}
      </g>
    </svg>
  );
}

export function Fingerprint2DFallback({
  hex,
  changed,
}: {
  hex: string;
  changed?: ReadonlySet<number>;
}) {
  const vals = Array.from(hex.padEnd(64, "0").slice(0, 64), (ch) => parseInt(ch, 16) || 0);
  return (
    <svg viewBox="0 0 512 180" width="100%" height="100%" aria-hidden="true">
      <line x1="8" y1="158" x2="504" y2="158" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
      {vals.map((v, i) => {
        const h = 14 + (v / 15) * 124;
        const hit = changed?.has(i);
        return (
          <rect
            key={i}
            x={8 + i * 7.75}
            y={156 - h}
            width="5.5"
            height={h}
            rx="1.5"
            fill={hit ? "#e5484d" : "#4d94ff"}
            fillOpacity={hit ? 0.95 : 0.8}
          />
        );
      })}
    </svg>
  );
}

export function Inspection2DFallback({
  kind,
  clean,
  score = 0,
}: {
  kind: RepairKind | "clean";
  clean: boolean;
  score?: number;
}) {
  const c = clean || kind === "clean" ? STROKE.green : kind === "break-sequence" || kind === "replace-walk" ? STROKE.amber : STROKE.red;
  return (
    <svg viewBox="0 0 420 260" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id="inspect-glow" cx="50%" cy="46%" r="44%">
          <stop offset="0%" stopColor={c} stopOpacity="0.24" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="210" cy="120" r="104" fill="url(#inspect-glow)" />
      {/* Forensic crosshair & pedestal */}
      <circle cx="210" cy="120" r="78" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="4 5" />
      <ellipse cx="210" cy="196" rx="112" ry="14" fill="none" stroke="currentColor" strokeOpacity="0.24" strokeWidth="2" />
      <line x1="94" y1="70" x2="94" y2="196" stroke="currentColor" strokeOpacity="0.24" strokeWidth="2.5" />
      <line x1="326" y1="70" x2="326" y2="196" stroke="currentColor" strokeOpacity="0.24" strokeWidth="2.5" />
      <line x1="94" y1="120" x2="326" y2="120" stroke={c} strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 4" />

      {clean || kind === "clean" ? (
        <g>
          <polygon points="210,64 256,120 210,176 164,120" fill={c} fillOpacity="0.2" stroke={c} strokeWidth="3" />
          <circle cx="210" cy="120" r="58" fill="none" stroke={c} strokeOpacity="0.55" strokeWidth="2" />
        </g>
      ) : (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={136 + i * 32}
              y={kind === "break-sequence" || kind === "replace-walk" ? 132 - i * 10 : 96}
              width="22"
              height="48"
              rx="4"
              fill={i < 3 || kind !== "extend-length" ? c : "currentColor"}
              fillOpacity={i < 3 || kind !== "extend-length" ? 0.28 : 0.12}
              stroke={i < 3 || kind !== "extend-length" ? c : "currentColor"}
              strokeOpacity={i < 3 || kind !== "extend-length" ? 0.9 : 0.35}
              strokeWidth="2"
            />
          ))}
        </g>
      )}
      <text x="210" y="232" textAnchor="middle" fill="currentColor" fillOpacity="0.6" fontSize="11" fontFamily="monospace">
        {clean || kind === "clean" ? `BALANCED (${score}/100)` : `SPECIMEN: ${kind.toUpperCase()}`}
      </text>
    </svg>
  );
}

export function Vault2DFallback({ state }: { state: VaultState }) {
  const c = state === "breached" ? STROKE.red : state === "probing" ? STROKE.amber : state === "resisted" ? STROKE.green : STROKE.blue;
  return (
    <svg viewBox="0 0 400 260" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id="vault-glow" cx="50%" cy="50%" r="44%">
          <stop offset="0%" stopColor={c} stopOpacity="0.22" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="130" r="105" fill="url(#vault-glow)" />
      <circle cx="200" cy="130" r="82" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="8" />
      <circle cx="200" cy="130" r="62" fill="none" stroke={c} strokeWidth="4" strokeDasharray={state === "probing" ? "14 6" : undefined} />
      <circle cx="200" cy="130" r="28" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="5 4" />
      {[0, 90, 180, 270].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={200 + Math.cos(rad) * 12}
            y1={130 + Math.sin(rad) * 12}
            x2={200 + Math.cos(rad) * 26}
            y2={130 + Math.sin(rad) * 26}
            stroke={c}
            strokeWidth="2.5"
          />
        );
      })}
      <circle cx="200" cy="130" r="9" fill={c} />
    </svg>
  );
}

export function Storage2DFallback({ kind }: { kind: StorageKind }) {
  const same = kind === "plaintext" || kind === "base64" || kind === "sha256";
  const c = kind === "plaintext" ? STROKE.red : kind === "base64" || kind === "sha256" ? STROKE.amber : kind === "aes-gcm" ? STROKE.blue : STROKE.green;
  const bobOut = same ? c : "#58b8ff";
  const salted = kind === "sha256-salt" || kind === "pbkdf2";
  return (
    <svg viewBox="0 0 420 230" width="100%" height="100%" aria-hidden="true">
      {/* Straight aligned conduits */}
      <line x1="108" y1="74" x2="168" y2="74" stroke="currentColor" strokeOpacity="0.32" strokeWidth="3" />
      <line x1="108" y1="146" x2="168" y2="146" stroke="currentColor" strokeOpacity="0.32" strokeWidth="3" />
      <line x1="252" y1="74" x2="312" y2="74" stroke={c} strokeOpacity="0.85" strokeWidth="3" />
      <line x1="252" y1="146" x2="312" y2="146" stroke={bobOut} strokeOpacity="0.85" strokeWidth="3" />

      {/* Salt injectors */}
      {salted && (
        <>
          <line x1="138" y1="42" x2="138" y2="74" stroke={STROKE.green} strokeWidth="2.5" strokeDasharray="3 2" />
          <text x="138" y="34" textAnchor="middle" fill={STROKE.green} fontSize="9.5" fontFamily="monospace">+Salt A</text>
          <line x1="138" y1="178" x2="138" y2="146" stroke="#58b8ff" strokeWidth="2.5" strokeDasharray="3 2" />
          <text x="138" y="191" textAnchor="middle" fill="#58b8ff" fontSize="9.5" fontFamily="monospace">+Salt B</text>
        </>
      )}

      <rect x="44" y="56" width="64" height="36" rx="7" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <rect x="44" y="128" width="64" height="36" rx="7" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <text x="76" y="78" textAnchor="middle" fill="currentColor" fillOpacity="0.75" fontSize="11" fontFamily="sans-serif">Alice</text>
      <text x="76" y="150" textAnchor="middle" fill="currentColor" fillOpacity="0.75" fontSize="11" fontFamily="sans-serif">Bob</text>

      <rect x="168" y="54" width="84" height="112" rx="10" fill={c} fillOpacity="0.1" stroke={c} strokeWidth="2.5" />
      <text x="210" y="108" textAnchor="middle" fill="currentColor" fontSize="10.5" fontWeight="600" fontFamily="monospace">
        {kind.toUpperCase()}
      </text>
      {kind === "aes-gcm" && (
        <text x="210" y="125" textAnchor="middle" fill={c} fontSize="9" fontFamily="monospace">Key + 96b IV</text>
      )}

      <rect x="312" y="56" width="64" height="36" rx="7" fill={c} fillOpacity="0.14" stroke={c} strokeWidth="2.5" />
      <rect x="312" y="128" width="64" height="36" rx="7" fill={bobOut} fillOpacity="0.14" stroke={bobOut} strokeWidth="2.5" />
      <text x="344" y="78" textAnchor="middle" fill={c} fontSize="10" fontFamily="monospace">{same ? "SAME" : "OUT_A"}</text>
      <text x="344" y="150" textAnchor="middle" fill={bobOut} fontSize="10" fontFamily="monospace">{same ? "SAME" : "OUT_B"}</text>
      <text x="210" y="216" textAnchor="middle" fill="currentColor" fillOpacity="0.6" fontSize="10.5" fontFamily="sans-serif">
        {same ? "Identical stored values expose password reuse" : "Distinct stored values per user"}
      </text>
    </svg>
  );
}

export function Risk2DFallback({
  likelihood,
  impact,
  afterLikelihood,
}: {
  likelihood: number;
  impact: number;
  afterLikelihood: number;
}) {
  const cell = 32;
  const gap = 5;
  const step = cell + gap;
  const startX = 128;
  const startY = 30;
  const curX = startX + (impact - 1) * step + cell / 2;
  const curY = startY + (5 - likelihood) * step + cell / 2;
  const aftY = startY + (5 - afterLikelihood) * step + cell / 2;

  return (
    <svg viewBox="0 0 420 250" width="100%" height="100%" aria-hidden="true">
      {/* Column labels I1..I5 */}
      {[1, 2, 3, 4, 5].map((imp, col) => (
        <text
          key={`i-${imp}`}
          x={startX + col * step + cell / 2}
          y={20}
          textAnchor="middle"
          fill="currentColor"
          fillOpacity={imp === impact ? 0.95 : 0.5}
          fontSize="10"
          fontWeight={imp === impact ? "700" : "500"}
          fontFamily="monospace"
        >
          I{imp}
        </text>
      ))}
      {/* Row labels L5..L1 */}
      {[5, 4, 3, 2, 1].map((l, row) => (
        <text
          key={`l-${l}`}
          x={startX - 10}
          y={startY + row * step + cell / 2 + 3}
          textAnchor="end"
          fill="currentColor"
          fillOpacity={l === likelihood ? 0.95 : 0.5}
          fontSize="10"
          fontWeight={l === likelihood ? "700" : "500"}
          fontFamily="monospace"
        >
          L{l}
        </text>
      ))}
      {[5, 4, 3, 2, 1].map((l, row) =>
        [1, 2, 3, 4, 5].map((imp, col) => {
          const val = l * imp;
          const fill = BAND_FILL[riskBandFromScore(val)];
          const x = startX + col * step;
          const y = startY + row * step;
          const isCur = l === likelihood && imp === impact;
          const isAfter = l === afterLikelihood && imp === impact && afterLikelihood !== likelihood;
          return (
            <g key={`${l}-${imp}`}>
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                rx="5"
                fill={fill}
                fillOpacity={isCur ? 0.55 : isAfter ? 0.35 : imp === impact ? 0.24 : 0.14}
                stroke={isCur ? "#ffffff" : isAfter ? STROKE.green : fill}
                strokeOpacity={isCur || isAfter ? 1 : 0.45}
                strokeWidth={isCur || isAfter ? 2.2 : 1}
              />
              <text
                x={x + cell / 2}
                y={y + cell / 2 + 4}
                textAnchor="middle"
                fill="currentColor"
                fillOpacity={isCur ? 1 : 0.78}
                fontSize="10.5"
                fontWeight={isCur ? "700" : "500"}
                fontFamily="monospace"
              >
                {val}{isCur ? "◆" : isAfter ? "○" : ""}
              </text>
            </g>
          );
        }),
      )}
      {afterLikelihood !== likelihood && (
        <line x1={curX} y1={curY} x2={curX} y2={aftY} stroke={STROKE.green} strokeWidth="2.5" strokeDasharray="4 3" />
      )}
      <text x="210" y="236" textAnchor="middle" fill="currentColor" fillOpacity="0.6" fontSize="10.5" fontFamily="sans-serif">
        5x5 Risk Terrain (L={likelihood} × I={impact} = {likelihood * impact}) · ◆ Current · ○ Target
      </text>
    </svg>
  );
}

export function Shield2DFallback({ score }: { score: number }) {
  const c = score >= 70 ? STROKE.green : score >= 40 ? STROKE.amber : STROKE.red;
  return (
    <svg viewBox="0 0 400 260" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id="shield-glow" cx="50%" cy="50%" r="44%">
          <stop offset="0%" stopColor={c} stopOpacity="0.22" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="130" r="104" fill="url(#shield-glow)" />
      {score >= 80 && <circle cx="200" cy="130" r="96" fill="none" stroke={c} strokeOpacity="0.22" strokeWidth="2.5" strokeDasharray="10 6" />}
      <circle cx="200" cy="130" r="76" fill="none" stroke={c} strokeOpacity="0.35" strokeWidth="3" />
      {score >= 50 && <circle cx="200" cy="130" r="54" fill="none" stroke={c} strokeOpacity="0.6" strokeWidth="3" />}
      <circle cx="200" cy="130" r="32" fill={c} fillOpacity="0.14" stroke={c} strokeWidth="3.5" />
    </svg>
  );
}
