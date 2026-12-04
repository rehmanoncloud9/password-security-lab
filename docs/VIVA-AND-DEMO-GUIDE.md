# Viva & Five-Minute Demonstration Guide

**Project:** Password Security Analyzer (3rd Semester Information Security Project — NUST SEECS)

---

## 1. Five-Minute Live Demonstration Script

### Minute 1 — Screen 1: Analyzer & Theoretical Entropy Trap
1. Open the **Analyzer** home screen. Point out the privacy indicator (*"Your password stays on this device."*) and masked password input.
2. Click the **`Password1!`** sample and click **Show**.
3. Highlight the key teaching moment:
   - Theoretical entropy reads **~65.7 bits** ($H = L \times \log_2 N$), which looks respectable on paper.
   - Yet our rule-based analyzer scores it **5/100 (Very Weak)**, highlights weak characters in the 3D crystal arc, and pushes the 3D attacker figure inside the gyroscope gate.
4. Click **`correcthorsebatterystaple`** to show that even 117+ theoretical character bits fail when a phrase is famous or dictionary-predictable.
5. Switch to the **SHA-256** tab to show the **3D 8x8 Nibble Lattice**, then click **Change one character** to animate the **avalanche effect** (~50% of 256 bits flip).

### Minute 2 — Screen 2: Security Inspection
1. Navigate to **Inspection**. Select a weakness to view its 3D forensic specimen on the laser bench, its attacker advantage, and the exact remediation.
2. Click **Apply fix & rescan** to repair the password locally and watch the score jump to Strong / Very Strong.

### Minute 3 — Screen 3: Bounded Attack Simulator
1. Navigate to **Attacks**. Run **Dictionary Attack** against `P@ssw0rd` (matches almost instantly in a Web Worker as the hinged 3D vault door swings open).
2. Switch to **Brute-Force**, pick **`a7b`** with `Digits + Lowercase (N = 36)`, note $N^L = 36^3 = 46,656$ and the mathematical offline GPU vs. online rate-limited time estimates, and run it (point out the **Stop** button for canceling long runs).
3. Enable **Compare two targets** to contrast a weak toy target against `kT9#vQ2$mZx7!pLw` (which triggers the emerald deflection shield at the bounded cap).

### Minute 4 — Screen 4: Secure Storage Lab
1. Navigate to **Storage Lab**. Show the leaked database table for **alice** and **bob** sharing the same password while the 3D dual-stream refinery animates packet flow:
   - **Plain text** -> directly exposed.
   - **Base64** -> click **Decode Base64** (under **Interact**) to prove it is reversible with zero key.
   - **AES-GCM** -> click **Decrypt with key** and **Tamper 1 byte** to show authenticated encryption fails closed.
   - **SHA-256** -> alice and bob have **identical** hashes (both 3D streams exit the same color).
   - **SHA-256 + Salt** -> dispense new 128-bit salts to show alice and bob immediately diverge.
   - **PBKDF2 (Extra)** -> adjust the debounced iteration slider to demonstrate intentional key-stretching cost.

### Minute 5 — Screens 5, 6 & Algorithms Defense
1. Open **Risk**: select **Banking & financial**, show `Password1!` gives **25/25 (Critical)** on the 3D 5x5 risk terrain with an **80% reduction** trajectory arc and prioritized controls.
2. Open **Improve**: generate a **6-word EFF passphrase** (`crypto.getRandomValues` + rejection sampling), observe the `+pts` score delta, and click **Test in Analyzer** if desired.
3. Open **Algorithms**: filter across **All / Course / Ours / Extra** to show the clear academic separation.

---

## 2. Technical Viva Question Bank

**Q1: Why doesn't $H = L \times \log_2(N)$ alone tell us if a password is strong?**
> $H = L \times \log_2(N)$ assumes every character was chosen independently and uniformly at random. Humans choose common words, substitutions (`@` for `a`), keyboard walks (`qwerty`, `1qaz`), and years (`2024`). Our analyzer pairs theoretical entropy with rule-based detectors so `Password1!` (65.7 theoretical bits) still scores 5/100.

**Q2: Is your pattern detector a cryptographic algorithm?**
> **No.** We explicitly classify pattern detection and scoring as *original heuristic analyzer logic* in Section B of the Algorithms & Concepts page. Standard cryptographic primitives (SHA-256, AES-GCM, PBKDF2) are executed exclusively via the browser's Web Crypto API (`crypto.subtle`), never hand-rolled.

**Q3: Why is Base64 shown in the Storage Lab if it isn't secure?**
> To directly dispel the misconception that encoding equals encryption. Base64 uses a public 64-character alphabet with zero secret key—anyone can decode it instantly, as demonstrated by the Decode button.

**Q4: Why do you say unsalted SHA-256 is broken for password storage?**
> Two reasons: (1) identical passwords produce identical digests, exposing password reuse in a database leak and allowing precomputed rainbow-table lookups; (2) SHA-256 is engineered to be fast, so attackers can test billions of guesses per second on GPUs. Adding a unique per-user 128-bit salt fixes identical hashes, and key-stretching KDFs (like PBKDF2, or Argon2id in production) address speed.

**Q5: Does adding a salt make a weak password like `123456` uncrackable?**
> **No.** A salt does not hide or strengthen a weak password against a targeted dictionary attack—it only forces the attacker to hash guesses separately for each user's salt and prevents precomputed lookup tables from working across all users at once.

**Q6: How does your password generator avoid modulo bias?**
> In `packages/core/src/generate.ts` (`secureRandomIndex`), we compute `acceptanceLimit = Math.floor(range / size) * size` and reject any random value `>= acceptanceLimit` before taking `val % size`. Every character or EFF word therefore has exact probability $1 / \text{size}$.

**Q7: How do you prove the user's password never leaves the device?**
> Three automated checks enforce it: (1) `scripts/lint-boundaries.mjs` statically forbids network APIs, `localStorage`, `sessionStorage`, cookies, `console.*`, and `Math.random()` across source files; (2) `scripts/verify-privacy-canary.mjs` runs all core functions with a canary string and asserts 0 network calls, 0 storage writes, and 0 log leaks; (3) the app runs 100% client-side with zero backend.

**Q8: What happens if a projector or classroom laptop has WebGL disabled or prefers reduced motion?**
> `hasWebGL()` probes once without leaking contexts, and every 3D stage is wrapped in `<Safe3D fallback={...}>` with an ErrorBoundary and live `(prefers-reduced-motion: reduce)` listener. If WebGL fails or is disabled, the UI renders dedicated 2D SVG visualizations for all six 3D scenes with identical state and clarity.
