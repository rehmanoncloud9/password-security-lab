# Password Security Workbench

**A privacy-first security engineering workbench** for developers, AppSec specialists, security consultants, technical founders, and trainers.

Password Security Workbench pairs a **100% on-device browser engine** (Personal Tools) with an optional, strictly separated **loopback Python laboratory** (Research Lab) for native KDF experiments and bounded synthetic attack demonstrations.

---

## Primary Use Cases

- **Password Intelligence:** Analyze real passwords locally for strength classification, estimated entropy (bits), pattern/dictionary weaknesses, NIST SP 800-63B-4 policy compliance, and actionable recommendations—with secret-free JSON/CSV report export.
- **Secure Password Generation:** Generate cryptographically random passwords and 7,776-word EFF passphrases using `crypto.getRandomValues` with rejection sampling.
- **Session Reuse & Similarity Checks:** Compare candidate passwords in-memory within the current session without persisting history.
- **Hashing Laboratory:** Experiment with **SHA-256** and **PBKDF2-HMAC-SHA256** directly in the browser via Web Crypto (with warmed 5-run median/IQR timings and side-by-side comparison), and **Argon2id**, **bcrypt**, **PBKDF2-HMAC-SHA256**, and **SHA-256** on the local Python Research Lab using synthetic fixtures.
- **Controlled Attack Simulator (Synthetic Only):** Demonstrate dictionary, brute-force, pattern, suffix, substitution, and two-word combination attacks against fixed internal synthetic targets with server-enforced time, attempt, and concurrency caps.
- **Benchmarks & Secret-Free Reports:** Measure local KDF latency and export secret-free JSON/CSV reports for engineering documentation or client education.

---

## Privacy Model & Dual-Domain Architecture

The workbench enforces a strict architectural boundary between **Personal Tools** and **Research Lab**:

| Domain | Real Passwords Allowed? | Execution Environment | Network / Backend | Persistence |
|---|---|---|---|---|
| **Personal Tools** (Intelligence, Generator, Policy, Reuse, Browser Web Crypto) | **Yes** | 100% browser memory | **None** (works completely offline) | None (only `psl-theme` display preference in `localStorage`) |
| **Research Lab** (Python Native KDFs, Attack Simulator, Benchmarks) | **No** (synthetic fixtures only) | Local loopback (`127.0.0.1:8000`) | Loopback FastAPI only | Ephemeral process memory only (TTL-bounded) |

- Personal passwords **never** leave the user's device, are **never** sent to the Python service, and are **never** included in exported reports.
- The Python Research Lab rejects free-form user passwords (`HTTP 422`) and accepts only fixed server-owned synthetic fixture/target identifiers.
- Automated static boundary lint (`scripts/lint-boundaries.mjs`), privacy canary verification (`scripts/verify-privacy-canary.mjs`), and export sanitization tests enforce these guarantees.

---

## Technology Stack

- **Core (`@psa/core`):** TypeScript, `zxcvbn-ts` 4.2.0, EFF large wordlist (7,776 words), local common-password blocklist, Web Crypto CSPRNG.
- **Frontend (`@psa/web`):** React 19, TypeScript, Vite 7, Lucide icons, Web Crypto (`crypto.subtle`), glassmorphic design system (`docs/DESIGN.md`).
- **Research Lab API (`apps/lab-api`):** Python 3.10–3.12, FastAPI, Uvicorn, `argon2-cffi`, `bcrypt`, `hashlib`, `psutil`.

---

## Prerequisites

- **Node.js 24.x** and **npm 11.x**
- **Python 3.10–3.12** (only required if running the optional Research Lab API)

---

## Installation & Startup

### 1. Install Frontend & Core Dependencies

From the repository root:

```powershell
npm ci
```

### 2. Start Personal Tools (Frontend Only)

Personal Tools (Password Intelligence, Generator, Policy Evaluator, Reuse Check, and Browser Web Crypto Hashing) run completely without Python:

```powershell
npm run dev
```

Open `http://127.0.0.1:5173`.

### 3. Start the Optional Research Lab API (Second Terminal)

On **Windows (PowerShell)**:

```powershell
python -m venv apps/lab-api/.venv
apps/lab-api/.venv/Scripts/python.exe -m pip install -r apps/lab-api/requirements-test.lock
Set-Location apps/lab-api
.\.venv\Scripts\python.exe -m app.main
```

On **macOS / Linux**:

```bash
python3 -m venv apps/lab-api/.venv
apps/lab-api/.venv/bin/python -m pip install -r apps/lab-api/requirements-test.lock
cd apps/lab-api
.venv/bin/python -m app.main
```

The API binds strictly to `http://127.0.0.1:8000` (docs at `http://127.0.0.1:8000/docs`).

---

## Testing & Verification

From the repository root:

```powershell
npm run lint          # Privacy boundary lint + WCAG 2.1 AA contrast check
npm run typecheck     # TypeScript checks across all workspaces
npm test              # 31 Vitest core tests + 12 web SSR/export/WebCrypto checks
npm run test:canary   # 7 automated privacy canary checks
npm run build         # Production Vite + TypeScript build
```

From `apps/lab-api/`:

```powershell
.\.venv\Scripts\python.exe -m ruff check app tests
.\.venv\Scripts\python.exe -m pytest -q tests
```

---

## Project Structure

```text
├── apps/
│   ├── web/          # React + Vite frontend (Personal Tools + Research Lab UI)
│   └── lab-api/      # Loopback-only FastAPI service (synthetic fixtures & attacks)
├── packages/
│   └── core/         # Pure TypeScript analysis, policy, reuse & CSPRNG core
├── examples/
│   └── sdk-consumer/ # Standalone @psa/core consumer verification
├── scripts/          # Boundary lint, contrast check, privacy canary, dev launcher
└── docs/             # DESIGN.md, ARCHITECTURE.md, KNOWN-LIMITATIONS.md, etc.
```

---

## Security & Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security Policy](SECURITY.md)
- [Known Limitations](docs/KNOWN-LIMITATIONS.md)
- [Design System](docs/DESIGN.md)
