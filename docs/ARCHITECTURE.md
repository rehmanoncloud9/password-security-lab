# Architecture

## Overview

**Password Security Workbench** is structured as a dual-domain monorepo with a hard architectural separation between **Personal Tools** (100% browser-local) and **Research Lab** (optional loopback Python service operating exclusively on synthetic data).

```mermaid
flowchart LR
  USER[User] --> WEB[React Workbench]
  WEB -->|Synchronous local calls| CORE[TypeScript Core]
  CORE --> EST[zxcvbn-ts Estimator]
  CORE --> POLICY[NIST SP 800-63B-4 Policy Evaluator]
  CORE --> REUSE[In-Memory Reuse Checker]
  CORE --> GEN[Web Crypto CSPRNG Generator]
  WEB -->|On-device Web Crypto| WC[SHA-256 and PBKDF2-HMAC-SHA256]
  WEB -->|Synthetic fixture IDs only| API[FastAPI 127.0.0.1:8000]
  API --> CRYPTO[Argon2id / bcrypt / PBKDF2 / SHA-256]
  API --> ATTACKS[Bounded Synthetic Attack Worker]
  API --> BENCH[Warmed Local Benchmark]
```

## Module Responsibilities

| Module | Responsibility | Trust Boundary |
|---|---|---|
| `packages/core/src/analyze.ts`, `estimator.ts` | Pattern-aware strength classification, estimated guesses, and findings | Pure browser-local TypeScript; no network or storage |
| `packages/core/src/policy.ts` | NIST SP 800-63B-4 and configurable policy checks + local 1,000-entry blocklist | Browser-local synchronous evaluation |
| `packages/core/src/reuse.ts` | In-memory exact and Levenshtein similarity comparison | Browser-local; returns indices only |
| `packages/core/src/generate.ts` | Unbiased CSPRNG password and EFF 7,776-word passphrase generation | `crypto.getRandomValues` rejection sampling |
| `apps/web/src/app/webcrypto-hashing.ts` | Browser-native SHA-256 and PBKDF2-HMAC-SHA256 hashing, verification, and warmed 5-run timing | `crypto.subtle` + `performance.now()`; works offline |
| `apps/web/src/app/export.ts` | Secret-free JSON and CSV report serialization | Explicit allowlist; excludes password values and derived secrets |
| `apps/lab-api/app/main.py`, `schemas.py` | Loopback FastAPI service with strict schema validation and body-size caps | Binds `127.0.0.1:8000`; rejects arbitrary passwords (`HTTP 422`) |
| `apps/lab-api/app/crypto.py`, `benchmark.py` | Native Argon2id, bcrypt, PBKDF2, and SHA-256 hashing and warmed benchmarks | Synthetic fixtures only |
| `apps/lab-api/app/attacks.py` | Six deterministic attack strategies against fixed internal targets | Server-enforced limits: 10s max, 10,000 attempts max, 1 active job |

## Privacy Boundaries

1. **Zero Personal Password Transmission:** Personal password inputs in Password Intelligence, Policy Evaluator, Session Reuse Check, and Password Generator never leave browser memory.
2. **Offline Independence:** All Personal Tools—including Browser Web Crypto hashing—operate normally when the Python Research Lab API is offline.
3. **No Persistent Secret Storage:** `localStorage` stores only the UI theme key (`psl-theme`). No cookies, `sessionStorage`, `IndexedDB`, or telemetry are used.
4. **Loopback-Only Research Lab:** `apps/lab-api` binds to `127.0.0.1`, disables access-body logging, enforces CORS for `http://127.0.0.1:5173`, and operates only on server-owned synthetic fixtures.
