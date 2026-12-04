# Password Security Analyzer

A privacy-first, interactive 3D/2D **Password Security Analyzer** built as a 3rd-semester Information Security project (NUST SEECS). Everything runs **100% locally in browser memory** using TypeScript, React 19, Three.js, Framer Motion, Web Workers, and the Web Crypto API.

## Six Connected Screens + Academic Layer

1. **Analyzer (`#analyzer`)** — Real-time password input (masked by default), 3D optical scanner (with 2D fallback), theoretical entropy $H = L \times \log_2(N)$ vs. practical rule-based score (0–100), four analysis stations (Length, Character Variety, Common Passwords, Pattern Detection), and live SHA-256 fingerprint + avalanche effect demo.
2. **Inspection (`#inspection`)** — Interactive per-weakness explorer with visual diagrams, attacker advantage explanations, and one-click local **Apply fix & rescan**.
3. **Attack Simulator (`#attacks`)** — Web Worker bounded dictionary, brute-force ($N^L$ odometer), and pattern-based attack simulations against toy targets or current in-memory input, with side-by-side target comparison and a 3D vault scene.
4. **Storage Lab (`#storage`)** — Interactive database leak simulator comparing **Plain text**, **Base64 encoding**, **AES-GCM encryption**, **SHA-256 hashing**, **SHA-256 + Random Salt**, and **PBKDF2-HMAC-SHA256 (beyond syllabus)** across two users sharing the same password.
5. **Risk Assessment (`#risk`)** — Educational `Risk = Likelihood x Impact` report across account categories (`General`, `Social`, `Email`, `Banking`) plotted on an interactive 5x5 heatmap with Before/After risk reduction.
6. **Improve (`#improve`)** — Web Crypto CSPRNG password & 7,776-word EFF passphrase generator using unbiased rejection sampling, with Before/After comparison.
7. **Algorithms & Concepts (`#algorithms`)** — Viva-ready academic breakdown separating **Course Concepts**, **Original Analyzer Logic**, and **Additional Concepts Beyond Syllabus**.

## Privacy Guarantees

- Zero backend servers; works completely offline.
- Zero network transmission, zero `localStorage`/`sessionStorage`/cookies, zero `console.*` password logging, and zero `Math.random()`.
- Enforced automatically by `npm run lint` (`scripts/lint-boundaries.mjs` + `scripts/check-contrast.mjs`) and `npm run test:canary` (`scripts/verify-privacy-canary.mjs`).

## Prerequisites & Commands

- **Node.js 24.x** and **npm 11.x**

```powershell
npm ci
npm run dev
```

Verification suite:

```powershell
npm run typecheck
npm test
npm run lint
npm run build
npm run test:canary
```

## Academic Documentation

- [Algorithms & Complexity](docs/ALGORITHMS-AND-COMPLEXITY.md)
- [Architecture & Data Flow](docs/ARCHITECTURE-AND-DATA-FLOW.md)
- [Testing & Privacy Report](docs/TESTING-AND-PRIVACY-REPORT.md)
- [Viva & 5-Minute Demo Guide](docs/VIVA-AND-DEMO-GUIDE.md)
