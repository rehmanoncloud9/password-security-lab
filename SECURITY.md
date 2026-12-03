# Security Policy

## Scope and Safe Use

**Password Security Workbench** is a local-first security engineering and educational workbench.

- **Personal Tools** run entirely in browser memory and are safe for evaluating personal or candidate passwords on-device.
- **Research Lab** (`apps/lab-api`) is a local loopback service (`127.0.0.1:8000`) designed exclusively for **synthetic fixtures and controlled demonstrations**. Never expose it on a public network, reverse proxy, or LAN interface.
- The Attack Simulator accepts only fixed internal synthetic target identifiers and enforces server-side limits (maximum 10 seconds, 10,000 attempts, 1 concurrent job). It cannot be used to crack arbitrary hashes or target external systems.

## Sensitive-Data Handling

- Personal passwords are held in transient React component state only and are never persisted to `localStorage`, `sessionStorage`, `IndexedDB`, cookies, or URLs.
- Exported JSON and CSV reports use an explicit allowlist of non-secret metadata (scores, entropy estimates, policy outcomes, weakness categories, and recommendations) and never include plaintext passwords or derived secrets.
- The Python Research Lab disables request access logging and holds short-lived synthetic verifier/job records in bounded process memory only.

## Known Security Assumptions

- Browser memory in a managed JavaScript runtime cannot be deterministically zeroized; closing or reloading the tab releases transient state.
- Local blocklist checks use a bundled 1,000-entry common password list, not an online breach corpus.

## Reporting a Vulnerability

Do not include real passwords, account credentials, or live hashes in a report. Send findings privately to the repository maintainers with affected commit/version, impact, minimal synthetic reproduction, and suggested mitigation.
