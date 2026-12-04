# System Architecture & Data Flow

## 1. High-Level Component Architecture

All computation runs locally in the browser. Zero backend servers, zero analytics, and zero persistent password storage exist.

```mermaid
flowchart TD
    UI["React 19 + Framer Motion UI (apps/web/src/features)"]
    Scene["Lazy 3D WebGL Scenes + 2D SVG Fallbacks (Three.js / R3F)"]
    Worker["Web Worker (apps/web/src/workers/attackWorker.ts)"]
    Core["Pure TypeScript Engine (@psa/core)"]
    WebCrypto["Browser Web Crypto API (crypto.subtle & getRandomValues)"]

    UI -->|"In-memory password state"| Core
    UI -->|"Bounded attack request"| Worker
    Worker -->|"Dictionary / Brute-force / Pattern"| Core
    Core -->|"SHA-256, PBKDF2, AES-GCM, CSPRNG"| WebCrypto
    UI -->|"Tone, char flags, digest, vault state"| Scene
```

---

## 2. Privacy & Data-Flow Diagram

```mermaid
flowchart LR
    Input["User Password Input (Ephemeral React State)"]
    Analyzer["Rule Engine & Entropy (@psa/core)"]
    Hash["Web Crypto SHA-256 / AES-GCM / PBKDF2"]
    Attack["Local Bounded Worker"]
    Risk["Risk Matrix Engine"]
    Screen["UI Display (Masked by Default)"]

    Input --> Analyzer --> Screen
    Input --> Hash --> Screen
    Input --> Attack --> Screen
    Analyzer --> Risk --> Screen
```

**Enforced Invariants (verified by `scripts/lint-boundaries.mjs` and `scripts/verify-privacy-canary.mjs`):**
- Zero `fetch()`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon()` calls anywhere in `packages/core/src` or `apps/web/src`.
- Zero `localStorage`, `sessionStorage`, `indexedDB`, or cookie writes.
- Zero `console.log`/`warn`/`error` calls in password-handling source files.
- Zero `Math.random()` usage anywhere in `@psa/core` or `@psa/web`.

---

## 3. Analyzer Scoring Flowchart

```mermaid
flowchart TD
    Start(["Input: password string"]) --> Empty{"Length == 0?"}
    Empty -->|Yes| Idle["Return idle state"]
    Empty -->|No| Entropy["Compute L, N, and H = L x log2(N)"]
    Entropy --> Words["Check EFF word segmentation / famous phrases"]
    Words --> Common["Screen 1000-entry blocklist + leet/suffix variants"]
    Common --> Patterns["Detect keyboard walks, sequences, repeats, years"]
    Patterns --> Practical["Discount covered pattern spans to 6 bits/pattern"]
    Practical --> Cap{"Critical finding or L < 8?"}
    Cap -->|"Critical"| Cap5["Clamp score <= 5"]
    Cap -->|"L < 8"| Cap25["Clamp score <= 25"]
    Cap -->|"No"| Keep["Keep scaled score (0..100)"]
    Cap5 --> Out(["Output: Score, 4 Stations, Findings, Fixes"])
    Cap25 --> Out
    Keep --> Out
```

---

## 4. Module Directory Structure

```text
packages/core/src/
  rules/analyzer.ts     # Pure entropy, 4 stations, pattern & EFF word detectors
  crypto/index.ts       # Web Crypto SHA-256, Salting, Base64, AES-GCM, PBKDF2
  attacks/index.ts      # Bounded dictionary, brute-force (N^L), and pattern engines
  risk/index.ts         # Risk = Likelihood x Impact model & comparison
  generate.ts           # CSPRNG password & EFF passphrase rejection sampling
  blocklist/            # 1,000 common passwords with provenance metadata
  wordlist.ts           # 7,776-word EFF Large Wordlist (CC-BY-3.0-US)

apps/web/src/
  app/App.tsx           # Ephemeral in-memory password state & 7-view navigation
  features/analyzer/    # Screen 1: Analyzer + 4 Stations + SHA-256 HashPanel
  features/inspection/  # Screen 2: Interactive weakness zoom & Apply-Fix rescan
  features/attacks/     # Screen 3: Web Worker bounded attack simulator + comparison
  features/storage/     # Screen 4: Database leak simulator (6 storage methods)
  features/risk/        # Screen 5: 5x5 Risk Matrix + controls + reduction preview
  features/generator/   # Screen 6: CSPRNG improvement & Before/After comparison
  features/education/   # Section 9: Algorithms & Concepts academic defense hub
  components/3d/        # Lazy Three.js scenes (Scanner, Lattice, Vault, Machine)
  components/ui/        # Safe3D boundary, 2D SVG fallbacks, HowItWorks, SVG Icons
  workers/              # Web Worker for non-blocking attack simulations
```
