# System Architecture & Data Flow

## 1. High-Level Component Architecture

All computation executes strictly in browser memory. There are zero backend servers, zero analytics, zero external asset/HDRI fetches, and zero persistent password storage.

```mermaid
flowchart TD
    UI["React 19 UI (apps/web/src/features)"]
    Safe3D["Safe3D Gate + 2D SVG Fallbacks (components/ui)"]
    Stage["Stage3D + SceneStudio + Shared 3D Kit (components/3d/kit)"]
    Scenes["6 Lazy Three.js Scenes (Scanner, Inspection, Vault, Refinery, Risk, Shield)"]
    Worker["Web Worker (workers/attackWorker.ts)"]
    Core["Pure TypeScript Engine (@psa/core)"]
    WebCrypto["Browser Web Crypto API (crypto.subtle & getRandomValues)"]

    UI -->|"In-memory password state"| Core
    UI -->|"Bounded attack request / Stop"| Worker
    Worker -->|"Throttled progress (50 ms) & result"| UI
    Worker -->|"Dictionary / Brute-force / Pattern"| Core
    Core -->|"SHA-256, PBKDF2, AES-GCM, CSPRNG"| WebCrypto
    UI --> Safe3D
    Safe3D -->|"WebGL + motion allowed"| Stage --> Scenes
```

---

## 2. Privacy & Data-Flow Diagram

```mermaid
flowchart LR
    Input["User Password Input (Ephemeral React State)"]
    Analyzer["Rule Engine & Entropy (@psa/core)"]
    Hash["Web Crypto SHA-256 / AES-GCM / PBKDF2"]
    Attack["Local Bounded Worker (Throttled)"]
    Risk["Risk Matrix & Control Prioritizer"]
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
    Words --> Common["Screen 1,000-entry blocklist + leet & prefix/suffix variants"]
    Common --> Patterns["Detect horizontal/diagonal walks, sequences, repeats, years"]
    Patterns --> Practical["Discount covered spans + cap overlap pattern credit"]
    Practical --> Cap{"Critical finding or L < 8?"}
    Cap -->|"Critical"| Cap5["Clamp score <= 5"]
    Cap -->|"L < 8"| Cap25["Clamp score <= 25"]
    Cap -->|"No"| Keep["Keep scaled score (0..100)"]
    Cap5 --> Out(["Output: Score, 4 Stations, Findings, Fixes"])
    Cap25 --> Out
    Keep --> Out
```

---

## 4. 3D Rendering Pipeline (`apps/web/src/components/3d/`)

- **WebGL Probe (`utils/webgl.ts`):** `hasWebGL()` probes once, caches the boolean result, and immediately invokes `WEBGL_lose_context.loseContext()` so re-renders never leak browser WebGL contexts.
- **Stage Wrapper (`kit/Stage3D.tsx`):** Wraps `<Canvas>` with `ACESFilmicToneMapping`, `PerformanceMonitor` adaptive quality tiers (`0` lean, `1` balanced, `2` full fidelity), tab-visibility pause (`frameloop={visible ? "always" : "never"}`), and automatic remount recovery on `webglcontextlost`.
- **Shared Studio (`SceneStudio.tsx`):** Provides procedural `Lightformer` reflections, dynamic accent lighting + floor calibration ring, `ContactShadows` (tier > 0), `Sparkles` (tier 2), and `CameraDirector` which glides to target views and yields immediately on user drag.
- **Geometry & Instancing (`kit/geo.ts`, `kit/Boxes.tsx`):** Caches shared `RoundedBoxGeometry` buffers across scenes and batches repeated elements (character rails, 64-pillar SHA-256 lattice, 20-tick spatial meter, 8 vault bolts, 16 storage packets, 25 risk bars, 24 shield orbital nodes) into single `InstancedMesh` draw calls.

---

## 5. Module Directory Structure

```text
packages/core/src/
  rules/analyzer.ts     # Entropy, 4 stations, pattern, diagonal walk & EFF word detectors
  crypto/index.ts       # Web Crypto SHA-256, Salting, Base64, AES-GCM, PBKDF2
  attacks/index.ts      # Bounded dictionary, brute-force (N^L), pattern & time estimator
  risk/index.ts         # Risk = Likelihood x Impact, dynamic control prioritization
  generate.ts           # CSPRNG password & EFF passphrase rejection sampling
  blocklist/            # 1,000 common passwords with provenance metadata
  wordlist.ts           # 7,776-word EFF Large Wordlist (CC-BY-3.0-US)

apps/web/src/
  app/App.tsx           # Ephemeral in-memory password state, theme toggle & 7-view nav
  features/analyzer/    # Screen 1: Analyzer + 4 Stations + SHA-256 Digest & Lattice
  features/inspection/  # Screen 2: Interactive weakness zoom & Apply-Fix rescan
  features/attacks/     # Screen 3: Web Worker bounded simulator, Stop & time estimates
  features/storage/     # Screen 4: Database leak simulator (6 storage methods, 128-bit salts)
  features/risk/        # Screen 5: 5x5 Risk Matrix + prioritized controls + reduction arc
  features/generator/   # Screen 6: Live CSPRNG improvement & Before/After delta
  features/education/   # Section 9: Algorithms & Concepts academic defense hub
  components/3d/        # Lazy Three.js scenes + shared kit/ + AttackerFigure + SpatialMeter3D
  components/ui/        # Safe3D boundary, 2D SVG fallbacks, MeterHud, SVG Icons
  workers/              # attackWorker.ts with 50 ms progress throttling & error handling
```
