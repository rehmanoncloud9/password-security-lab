# Known Limitations

## Estimation & Entropy Limitations

- **Heuristic Estimates, Not Guarantees:** Strength scores and estimated entropy (bits = $\log_2(\text{estimatedGuesses})$) are computed locally by `zxcvbn-ts` 4.2.0. They represent model-based guessability estimates, not exact attack times or cryptographic proof of safety.
- **Local Blocklist Scope:** The bundled common-password blocklist contains ~1,000 high-frequency passwords. It is not a substitute for full-scale breach-corpus screening.
- **Online Breach Checking Disabled:** Per the privacy-first non-goals, automatic or default Have I Been Pwned (HIBP) / external breach checks are not exposed in the Workbench UI.
- **Session Reuse Scope:** Reuse and similarity checks compare only passwords explicitly entered during the current in-memory session and cannot detect cross-account reuse.

## Browser Runtime & Memory Limitations

- **Managed Memory:** JavaScript strings are immutable in V8/SpiderMonkey/JavaScriptCore. Clearing an input removes application references, but the browser runtime does not guarantee immediate physical memory zeroization.
- **Web Crypto Algorithm Coverage:** Browser `crypto.subtle` natively supports SHA-256 and PBKDF2-HMAC-SHA256, not Argon2id or bcrypt. Argon2id and bcrypt experiments require the local Python Research Lab API using synthetic fixtures.

## Benchmark & Attack Simulator Limitations

- **Hardware & Runtime Variability:** Measured timings (both browser Web Crypto and Python KDF benchmarks) reflect the user's current hardware, CPU load, browser/Python runtime, and thermal state. They must not be treated as universal cross-machine rankings or attacker GPU/ASIC crack-rate predictions.
- **Synthetic-Only Attack Simulator:** The Attack Simulator operates exclusively on small, deterministic, server-owned synthetic targets within strict server-enforced caps (10 seconds, 10,000 candidates, 1 active job). An inconclusive run within this budget does not mean a password is uncrackable.
- **Native KDF Cancellation:** Cooperative cancellation in the Python worker checks between candidate verifications; an in-flight native C-extension KDF call completes before stopping.
