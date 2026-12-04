import { lazy, useEffect, useMemo, useState } from "react";
import { bitDifference, sha256Hex } from "@psa/core";
import { Safe3D } from "../../components/ui/Safe3D";

const Fingerprint = lazy(() => import("../../components/3d/FingerprintScene"));

/** Input -> Process -> Output for SHA-256, plus the avalanche demo. Works without 3D. */
export function HashPanel({ password }: { password: string }) {
  const [digest, setDigest] = useState("");
  const [other, setOther] = useState("");
  const [tweaked, setTweaked] = useState(false);
  useEffect(() => { setTweaked(false); setOther(""); }, [password]);
  useEffect(() => { let live = true; sha256Hex(password).then((h) => live && setDigest(h)); return () => { live = false; }; }, [password]);
  const tweak = async () => {
    const last = Array.from(password).pop() ?? "a";
    const flipped = password.slice(0, password.length - last.length) + String.fromCodePoint((last.codePointAt(0)! ^ 1) || 97);
    setOther(await sha256Hex(flipped)); setTweaked(true);
  };
  const diff = useMemo(() => (tweaked && other ? bitDifference(digest, other) : 0), [tweaked, other, digest]);
  const changed = useMemo(() => new Set(tweaked ? [...digest].flatMap((c, i) => (c !== other[i] ? [i] : [])) : []), [tweaked, digest, other]);
  if (!password) return null;
  return (
    <section className="hash" aria-labelledby="h-hash">
      <h2 id="h-hash">How hashing turns it into a fingerprint</h2>
      <ol className="pipeline">
        <li><b>In</b><span>Your password, any length</span></li>
        <li><b>Process</b><span>SHA-256 mixes every bit</span></li>
        <li><b>Out</b><span>256 bit fingerprint, always 64 hex digits</span></li>
      </ol>
      <code className="digest" aria-label="SHA-256 digest">{[...digest].map((c, i) => <span key={i} className={changed.has(i) ? "dx" : undefined}>{c}</span>)}</code>
      <Safe3D><div className="stage small"><Fingerprint hex={digest || "0".repeat(64)} changed={changed} /></div></Safe3D>
      <button type="button" className="ghost" onClick={tweak}>Change one character</button>
      {tweaked && <p className="ok-note">One character changed, {diff} of 256 bits flipped ({Math.round(diff / 256 * 100)}%). Red marks the changed digits. This is the avalanche effect.</p>}
      <p className="note">A hash cannot practically be reversed, but a fast hash like SHA-256 can be guessed at billions per second. That is why storage needs more than this.</p>
    </section>
  );
}
