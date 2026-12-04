# Testing, Accessibility, and Privacy Verification Report

## 1. Automated Verification Suite

Run the complete verification suite from the repository root:

```powershell
npm run typecheck
npm test
npm run lint
npm run build
npm run test:canary
```

### Core Engine (`packages/core/test/` — 49 tests across 6 files)
- **`rules.test.ts` (15 tests):**
  - Verifies $H = L \times \log_2(N)$ arithmetic and character-set size $N$.
  - Verifies detectors: leetspeak (`p@ssw0rd`), ascending/descending sequences (`abc`, `9876`), keyboard walks (`qwerty`), character repeats (`aaaaaaaaaaaa`), years (`1999`), and concatenated dictionary words (`sunshinedragon`).
  - Verifies hard viva cases: `Password1!` ($\le 5$), `P@ssw0rd123` ($\le 5$), `qwerty123` ($\le 5$), `aaaaaaaaaaaa` (`very weak`), `correcthorsebatterystaple` (>100 theoretical bits yet critical `famous-phrase`), strong random password ($\ge 80$), and generated 6-word EFF passphrases (all 4 stations pass).
- **`crypto.test.ts` (15 tests):**
  - Published FIPS 180-4 SHA-256 vectors (`"abc"`, `""`), fixed 64-hex length, and avalanche bit-flip distribution (~50% of 256 bits).
  - Salting uniqueness (`H(salt || password)`).
  - Published RFC PBKDF2-HMAC-SHA256 vectors (`c=1`, `c=2`, `c=4096`) and invalid iteration rejection.
  - Base64 Unicode round-trip (`"پاس ورڈ"`).
  - AES-GCM round-trip, unique 96-bit IV per encryption, authentication failure on 1-bit ciphertext tamper, and failure on wrong key.
- **`attacks-risk.test.ts` (7 tests):**
  - Dictionary attack matching `"123456"` and `"P@ssw0rd"`.
  - Pattern attack matching `"qwerty2024"`.
  - Brute-force odometer enumeration (`"042"` in `0-9`, exact $N^L = 10^3$) and bounded cap enforcement.
  - Risk calculation (`Password1!` on Banking = $5 \times 5 = 25$ Critical) and Before/After reduction (`25 -> 5`, 80% reduction).
- **`generate-options.test.ts` (4 tests):**
  - Separator length bounds, empty separator handling, `excludeAmbiguous` filtering, and empty character-pool rejection.
- **`risk-bands.test.ts` (2 tests):**
  - Score band boundary mapping (`Low`, `Moderate`, `High`, `Critical`) and `NaN` fail-safe handling.
- **`core-enhancements.test.ts` (6 tests):**
  - Prefixed and suffixed common variants (`!Password1!`, `2024password`), diagonal keyboard walks (`1qaz2wsx`), exact second-occurrence offset for repeated passphrase words, `runPatternAttack("Password1!")` / `"correct-horse-battery-staple"`, overflow-safe `estimateCrackingTime`, and dynamic `assessRisk` control ordering.

### Frontend UI (`apps/web/test/` — 12 tests across 3 files)
- **`analyzer-screen.test.tsx` (4 tests):** 7-link navigation, `Password1!` analysis & 4 stations, password masking/Show toggle, and zero storage/URL leaks.
- **`hash-panel.test.tsx` (2 tests):** Real SHA-256 of `"abc"`, avalanche bit-flip reporting, and 2D fallback path when WebGL is absent (`jsdom`).
- **`screens-suite.test.tsx` (6 tests):** Connected Inspection fix-and-rescan, Attack Simulator match, Storage Lab Base64 decode & Salted SHA-256 per-user difference, Risk 5x5 matrix, Generator passphrase output, and Algorithms & Concepts filtering.

---

## 2. Privacy & Security Verification

1. **Static Boundary Lint (`scripts/lint-boundaries.mjs`):** Scans every `.ts`, `.tsx`, and `.css` file in `packages/core/src` and `apps/web/src` to forbid network APIs (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`), persistent storage (`localStorage`, `sessionStorage`, `indexedDB`, cookies), `console.*` calls, external URLs, and `Math.random()`.
2. **Runtime Privacy Canary (`scripts/verify-privacy-canary.mjs`):** Executes `analyze`, `sha256Hex`, `pbkdf2Hex`, `aesGcmEncrypt`, and `generatePassword` with a unique canary secret while intercepting `globalThis.fetch`, `localStorage`, `sessionStorage`, and `console.log`, asserting **0 network calls, 0 storage writes, and 0 log leaks**.

---

## 3. Accessibility, Responsiveness & Resilience

- **WCAG AA Contrast (`scripts/check-contrast.mjs`):** Programmatically verifies $\ge 4.5:1$ contrast across all text, muted text, semantic status tags (`green`, `amber`, `red`), and primary buttons for both Light and Dark themes.
- **Zero-Leak WebGL Gate & 2D SVG Fallbacks:** `hasWebGL()` probes once, caches the result, and immediately releases the probe context. Every 3D stage sits inside `<Safe3D fallback={...}>` with an ErrorBoundary, rendering dedicated 2D SVG diagrams (`Scanner2DFallback`, `Fingerprint2DFallback`, `Inspection2DFallback`, `Vault2DFallback`, `Storage2DFallback`, `Risk2DFallback`, `Shield2DFallback`) when WebGL is unavailable or fails.
- **Reactive Reduced Motion:** `Safe3D` and `App` subscribe to `(prefers-reduced-motion: reduce)` changes, and CSS disables animations/transitions when requested.
- **Keyboard Navigation:** All segmented tablists and concept/weakness listboxes support `Arrow` / `Home` / `End` roving-tabindex navigation, and skip-links + focus-visible outlines are styled across both themes.

---

## 4. Documented Limitations

1. **Bounded Local Demonstrations:** Attack simulations are capped at 5,000 dictionary attempts and 150,000 brute-force attempts so they remain safe and responsive inside a browser tab; theoretical offline GPU / online rate-limited estimates are displayed separately via `estimateCrackingTime`.
2. **Local Blocklist Scope:** The bundled 1,000-entry common password list catches high-frequency passwords and rule variants offline, but absence from this small list is never proof that a password has never appeared in a real data breach.
3. **Educational Risk Model:** `Risk = Likelihood x Impact` illustrates credential sensitivity and risk reduction without claiming to replace formal organizational risk assessments (e.g., NIST RMF / ISO 27005).
4. **JavaScript Runtime Memory:** Passwords live only in ephemeral React state and are cleared on input clear/unmount, though exact memory zeroization cannot be guaranteed in a garbage-collected JavaScript engine.
