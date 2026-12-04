import { AlertIcon, CheckIcon, CriticalIcon } from "./Icons";

export function MeterHud({
  label,
  valueText,
  percent,
  tone,
  statusText,
}: {
  label: string;
  valueText: string;
  percent: number;
  tone: "green" | "amber" | "red" | "idle";
  statusText: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const fill =
    tone === "green"
      ? "var(--green)"
      : tone === "amber"
        ? "var(--amber)"
        : tone === "red"
          ? "var(--red)"
          : "var(--accent)";

  return (
    <div className="hud-chip meter-hud" role="meter" aria-label={label} aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
      <div className="meter-hud-top">
        <span className="meter-label">{label}</span>
        <span className="num meter-val">{valueText}</span>
      </div>
      <div className="meter-track" aria-hidden="true">
        <div className="meter-fill" style={{ width: `${clamped}%`, background: fill }} />
      </div>
      <div className="meter-status">
        {tone === "green" ? <CheckIcon size={12} /> : tone === "amber" ? <AlertIcon size={12} /> : tone === "red" ? <CriticalIcon size={12} /> : null}
        <span>{statusText}</span>
      </div>
    </div>
  );
}
