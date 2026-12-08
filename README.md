# Password Security Analyzer

**A privacy-first, interactive 3D/2D security workbench built with TypeScript, React 19, Three.js (`@react-three/fiber` + `drei`), Web Workers, and the Web Crypto API.**

Developed as a 3rd-semester Information Security project at **NUST SEECS**, Password Security Analyzer demonstrates why theoretical entropy alone misleads, how real-world attacks exploit human patterns, why fast hashes fail in credential leaks, and how unbiased CSPRNG generation mitigates risk—all **100% locally in browser memory**.

---

to run it locally use these commands instead:
node --version   # use v24.x
npm --version    # use v11.x
npm ci
npm run build --workspace @psa/core
npm run dev

## Key Capabilities

| # | Screen | Route | What It Demonstrates |
|---|---|---|---|
| **01** | **Analyzer** | `#analyzer` | Masked-by-default input, theoretical entropy $H = L \times \log_2(N)$ vs. practical 0–100 score, 4 analysis stations, character-level weakness highlights, and live SHA-256 8x8 3D nibble lattice with avalanche bit-flip counter. |
| **02** | **Inspection** | `#inspection` | Interactive weakness explorer with a 3D forensic specimen bench, attacker-advantage breakdown, and one-click local **Apply fix & rescan**. |
| **03** | **Attacks** | `#attacks` | Non-blocking Web Worker bounded **Dictionary**, **Brute-Force** ($N^L$ odometer), and **Pattern** simulations with **Stop** cancellation, side-by-side target comparison, mathematical GPU/online time estimates, and a hinged 3D vault arena. |
| **04** | **Storage Lab** | `#storage` | Dual-stream database leak simulator comparing **Plain text**, **Base64**, **AES-GCM**, **SHA-256**, **SHA-256 + 128-bit Salt**, and **PBKDF2-HMAC-SHA256** across two users sharing the same password. |
| **05** | **Risk** | `#risk` | $\text{Risk} = \text{Likelihood} \times \text{Impact}$ across `General`, `Social`, `Email`, and `Banking` accounts, plotted on a 5x5 extruded 3D terrain with a reduction-trajectory arc and prioritized security controls. |
| **06** | **Improve** | `#improve` | Web Crypto (`crypto.getRandomValues`) password and 7,776-word EFF passphrase generator using unbiased rejection sampling, live option regeneration, and Before/After score delta. |
| **07** | **Algorithms** | `#algorithms` | Viva-ready reference separating **Course Concepts**, **Original Analyzer Logic**, and **Beyond-Syllabus Techniques** with formulas, complexities, and source links. |

---

## 3D Spatial Stage & Resilience

Every 3D visualization runs inside a shared **`Stage3D`** + **`SceneStudio`** pipeline (`apps/web/src/components/3d/`):

- **Zero Context Leaks:** `hasWebGL()` (`apps/web/src/utils/webgl.ts`) probes WebGL once, caches the result, and immediately releases the probe context.
- **Adaptive Quality Tiers:** `PerformanceMonitor` dynamically scales DPR and post-effects (contact shadows, ambient sparkles) across tiers `0`–`2`.
- **Power & Tab-Visibility Aware:** Pauses the render loop automatically when the browser tab is hidden and recovers from `webglcontextlost` events cleanly.
- **Instanced & Frame-Rate Independent:** Repeated 3D geometry (character keycaps, SHA-256 lattice pillars, vault bolts, risk bars, data packets, shield orbital nodes) uses GPU instancing and `MathUtils.damp` with clamped `dt`.
- **Automatic 2D SVG Fallbacks:** `<Safe3D>` listens to `prefers-reduced-motion` and WebGL availability, seamlessly rendering crisp 2D SVG diagrams (`VisualFallbacks.tsx`) when WebGL is disabled or unavailable.

---

## Privacy & Security Guarantees

- **100% Offline & Client-Side:** Zero backend servers, zero telemetry, and zero external HDRI/asset fetches.
- **Ephemeral RAM Only:** Passwords never touch `localStorage`, `sessionStorage`, `indexedDB`, cookies, URL hashes, or `console.*`.
- **CSPRNG Only:** Zero `Math.random()` usage anywhere in `@psa/core` or `@psa/web`; all random bytes come from `globalThis.crypto.getRandomValues`.
- **Automated Enforcement:** Verified on every check via `scripts/lint-boundaries.mjs`, `scripts/check-contrast.mjs`, and `scripts/verify-privacy-canary.mjs`.

---

## Quick Start

**Prerequisites:** Node.js `24.x` and npm `11.x`

```powershell
npm ci
npm run dev
```

### Verification Suite

```powershell
npm run typecheck    # Strict TypeScript check across @psa/core and @psa/web
npm test             # 49 core unit tests + 12 web UI tests (Vitest)
npm run lint         # Privacy boundary lint + WCAG AA (4.5:1) contrast check
npm run build        # Production TypeScript + Vite bundle
npm run test:canary  # Runtime canary asserting 0 network, storage, or log leaks
```

---

## Repository Structure

```text
packages/core/src/   # Pure TypeScript engine (analyzer, crypto, attacks, risk, CSPRNG, EFF wordlist).
apps/web/src/        # React 19 UI, Web Worker, shared 3D kit, 6 interactive 3D scenes, 2D SVG fallbacks.
scripts/             # Boundary linter, WCAG contrast checker, and runtime privacy canary.
docs/                # Academic architecture, algorithms, testing, and viva guides.
```

---

## Documentation

- [Architecture & Data Flow](docs/ARCHITECTURE-AND-DATA-FLOW.md)
- [Algorithms, Formulas & Complexity Reference](docs/ALGORITHMS-AND-COMPLEXITY.md)
- [Testing, Accessibility & Privacy Verification Report](docs/TESTING-AND-PRIVACY-REPORT.md)
- [Viva & Five-Minute Demonstration Guide](docs/VIVA-AND-DEMO-GUIDE.md)
