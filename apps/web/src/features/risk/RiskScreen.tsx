import { lazy, useMemo, useState, type KeyboardEvent } from "react";
import {
  ACCOUNT_CATEGORIES,
  assessRisk,
  compareRiskReduction,
  generatePassword,
  riskBandFromScore,
  type AccountCategory,
} from "@psa/core";
import { Safe3D } from "../../components/ui/Safe3D";
import { MeterHud } from "../../components/ui/MeterHud";
import { Risk2DFallback } from "../../components/ui/VisualFallbacks";
import { AlertIcon, ArrowRightIcon, CheckIcon, CriticalIcon } from "../../components/ui/Icons";

const Risk3D = lazy(() => import("../../components/3d/RiskScene"));

export function RiskScreen({
  password,
  onNavigate,
}: {
  password: string;
  onNavigate: (screenId: string) => void;
}) {
  const [category, setCategory] = useState<AccountCategory>("banking");
  const [samplePw, setSamplePw] = useState("Password1!");
  const [tab, setTab] = useState<"summary" | "matrix" | "controls">("summary");
  const activePw = password || samplePw;

  const [improvedExample] = useState(
    () => generatePassword({ mode: "passphrase", wordCount: 6, separator: "-" }).password,
  );

  const assessment = useMemo(() => assessRisk(activePw, category), [activePw, category]);
  const comparison = useMemo(
    () => compareRiskReduction(activePw, improvedExample, category),
    [activePw, improvedExample, category],
  );
  const TABS = ["summary", "matrix", "controls"] as const;
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = TABS[(TABS.indexOf(tab) + d + TABS.length) % TABS.length]!;
    setTab(next);
    document.getElementById(`risk-tab-${next}`)?.focus();
  };
  const tone = assessment.riskBand === "Low" ? "green" : assessment.riskBand === "Moderate" ? "amber" : "red";

  return (
    <section aria-labelledby="h-risk" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">05 · Assess Risk</span>
            <h1 id="h-risk">Risk = Likelihood x Impact</h1>
            <p className="lead">Connect credential strength to real account consequences.{!password && " Showing a sample password; type one on the Analyze screen to assess your own."}</p>
          </div>

          {!password && (
            <div role="group" aria-label="Sample passwords" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {["Password1!", "Summer2024!", "kT9#vQ2$mZx7!pLw"].map((s) => (
                <button key={s} type="button" aria-pressed={samplePw === s} className="ghost" style={{ padding: "4px 9px", fontSize: "0.76rem" }} onClick={() => setSamplePw(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="segmented" role="group" aria-label="Account category">
            {(Object.values(ACCOUNT_CATEGORIES) as Array<typeof ACCOUNT_CATEGORIES[AccountCategory]>).map((cat) => (
              <button key={cat.id} type="button" aria-pressed={category === cat.id} className={category === cat.id ? "on" : undefined} onClick={() => setCategory(cat.id)}>
                {cat.label}
              </button>
            ))}
          </div>

          <div className="score-hero">
            <div className="score-main">
              <strong>{assessment.riskScore}</strong>
              <span>/ 25</span>
            </div>
            <span className="tag" data-tone={tone}>
              {tone === "green" ? <CheckIcon size={13} /> : tone === "amber" ? <AlertIcon size={13} /> : <CriticalIcon size={13} />}
              {assessment.riskBand} Risk
            </span>
          </div>

          <div className="segmented" role="tablist" aria-label="Risk views" onKeyDown={onTabKey}>
            {(
              [
                ["summary", "Risk Report"],
                ["matrix", "5x5 Grid"],
                ["controls", "Controls"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" id={`risk-tab-${id}`} aria-controls="risk-panel" tabIndex={tab === id ? 0 : -1} aria-selected={tab === id} className={tab === id ? "on" : undefined} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>

          <div id="risk-panel" role="tabpanel" aria-labelledby={`risk-tab-${tab}`} className="cockpit-body" style={{ gap: 8 }}>
          {tab === "summary" && (
            <div className="cockpit-body" style={{ gap: 8 }}>
              <dl className="facts">
                <div><dt>Likelihood</dt><dd>{assessment.likelihoodLabel}</dd></div>
                <div><dt>Impact</dt><dd>{assessment.impactLabel}</dd></div>
              </dl>
              <div className="card-subtle" style={{ display: "grid", gap: 4, fontSize: "0.82rem" }}>
                <div><strong>Asset:</strong> {assessment.asset}</div>
                <div><strong>Vulnerability:</strong> {assessment.vulnerability}</div>
              </div>
              <div className="card-subtle num" style={{ fontSize: "0.82rem" }}>
                Improving this credential reduces Risk Score from <strong>{comparison.before.riskScore}</strong> to{" "}
                <strong>{comparison.after.riskScore}</strong> ({comparison.reductionPercent}% reduction).
              </div>
            </div>
          )}

          {tab === "matrix" && (
            <div style={{ display: "grid", gap: 6 }}>
              <div className="matrix-grid" role="group" aria-label="5 by 5 risk matrix. Diamond is current risk, circle is after improvement.">
                <div className="matrix-axis">L\I</div>
                {[1, 2, 3, 4, 5].map((i) => <div key={i} className="matrix-axis num">I{i}</div>)}
                {[5, 4, 3, 2, 1].map((l) => (
                  <div key={l} style={{ display: "contents" }}>
                    <div className="matrix-axis num">L{l}</div>
                    {[1, 2, 3, 4, 5].map((imp) => {
                      const val = l * imp;
                      const band = riskBandFromScore(val);
                      const active = l === assessment.likelihood && imp === assessment.impact;
                      const target = !active && l === comparison.after.likelihood && imp === assessment.impact;
                      return (
                        <div
                          key={`${l}-${imp}`}
                          className="matrix-cell"
                          data-band={band}
                          data-active={active ? "true" : undefined}
                          style={{
                            outline: !active && imp === assessment.impact ? "1px solid var(--border-strong)" : undefined,
                          }}
                          aria-label={`Likelihood ${l}, impact ${imp}, score ${val}, ${band}${active ? ", current" : target ? ", after improvement" : ""}`}
                        >
                          {val}{active ? " ◆" : target ? " ○" : ""}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <span className="note" style={{ fontSize: "0.75rem" }}>◆ Current risk · ○ After improvement</span>
            </div>
          )}

          {tab === "controls" && (
            <ul className="findings">
              {assessment.controls.map((c) => (
                <li key={c.id} style={{ background: "var(--surface-subtle)" }}>
                  <b>{c.title}</b>
                  <span className="note">{c.detail}</span>
                </li>
              ))}
            </ul>
          )}

          </div>
          <p className="note" style={{ fontSize: "0.76rem" }}>{assessment.disclaimer}</p>
        </div>

        <div className="story-footer">
          <span className="note">Step 5 of 6 · Generate a safer credential</span>
          <button type="button" className="primary" onClick={() => onNavigate("improve")}>
            Improve Password <ArrowRightIcon />
          </button>
        </div>
      </div>

      <div className="cockpit-stage" role="img" aria-label="3D Extruded 5x5 Risk Terrain">
        <div className="stage-canvas">
          <Safe3D
            fallback={
              <Risk2DFallback
                likelihood={assessment.likelihood}
                impact={assessment.impact}
                afterLikelihood={comparison.after.likelihood}
              />
            }
          >
            <Risk3D
              likelihood={assessment.likelihood}
              impact={assessment.impact}
              afterLikelihood={comparison.after.likelihood}
            />
          </Safe3D>
        </div>
        <div className="stage-hud-top">
          <div className="hud-chip"><strong>3D 5x5 Risk Terrain · {assessment.categoryLabel}</strong></div>
          <MeterHud
            label="Risk Score"
            valueText={`${assessment.riskScore} / 25`}
            percent={(assessment.riskScore / 25) * 100}
            tone={tone}
            statusText={`${assessment.riskBand} (${comparison.reductionPercent}% reducible)`}
          />
        </div>
        <div className="stage-hud-bottom">
          <div className="hud-chip">
            Impact (I1–I5) × Likelihood (L1–L5) · White diamond: current · Green arc: reduction target
          </div>
          <div className="hud-chip">Drag to rotate</div>
        </div>
      </div>
    </section>
  );
}

