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
      <circle cx="210" cy="110" r="76" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="4" />
      <circle cx="210" cy="110" r="56" fill="none" stroke={c} strokeWidth="3.5" strokeDasharray="9 6" />
      <line x1="125" y1="110" x2="295" y2="110" stroke={c} strokeWidth="2.5" strokeOpacity="0.8" />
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
            fillOpacity={i >= length ? 0.14 : 0.85}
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
      {vals.map((v, i) => {
        const h = 14 + (v / 15) * 124;
        const hit = changed?.has(i);
        return (
          <rect key={i} x={8 + i * 7.75} y={156 - h} width="5.5" height={h} rx="1.5" fill={hit ? "#e5484d" : "#4d94ff"} />
        );
      })}
    </svg>
  );
}

export function Vault2DFallback({ state }: { state: VaultState }) {
  const c = state === "breached" ? STROKE.red : state === "probing" ? STROKE.amber : state === "resisted" ? STROKE.green : STROKE.blue;
  return (
    <svg viewBox="0 0 400 260" width="100%" height="100%" aria-hidden="true">
      <circle cx="200" cy="130" r="82" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="7" />
      <circle cx="200" cy="130" r="62" fill="none" stroke={c} strokeWidth="4" />
      <circle cx="200" cy="130" r="28" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="5 4" />
      <circle cx="200" cy="130" r="10" fill={c} />
    </svg>
  );
}

export function Storage2DFallback({ kind }: { kind: StorageKind }) {
  const c = kind === "plaintext" ? STROKE.red : kind === "base64" || kind === "sha256" ? STROKE.amber : kind === "aes-gcm" ? STROKE.blue : STROKE.green;
  return (
    <svg viewBox="0 0 420 220" width="100%" height="100%" aria-hidden="true">
      <rect x="44" y="56" width="64" height="36" rx="7" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      <rect x="44" y="128" width="64" height="36" rx="7" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      <rect x="168" y="64" width="84" height="92" rx="10" fill="none" stroke={c} strokeWidth="2.5" />
      <rect x="312" y="56" width="64" height="36" rx="7" fill="none" stroke={c} strokeWidth="2.5" />
      <rect x="312" y="128" width="64" height="36" rx="7" fill="none" stroke={c} strokeWidth="2.5" />
    </svg>
  );
}

export function Shield2DFallback({ score }: { score: number }) {
  const c = score >= 70 ? STROKE.green : score >= 40 ? STROKE.amber : STROKE.red;
  return (
    <svg viewBox="0 0 400 260" width="100%" height="100%" aria-hidden="true">
      <circle cx="200" cy="130" r="78" fill="none" stroke={c} strokeOpacity="0.25" strokeWidth="3" />
      {score >= 50 && <circle cx="200" cy="130" r="56" fill="none" stroke={c} strokeOpacity="0.55" strokeWidth="3" />}
      <circle cx="200" cy="130" r="32" fill="none" stroke={c} strokeWidth="3.5" />
    </svg>
  );
}
