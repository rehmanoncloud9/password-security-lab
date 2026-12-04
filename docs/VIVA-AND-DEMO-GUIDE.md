# Viva & Five-Minute Demonstration Guide

**Project:** Password Security Analyzer (3rd Semester Information Security Project — NUST SEECS)

---

## 1. Five-Minute Live Demonstration Script

### Minute 1 — Screen 1: Analyzer & Theoretical Entropy Trap
1. Open the **Analyzer** home screen. Point out the privacy indicator (*"Your password stays on this device."*) and masked password input.
2. Click the **`Password1!`** sample (or type it) and click **Show**.
3. Highlight the key teaching moment:
   - Theoretical entropy reads **~65.7 bits** ($H = L \times \log_2 N$), which looks respectable on paper.
   - Yet our rule-based analyzer scores it **5/100 (Very Weak)**, highlights the weak characters, and flags `common-variant` across the four Analysis Stations.
4. Click **`correcthorsebatterystaple`** to show that even 117+ theoretical character bits fail when a phrase is famous or dictionary-predictable.
5. Scroll briefly to the **SHA-256 Digest & 3D Nibble Lattice** and click **Change one character** to demonstrate the **avalanche effect** (~50% of 256 bits flip immediately).

### Minute 2 — Screen 2: Security Inspection
1. Navigate to **Inspection**. Show the zoomed visual diagram explaining *why* attackers exploit the selected weakness and their exact advantage.
2. Click **Apply fix & rescan** and show the score jumping locally to Strong / Very Strong.

### Minute 3 — Screen 3: Bounded Attack Simulator
1. Navigate to **Attacks**. Run **Dictionary Attack** against `P@ssw0rd` (matches in milliseconds inside a Web Worker as the 3D vault breaches).
2. Switch to **Brute-Force**, pick **`a7b`** with `Digits + Lowercase (N = 36)`, show $N^L = 36^3 = 46,656$, and run it.
3. Enable **Compare two targets** to contrast a weak toy target against `kT9#vQ2$mZx7!pLw` (which hits the bounded attempt cap cleanly).

### Minute 4 — Screen 4: Secure Storage Lab
1. Navigate to **Storage Lab**. Show the leaked database table for **alice** and **bob** sharing the same password:
   - **Plain text** -> directly exposed.
   - **Base64** -> click **Decode Base64** to prove it is reversible with zero key.
   - **AES-GCM** -> click **Decrypt with key** and **Tamper 1 byte & verify** to show authenticated encryption fails closed.
   - **SHA-256 (Unsalted)** -> alice and bob have **identical** hashes (explain why this is NOT safe for production storage).
   - **SHA-256 + Salt** -> dispense new salts to show alice and bob immediately get **distinct** stored strings.
   - **PBKDF2 (Beyond Syllabus)** -> adjust iteration slider to show intentional computational cost.

### Minute 5 — Screens 5, 6 & Algorithms Defense
1. Open **Risk**: select **Banking & financial**, show `Password1!` gives **25/25 (Critical)** on the 5x5 matrix and an **80% risk reduction** after improvement.
2. Open **Improve**: generate a **6-word EFF passphrase** (`crypto.getRandomValues` + rejection sampling) and show the Before vs. After comparison without silently overwriting the user's input.
3. Open **Algorithms**: show the clean separation between **Course Concepts**, **Original Analyzer Logic**, and **Beyond-Syllabus Concepts**.

---

## 2. Technical Viva Question Bank

**Q1: Why doesn't $H = L \times \log_2(N)$ alone tell us if a password is strong?**
> $H = L \times \log_2(N)$ assumes every character was chosen independently and uniformly at random. Humans choose common words, substitutions (`@` for `a`), keyboard walks (`qwerty`), and years (`2024`). Our analyzer pairs theoretical entropy with rule-based detectors so `Password1!` (65.7 theoretical bits) still scores 5/100.

**Q2: Is your pattern detector a cryptographic algorithm?**
> **No.** We explicitly classify pattern detection and scoring as *original heuristic analyzer logic* in Section B of the Algorithms & Concepts page. Standard cryptographic primitives (SHA-256, AES-GCM, PBKDF2) are executed exclusively via the browser's Web Crypto API (`crypto.subtle`), never hand-rolled.

**Q3: Why is Base64 shown in the Storage Lab if it isn't secure?**
> To directly dispel the misconception that encoding equals encryption. Base64 uses a public 64-character alphabet with zero secret key—anyone can decode it instantly, as demonstrated by the Decode button.

**Q4: Why do you say unsalted SHA-256 is broken for password storage?**
> Two reasons: (1) identical passwords produce identical digests, exposing password reuse in a database leak and allowing precomputed rainbow-table lookups; (2) SHA-256 is engineered to be fast, so attackers can test billions of guesses per second on GPUs. Adding a unique per-user salt fixes identical hashes, and key-stretching KDFs (like PBKDF2, or Argon2id in production) address speed.

**Q5: Does adding a salt make a weak password like `123456` uncrackable?**
> **No.** A salt does not hide or strengthen a weak password against a targeted dictionary attack—it only forces the attacker to hash guesses separately for each user's salt and prevents precomputed lookup tables from working across all users at once.

**Q6: How does your password generator avoid modulo bias?**
> In `packages/core/src/generate.ts` (`secureRandomIndex`), we compute `acceptanceLimit = Math.floor(range / size) * size` and reject any random value `>= acceptanceLimit` before taking `val % size`. Every character or EFF word therefore has exact probability $1 / \text{size}$.

**Q7: How do you prove the user's password never leaves the device?**
> Three automated checks enforce it: (1) `scripts/lint-boundaries.mjs` statically forbids network APIs, `localStorage`, `sessionStorage`, cookies, `console.*`, and `Math.random()` across source files; (2) `scripts/verify-privacy-canary.mjs` runs all core functions with a canary string and asserts 0 network calls, 0 storage writes, and 0 log leaks; (3) the app runs 100% client-side with zero backend.

**Q8: What happens if a projector or classroom laptop has WebGL disabled?**
> Every 3D Three.js stage is wrapped in `<Safe3D fallback={...}>` with `canUse3D()` detection and an ErrorBoundary. If WebGL fails or is unsupported, the UI automatically renders crisp 2D SVG visualizations with the exact same state and educational clarity.
