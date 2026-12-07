import { lazy, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  aesGcmDecrypt,
  aesGcmEncrypt,
  base64Decode,
  base64Encode,
  bitDifference,
  generateSalt,
  pbkdf2Hex,
  sha256Hex,
  sha256Salted,
  type AesBox,
} from "@psa/core";
import { useDebounced } from "../../hooks/useDebounced";
import { Safe3D } from "../../components/ui/Safe3D";
import { MeterHud } from "../../components/ui/MeterHud";
import { Storage2DFallback } from "../../components/ui/VisualFallbacks";
import { AlertIcon, ArrowRightIcon, CheckIcon, CriticalIcon, KeyIcon, LockIcon, UnlockIcon } from "../../components/ui/Icons";
import type { StorageKind } from "../../components/3d/StorageMachineScene";

const StorageMachine = lazy(() => import("../../components/3d/StorageMachineScene"));

interface StorageMeta {
  readonly id: StorageKind;
  readonly label: string;
  readonly classification: string;
  readonly tone: "red" | "amber" | "green";
  readonly recoverable: string;
  readonly keyRequired: string;
  readonly verdict: string;
  readonly how: readonly [string, string, string];
}

const MODES: readonly StorageMeta[] = [
  {
    id: "plaintext",
    label: "Plain text",
    classification: "Unprotected",
    tone: "red",
    recoverable: "Yes (directly readable)",
    keyRequired: "No",
    verdict: "Catastrophic: every leaked password is exposed immediately.",
    how: ["Raw password", "Stored untouched", "Plaintext table row"],
  },
  {
    id: "base64",
    label: "Base64",
    classification: "Encoding (NOT security)",
    tone: "red",
    recoverable: "Yes (anyone decodes)",
    keyRequired: "No",
    verdict: "Inappropriate: Base64 is reversible text encoding, never encryption.",
    how: ["UTF-8 bytes", "6-bit ASCII alphabet map", "Reversible Base64 string"],
  },
  {
    id: "aes-gcm",
    label: "AES-GCM",
    classification: "Authenticated Encryption",
    tone: "amber",
    recoverable: "Only with 256-bit key",
    keyRequired: "Yes (key + 96-bit IV)",
    verdict: "Strong for encrypting secrets, but server verification prefers one-way salted hashing.",
    how: ["Plaintext + key + IV", "AES-GCM + GMAC tag", "Authenticated ciphertext"],
  },
  {
    id: "sha256",
    label: "SHA-256",
    classification: "Fast Hash (Unsafe alone)",
    tone: "amber",
    recoverable: "No, but identical hashes leak reuse",
    keyRequired: "No",
    verdict: "NOT appropriate for production passwords: fast GPU guessing + identical hashes.",
    how: ["Raw password", "Single SHA-256 pass", "Identical 64-hex digest"],
  },
  {
    id: "sha256-salt",
    label: "SHA-256 + Salt",
    classification: "Salted Hash (Educational)",
    tone: "green",
    recoverable: "No; defeats rainbow tables",
    keyRequired: "No (salt stored)",
    verdict: "Unique salts make Alice & Bob diverge, though slow key-stretching is still needed.",
    how: ["Password + 128-bit salt", "H(salt || password)", "Unique per-user digest"],
  },
  {
    id: "pbkdf2",
    label: "PBKDF2 (Extra)",
    classification: "Key Stretching KDF",
    tone: "green",
    recoverable: "No; intentionally slow",
    keyRequired: "No (salt + iterations)",
    verdict: "Right direction: combines unique salt with thousands of HMAC-SHA256 iterations.",
    how: ["Password + salt + c", "Repeated HMAC-SHA256", "Slow derived verifier"],
  },
];

const SUB_TABS = [
  ["leak", "Leaked Table"],
  ["controls", "Interact"],
  ["how", "How it works"],
] as const;

export function StorageLabScreen({
  password,
  onNavigate,
}: {
  password: string;
  onNavigate?: (screenId: string) => void;
}) {
  const [kind, setKind] = useState<StorageKind>("sha256-salt");
  const [sampleInput, setSampleInput] = useState("Summer2024!");
  const activePassword = password || sampleInput;
  const [subTab, setSubTab] = useState<"leak" | "controls" | "how">("leak");

  const [saltA, setSaltA] = useState(() => generateSalt(16));
  const [saltB, setSaltB] = useState(() => generateSalt(16));
  const [iterations, setIterations] = useState(25_000);
  const debouncedIterations = useDebounced(iterations, 150);
  const [deriving, setDeriving] = useState(false);
  const [aliceStored, setAliceStored] = useState("");
  const [bobStored, setBobStored] = useState("");
  const [aesBox, setAesBox] = useState<AesBox | null>(null);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kdfMs, setKdfMs] = useState<number | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const meta = MODES.find((m) => m.id === kind)!;

  useEffect(() => {
    let live = true;
    setActionNote(null);
    setError(null);

    async function compute() {
      try {
        if (kind === "plaintext") {
          if (!live) return;
          setAliceStored(activePassword);
          setBobStored(activePassword);
          setAesBox(null);
          setKdfMs(null);
          setDeriving(false);
        } else if (kind === "base64") {
          const b64 = base64Encode(activePassword);
          if (!live) return;
          setAliceStored(b64);
          setBobStored(b64);
          setAesBox(null);
          setKdfMs(null);
          setDeriving(false);
        } else if (kind === "aes-gcm") {
          const boxA = await aesGcmEncrypt(activePassword);
          const boxB = await aesGcmEncrypt(activePassword, boxA.keyHex);
          if (!live) return;
          setAesBox(boxA);
          setAliceStored(`iv:${boxA.ivHex.slice(0, 10)}.. ct:${boxA.ciphertextHex.slice(0, 20)}..`);
          setBobStored(`iv:${boxB.ivHex.slice(0, 10)}.. ct:${boxB.ciphertextHex.slice(0, 20)}..`);
          setKdfMs(null);
          setDeriving(false);
        } else if (kind === "sha256") {
          const h = await sha256Hex(activePassword);
          if (!live) return;
          setAliceStored(h);
          setBobStored(h);
          setAesBox(null);
          setKdfMs(null);
          setDeriving(false);
        } else if (kind === "sha256-salt") {
          const [hA, hB] = await Promise.all([sha256Salted(activePassword, saltA), sha256Salted(activePassword, saltB)]);
          if (!live) return;
          setAliceStored(`${saltA}$${hA.slice(0, 32)}..`);
          setBobStored(`${saltB}$${hB.slice(0, 32)}..`);
          setAesBox(null);
          setKdfMs(null);
          setDeriving(false);
        } else if (kind === "pbkdf2") {
          setDeriving(true);
          const t0 = performance.now();
          const [dA, dB] = await Promise.all([
            pbkdf2Hex(activePassword, saltA, debouncedIterations),
            pbkdf2Hex(activePassword, saltB, debouncedIterations),
          ]);
          const dt = performance.now() - t0;
          if (!live) return;
          setAliceStored(`pbkdf2$${debouncedIterations}$${saltA}$${dA.slice(0, 24)}..`);
          setBobStored(`pbkdf2$${debouncedIterations}$${saltB}$${dB.slice(0, 24)}..`);
          setAesBox(null);
          setKdfMs(dt);
          setDeriving(false);
        }
      } catch (err) {
        if (!live) return;
        setDeriving(false);
        setError(err instanceof Error ? err.message : "Storage computation failed.");
      }
    }

    compute();
    return () => {
      live = false;
    };
  }, [kind, activePassword, saltA, saltB, debouncedIterations]);

  const sameStored = useMemo(() => aliceStored.length > 0 && aliceStored === bobStored, [aliceStored, bobStored]);

  const handleAvalanche = async () => {
    try {
      const last = Array.from(activePassword).pop() ?? "a";
      let cp = last.codePointAt(0)! ^ 1;
      if (cp === 0 || (cp >= 0xd800 && cp <= 0xdfff) || cp > 0x10ffff) cp = 97;
      const flipped = activePassword.slice(0, activePassword.length - last.length) + String.fromCodePoint(cp);
      const [h1, h2] = await Promise.all([sha256Hex(activePassword), sha256Hex(flipped)]);
      if (!mountedRef.current) return;
      const bits = bitDifference(h1, h2);
      setActionNote(`1-char change flipped ${bits} of 256 bits (${Math.round((bits / 256) * 100)}%).`);
    } catch (err) {
      if (mountedRef.current) setError(err instanceof Error ? err.message : "Avalanche check failed.");
    }
  };

  const onModeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = MODES.findIndex((m) => m.id === kind);
    let n = -1;
    if (e.key === "ArrowRight") n = (idx + 1) % MODES.length;
    else if (e.key === "ArrowLeft") n = (idx - 1 + MODES.length) % MODES.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = MODES.length - 1;
    if (n < 0) return;
    e.preventDefault();
    const next = MODES[n];
    if (!next) return;
    setKind(next.id);
    document.getElementById(`storage-mode-${next.id}`)?.focus();
  };

  const onSubTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = SUB_TABS.findIndex(([id]) => id === subTab);
    let n = -1;
    if (e.key === "ArrowRight") n = (idx + 1) % SUB_TABS.length;
    else if (e.key === "ArrowLeft") n = (idx - 1 + SUB_TABS.length) % SUB_TABS.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = SUB_TABS.length - 1;
    if (n < 0) return;
    e.preventDefault();
    const next = SUB_TABS[n];
    if (!next) return;
    setSubTab(next[0]);
    document.getElementById(`storage-tab-${next[0]}`)?.focus();
  };

  return (
    <section aria-labelledby="h-storage" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">04 · Secure Storage Lab</span>
            <h1 id="h-storage">Database Leak Simulator</h1>
            <p className="lead">Alice and Bob share the same password. Compare what leaks.</p>
          </div>

          {!password && (
            <div className="inputrow" style={{ marginBottom: 0 }}>
              <label htmlFor="storage-sample" className="sr">Demo password</label>
              <input
                id="storage-sample"
                type="text"
                className="pw-input"
                style={{ padding: "8px 11px", fontSize: "0.9rem" }}
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
              />
            </div>
          )}

          <div className="segmented" role="tablist" aria-label="Storage methods" onKeyDown={onModeKey}>
            {MODES.map((m) => (
              <button
                key={m.id}
                id={`storage-mode-${m.id}`}
                type="button"
                role="tab"
                aria-selected={kind === m.id}
                tabIndex={kind === m.id ? 0 : -1}
                className={kind === m.id ? "on" : undefined}
                onClick={() => setKind(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="segmented" role="tablist" aria-label="Storage inspector tabs" onKeyDown={onSubTabKey}>
            {SUB_TABS.map(([id, label]) => (
              <button
                key={id}
                id={`storage-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={subTab === id}
                aria-controls="storage-panel"
                tabIndex={subTab === id ? 0 : -1}
                className={subTab === id ? "on" : undefined}
                onClick={() => setSubTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <p role="alert" className="note" style={{ color: "var(--red)" }}>{error}</p>
          )}

          <div id="storage-panel" role="tabpanel" aria-labelledby={`storage-tab-${subTab}`} className="cockpit-body" style={{ gap: 10 }}>
            {subTab === "leak" && (
              <div className="cockpit-body" style={{ gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{meta.label}</strong>
                  <span className="tag" data-tone={meta.tone}>
                    {meta.tone === "green" ? <CheckIcon size={12} /> : meta.tone === "amber" ? <AlertIcon size={12} /> : <CriticalIcon size={12} />}
                    {meta.classification}
                  </span>
                </div>

                <div className="table-scroll">
                  <table className="leak-table" aria-label="Simulated leaked user table">
                    <thead>
                      <tr><th>User</th><th>Stored Record</th></tr>
                    </thead>
                    <tbody>
                      <tr><td><strong>alice</strong></td><td className="mono" style={{ wordBreak: "break-all" }}>{deriving ? "Deriving..." : aliceStored}</td></tr>
                      <tr><td><strong>bob</strong></td><td className="mono" style={{ wordBreak: "break-all" }}>{deriving ? "Deriving..." : bobStored}</td></tr>
                    </tbody>
                  </table>
                </div>

                <div className="card-subtle">
                  {sameStored ? (
                    <span style={{ color: "var(--red)", fontWeight: 600, fontSize: "0.82rem" }}>
                      <CriticalIcon size={13} /> Identical stored records expose password reuse.
                    </span>
                  ) : (
                    <span style={{ color: "var(--green)", fontWeight: 600, fontSize: "0.82rem" }}>
                      <CheckIcon size={13} /> Distinct stored values defeat identical-hash correlation.
                    </span>
                  )}
                </div>

                <dl className="facts">
                  <div><dt>Recoverable?</dt><dd style={{ fontSize: "0.82rem" }}>{meta.recoverable}</dd></div>
                  <div><dt>Secret key?</dt><dd style={{ fontSize: "0.82rem" }}>{meta.keyRequired}</dd></div>
                </dl>
              </div>
            )}

            {subTab === "controls" && (
              <div className="cockpit-body" style={{ gap: 10 }}>
                <p className="note">{meta.verdict}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {kind === "base64" && (
                    <button
                      type="button"
                      className="primary"
                      onClick={() => {
                        try {
                          setActionNote(`Decoded with zero key: "${base64Decode(aliceStored)}"`);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Base64 decode failed.");
                        }
                      }}
                    >
                      <UnlockIcon size={14} /> Decode Base64
                    </button>
                  )}
                  {kind === "aes-gcm" && aesBox && (
                    <>
                      <button
                        type="button"
                        className="primary"
                        onClick={async () => {
                          try {
                            const pt = await aesGcmDecrypt(aesBox);
                            if (mountedRef.current) setActionNote(`Decrypted with key: "${pt}"`);
                          } catch (err) {
                            if (mountedRef.current) setError(err instanceof Error ? err.message : "AES-GCM decrypt failed.");
                          }
                        }}
                      >
                        <KeyIcon size={14} /> Decrypt with key
                      </button>
                      <button
                        type="button"
                        className="ghost"
                        onClick={async () => {
                          const flipped = (parseInt(aesBox.ciphertextHex.slice(0, 2), 16) ^ 1).toString(16).padStart(2, "0");
                          try {
                            await aesGcmDecrypt({ ...aesBox, ciphertextHex: flipped + aesBox.ciphertextHex.slice(2) });
                          } catch {
                            if (mountedRef.current) setActionNote("Tamper test rejected: authentication tag failed.");
                          }
                        }}
                      >
                        <LockIcon size={14} /> Tamper 1 byte
                      </button>
                    </>
                  )}
                  {(kind === "sha256-salt" || kind === "pbkdf2") && (
                    <button type="button" className="primary" onClick={() => { setSaltA(generateSalt(16)); setSaltB(generateSalt(16)); }}>
                      Dispense new salts
                    </button>
                  )}
                  {(kind === "sha256" || kind === "sha256-salt") && (
                    <button type="button" className="ghost" onClick={handleAvalanche}>
                      Test 1-char avalanche
                    </button>
                  )}
                </div>

                {kind === "pbkdf2" && (
                  <label style={{ fontSize: "0.82rem" }}>
                    Iterations: <strong className="num">{iterations.toLocaleString("en-US")}</strong>
                    {deriving ? " (Deriving...)" : kdfMs !== null ? ` (${kdfMs.toFixed(1)} ms)` : ""}
                    <input type="range" min={1000} max={100_000} step={5000} value={iterations} onChange={(e) => setIterations(+e.target.value)} />
                  </label>
                )}

                {actionNote && <div className="card-subtle" style={{ fontSize: "0.84rem" }}>{actionNote}</div>}
              </div>
            )}

            {subTab === "how" && (
              <ol className="pipeline">
                <li><b>1. Input</b><span>{meta.how[0]}</span></li>
                <li><b>2. Process</b><span>{meta.how[1]}</span></li>
                <li><b>3. Output</b><span>{meta.how[2]}</span></li>
              </ol>
            )}
          </div>
        </div>

        <div className="story-footer">
          <span className="note">Step 4 of 6 · Assess account risk next</span>
          {onNavigate && (
            <button type="button" className="primary" onClick={() => onNavigate("risk")}>
              Assess Risk <ArrowRightIcon />
            </button>
          )}
        </div>
      </div>

      <div className="cockpit-stage" role="img" aria-label={`3D Dual-Stream Storage Refinery for ${meta.label}`}>
        <div className="stage-canvas">
          <Safe3D fallback={<Storage2DFallback kind={kind} />}>
            <StorageMachine kind={kind} iterations={debouncedIterations} />
          </Safe3D>
        </div>
        <div className="stage-hud-top">
          <div className="hud-chip"><strong>Dual-Stream Refinery · {meta.label}</strong></div>
          <MeterHud
            label="Leak Protection"
            valueText={meta.classification}
            percent={
              kind === "plaintext" ? 5 : kind === "base64" ? 15 : kind === "sha256" ? 40 : kind === "aes-gcm" ? 72 : kind === "sha256-salt" ? 85 : 100
            }
            tone={meta.tone}
            statusText={sameStored ? "Streams Identical" : "Streams Diverge"}
          />
        </div>
        <div className="stage-hud-bottom">
          <div className="hud-chip">
            <strong>Upper:</strong> Alice · <strong>Lower:</strong> Bob · {sameStored ? "Identical output (exposure)" : "Divergent outputs"}
          </div>
          <div className="hud-chip">Drag to rotate</div>
        </div>
      </div>
    </section>
  );
}
