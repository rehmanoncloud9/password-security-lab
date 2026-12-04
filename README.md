# Password Security Analyzer

Educational, browser only project for CS-353 Information Security (NUST SEECS). It answers: how secure is my password, why, how could it be attacked, how is it stored safely, and how do I improve it.

## Status (v2 branch)
| Phase | Scope | State |
|---|---|---|
| 1 | Repo audit | done |
| 2 | Scope lock, cleanup, analyzer, crypto, 2D shell | done |
| 3 | 3D scanner, SHA-256 fingerprint, avalanche demo | done |
| 4 | Inspection screen | planned |
| 5 | Attack simulator (bounded, Web Worker) | planned |
| 6 | Storage lab | planned |
| 7 | Risk matrix | planned |
| 8 | Improvement screen polish | planned |
| 9 to 11 | Education layer, QA, report and viva pack | planned |

Working now: Analyzer (2D plus lazy 3D scanner and fingerprint, 2D fallback), Improve screen, crypto module, shell with 6 routes.

## Scope decisions
- Browser only. No backend, no analytics, no persistence of passwords.
- 2D first, 3D (Three.js, react three fiber) added as progressive enhancement for Analyzer, Attacks and Storage lab. 3D is skipped without WebGL or with reduced motion.
- Tailwind and Framer Motion were deferred. Plain CSS tokens are enough for the shell; Framer Motion arrives with Phase 3.
- Removed from v1: FastAPI lab, zxcvbn, NIST engine, HIBP, Argon2, bcrypt, Levenshtein, exports, benchmarks. Old docs are kept in `docs-archive-v1/`.

## Algorithms
| Item | Kind | Where | Tested by |
|---|---|---|---|
| SHA-256, salted SHA-256 | course | `packages/core/src/crypto` | FIPS vector "abc", avalanche, salt tests |
| AES-GCM | course | same | round trip, tamper and wrong key fail |
| Base64 | encoding, not security | same | round trip |
| PBKDF2-HMAC-SHA256 | beyond course, repeated HMAC key derivation | same | published vectors, c = 1, 2, 4096 |
| Entropy H = L x log2(N) | course formula | `rules/analyzer.ts` | formula tests |
| Pattern rules (repeat, sequence, keyboard, year, leetspeak, common list) | our own rules, not cryptography | same | hard cases |
| CSPRNG generator, EFF wordlist | course | `generate.ts` | reused from v1 |

Known limitation: a passphrase of common words has high theoretical entropy and is not yet flagged. A word check is planned.

## Run
```
npm ci
npm run dev        # http://127.0.0.1:5173
npm test && npm run lint && npm run test:canary
```
Needs Node 24. License and wordlist provenance are preserved from v1.
