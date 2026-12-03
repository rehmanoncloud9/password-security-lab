import { useEffect, useState } from "react";
import {
  Check,
  Info,
  Moon,
  RotateCcw,
  ShieldCheck,
  Shield,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { PolicyId } from "@psa/core";

interface SettingsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly theme: "light" | "dark";
  readonly onToggleTheme: () => void;
  readonly reducedMotion: boolean;
  readonly onToggleReducedMotion: () => void;
  readonly policyId: PolicyId;
  readonly onPolicyChange: (value: PolicyId) => void;
  readonly onClearSession: () => void;
  readonly sessionCount: number;
}

const POLICY_OPTIONS: readonly { id: PolicyId; label: string; note: string }[] = [
  { id: "modern_single_factor", label: "Modern single-factor (15+)", note: "NIST SP 800-63B-4 §5.1.1.2" },
  { id: "modern_mfa", label: "Modern MFA factor (8+)", note: "NIST SP 800-63B-4 §5.1.1.2" },
  { id: "educational_traditional", label: "Traditional Composition (Legacy)", note: "Teaching baseline" },
  { id: "custom_service", label: "Service Compatibility (8–64)", note: "Interoperability cap" },
];

export function SettingsModal({
  open,
  onClose,
  theme,
  onToggleTheme,
  reducedMotion,
  onToggleReducedMotion,
  policyId,
  onPolicyChange,
  onClearSession,
  sessionCount,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedFeedback, setClearedFeedback] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      setClearedFeedback(false);
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`modal-backdrop theme-${theme}`}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <header className="settings-modal-header">
          <div className="settings-title-group">
            <span className="settings-icon-badge" aria-hidden="true">
              <SlidersHorizontal size={16} />
            </span>
            <div>
              <h2 id="settings-modal-title">Workbench Preferences</h2>
              <p>Local interface settings, accessibility, and session controls.</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-action"
            onClick={onClose}
            aria-label="Close preferences"
          >
            <X size={16} />
          </button>
        </header>

        <div className="settings-modal-body">
          {/* Appearance */}
          <section className="settings-section">
            <span className="eyebrow">APPEARANCE &amp; ACCESSIBILITY</span>
            <div className="settings-row">
              <div>
                <strong>Color Theme</strong>
                <small>Only theme preference is saved locally in browser storage.</small>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={onToggleTheme}
              >
                {theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}
                {theme === "dark" ? "Obsidian Dark" : "Daylight Glass"}
              </button>
            </div>

            <div className="settings-row">
              <div>
                <strong>Reduced Motion</strong>
                <small>Minimize spring transitions, guardian motion, and scene animations.</small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reducedMotion}
                className={`tactile-switch ${reducedMotion ? "is-on" : ""}`}
                onClick={onToggleReducedMotion}
              >
                <span className="switch-thumb" />
                <span className="switch-label">{reducedMotion ? "Reduced" : "Standard"}</span>
              </button>
            </div>
          </section>

          {/* Policy Default */}
          <section className="settings-section">
            <span className="eyebrow">DEFAULT POLICY PROFILE</span>
            <div className="settings-policy-grid">
              {POLICY_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`settings-policy-pill ${policyId === option.id ? "is-selected" : ""}`}
                  onClick={() => onPolicyChange(option.id)}
                >
                  <span className="policy-pill-head">
                    <strong>{option.label}</strong>
                    {policyId === option.id && <Check size={14} aria-hidden="true" />}
                  </span>
                  <small>{option.note}</small>
                </button>
              ))}
            </div>
          </section>

          {/* Ephemeral Session Controls */}
          <section className="settings-section">
            <span className="eyebrow">EPHEMERAL SESSION MEMORY</span>
            <div className="settings-row">
              <div>
                <strong>Clear In-Memory Session</strong>
                <small>
                  Clears current password input, secret-free reports ({sessionCount}), and event log.
                </small>
              </div>
              {!confirmClear ? (
                <button
                  type="button"
                  className="secondary-button danger-outline"
                  onClick={() => setConfirmClear(true)}
                >
                  <Trash2 size={14} />
                  Clear session
                </button>
              ) : (
                <div className="confirm-inline-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setConfirmClear(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="primary-button danger-fill"
                    onClick={() => {
                      onClearSession();
                      setConfirmClear(false);
                      setClearedFeedback(true);
                    }}
                  >
                    <RotateCcw size={14} />
                    Confirm clear
                  </button>
                </div>
              )}
            </div>
            {clearedFeedback && (
              <p className="success-message" role="status">
                <Check size={14} />
                In-memory session cleared. No secrets are persisted anywhere.
              </p>
            )}
          </section>

          {/* Privacy & About */}
          <section className="settings-about-strip">
            <div className="about-item">
              <ShieldCheck size={16} aria-hidden="true" />
              <div>
                <strong>Dual-Domain Privacy Architecture</strong>
                <p>
                  Personal Tools run 100% in browser memory. Research Lab experiments run on local loopback (127.0.0.1:8000) with synthetic targets only.
                </p>
              </div>
            </div>
            <div className="about-meta">
              <span><Shield size={13} aria-hidden="true" /> Password Security Workbench</span>
              <span><Info size={13} aria-hidden="true" /> Build 2026.1 · Zero Telemetry</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
