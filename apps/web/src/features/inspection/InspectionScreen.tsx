import { lazy, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { analyze, generatePassword, type Finding, type RepairKind } from "@psa/core";
import { Safe3D } from "../../components/ui/Safe3D";
import { MeterHud } from "../../components/ui/MeterHud";
import { Inspection2DFallback } from "../../components/ui/VisualFallbacks";
import { AlertIcon, ArrowRightIcon, CheckIcon, CriticalIcon } from "../../components/ui/Icons";

const Inspection3D = lazy(() => import("../../components/3d/InspectionScene"));

interface InspectItem {
  readonly key: string;
  readonly title: string;
  readonly severity: Finding["severity"];
  readonly issue: string;
  readonly advantage: string;
  readonly fix: string;
  readonly repairKind: RepairKind;
}

function buildItems(pw: string): InspectItem[] {
  const r = analyze(pw);
  const items: InspectItem[] = r.findings.map((f, idx) => ({
    key: `${f.id}-${idx}`,
    title: f.id.replaceAll("-", " "),
    severity: f.severity,
    issue: f.explanation,
    advantage: f.attackerAdvantage,
    fix: f.fix,
    repairKind: f.repairKind,
  }));

  if (r.entropy.length > 0 && r.entropy.length < 12) {
    items.push({
      key: "short-length",
      title: "short length",
      severity: r.entropy.length < 8 ? "critical" : "high",
      issue: `At ${r.entropy.length} characters, total combinations N^L are small.`,
      advantage: `Search space is ${r.searchSpaceLabel} even if characters were random.`,
      fix: "Extend to 14–16+ random characters or 6 EFF words.",
      repairKind: "extend-length",
    });
  }
  const varietyStation = r.stations.find((s) => s.id === "variety");
  if (r.entropy.length >= 8 && varietyStation && varietyStation.status !== "pass") {
    items.push({
      key: "add-variety",
      title: "limited variety",
      severity: "medium",
      issue: `Uses only ${r.entropy.charsetSize} character choices per position (${varietyStation.summary}).`,
      advantage: "Smaller character sets shrink N^L dramatically for offline brute force.",
      fix: "Mix uppercase, lowercase, digits, and symbols—or use a 5–6 word random passphrase.",
      repairKind: "add-variety",
    });
  }
  const rank: Record<string, number> = { critical: 0, high: 1, medium: 2, info: 3 };
  return items.sort((a, b) => (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9));
}

function applyRepair(pw: string, kind: RepairKind): string {
  if (kind === "replace-common" || kind === "randomize-words") {
    return generatePassword({ mode: "passphrase", wordCount: 6, separator: "-" }).password;
  }
  return generatePassword({
    mode: "random",
    length: Math.max(16, pw.length),
    lowercase: true,
    uppercase: true,
    numbers: true,
    symbols: true,
  }).password;
}

export function InspectionScreen({
  password,
  onPasswordChange,
  onNavigate,
}: {
  password: string;
  onPasswordChange: (next: string) => void;
  onNavigate: (screenId: string) => void;
}) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [lastRepair, setLastRepair] = useState<{ before: number; after: number } | null>(null);

  const lastOwn = useRef<string | null>(null);
  useEffect(() => {
    if (lastOwn.current !== password) setLastRepair(null);
    setSelectedKey(null);
  }, [password]);

  const report = useMemo(() => (password ? analyze(password) : null), [password]);
  const items = useMemo(() => (password ? buildItems(password) : []), [password]);
  const active = items.find((i) => i.key === selectedKey) ?? items[0] ?? null;

  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || items.length === 0) return;
    e.preventDefault();
    const cur = Math.max(0, items.findIndex((i) => i.key === active?.key));
    const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (cur + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    const next = items[n];
    if (!next) return;
    setSelectedKey(next.key);
    requestAnimationFrame(() => (e.currentTarget.querySelectorAll<HTMLElement>("[role=option]")[n])?.focus());
  };

  const handleApplyFix = (item: InspectItem) => {
    const before = report?.score ?? 0;
    const next = applyRepair(password, item.repairKind);
    const after = analyze(next).score;
    lastOwn.current = next;
    onPasswordChange(next);
    setLastRepair({ before, after });
    setSelectedKey(null);
  };

  return (
    <section aria-labelledby="h-inspect" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">02 · Understand</span>
            <h1 id="h-inspect">Inspect every weakness</h1>
            <p className="lead">Select a weakness to zoom the 3D microscope into the attacker&apos;s shortcut.</p>
          </div>

          {!password && (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
              <p className="note">Load a sample password to inspect its structural flaws:</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {["Password1!", "aaaa1234", "qwerty2024", "correcthorsebatterystaple"].map((s) => (
                  <button key={s} type="button" className="ghost" style={{ padding: "5px 9px", fontSize: "0.78rem" }} onClick={() => { lastOwn.current = null; onPasswordChange(s); }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {lastRepair && (
            <div className="card-subtle" role="status" aria-live="polite">
              <span className="ok">
                <CheckIcon size={15} /> Fixed locally: {lastRepair.before}/100 to {lastRepair.after}/100
              </span>
            </div>
          )}

          {password && report && items.length === 0 && (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
              <span className="ok"><CheckIcon size={15} /> No structural weaknesses detected ({report.score}/100).</span>
              <p className="note">The 3D prism core is balanced across length, variety, and pattern checks.</p>
            </div>
          )}

          {password && report && items.length > 0 && (
            <>
              <div className="inspect-list" role="listbox" aria-label="Detected weaknesses" onKeyDown={onListKey}>
                {items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="option"
                    aria-selected={active?.key === item.key}
                    tabIndex={active?.key === item.key ? 0 : -1}
                    className="inspect-item"
                    onClick={() => setSelectedKey(item.key)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                      <strong style={{ textTransform: "capitalize", fontSize: "0.86rem" }}>{item.title}</strong>
                      <span className="tag" data-tone={item.severity === "critical" || item.severity === "high" ? "red" : "amber"}>
                        {item.severity === "critical" ? <CriticalIcon size={12} /> : <AlertIcon size={12} />}
                        {item.severity}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {active && (
                <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
                  <div style={{ fontSize: "0.84rem" }}><strong>Issue:</strong> {active.issue}</div>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}><strong>Attacker advantage:</strong> {active.advantage}</div>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}><strong>Fix:</strong> {active.fix}</div>
                  <button type="button" className="primary" onClick={() => handleApplyFix(active)}>
                    Apply fix &amp; rescan
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="story-footer">
          <span className="note">Step 2 of 6 · Watch live attacks next</span>
          <button type="button" className="primary" onClick={() => onNavigate("attacks")}>
            Simulate Attack <ArrowRightIcon />
          </button>
        </div>
      </div>

      <div className="cockpit-stage" role="img" aria-label={active ? `3D weakness microscope: ${active.title}` : "3D weakness microscope"}>
        <div className="stage-canvas">
          <Safe3D
            fallback={
              <Inspection2DFallback
                kind={active ? active.repairKind : "clean"}
                clean={!active && Boolean(password)}
                score={report?.score ?? 0}
              />
            }
          >
            <Inspection3D
              kind={active ? active.repairKind : "clean"}
              clean={!active && Boolean(password)}
              score={report?.score ?? 0}
            />
          </Safe3D>
        </div>
        <div className="stage-hud-top">
          <div className="hud-chip">
            <strong>{active ? `Forensic Bench: ${active.title}` : "3D Security Microscope"}</strong>
          </div>
          <MeterHud
            label="Integrity"
            valueText={report ? `${report.score} / 100` : "Standby"}
            percent={report ? report.score : 0}
            tone={!report ? "idle" : report.score < 40 ? "red" : report.score < 70 ? "amber" : "green"}
            statusText={active ? `${items.length} weakness(es)` : password ? "Repaired" : "Select sample"}
          />
        </div>
        <div className="stage-hud-bottom">
          <div className="hud-chip">{active ? active.advantage : "Select a weakness or test a sample"}</div>
          <div className="hud-chip">Drag to rotate</div>
        </div>
      </div>
    </section>
  );
}
