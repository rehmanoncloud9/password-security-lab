# Algorithms, Formulas, and Complexity Reference

This document maps every implemented mechanism in **Password Security Analyzer** to its academic classification, mathematical formula, asymptotic complexity, source module, and interactive screen.

---

## 1. Academic Classification Table

| Concept | Academic Classification | Course Scope | Source Implementation | Screen |
|---|---|---|---|---|
| **SHA-256** | Cryptographic hash algorithm (FIPS 180-4) | A. Course Concept | `packages/core/src/crypto/index.ts` (`sha256Hex`, `bitDifference`) | Analyzer & Storage Lab |
| **Cryptographic Salting** | Password-storage security technique | A. Course Concept | `packages/core/src/crypto/index.ts` (`generateSalt`, `sha256Salted`) | Storage Lab |
| **Base64 Encoding** | Binary-to-text encoding (not security) | A. Course Concept | `packages/core/src/crypto/index.ts` (`base64Encode`, `base64Decode`) | Storage Lab |
| **AES-GCM** | Authenticated symmetric encryption | A. Course Concept | `packages/core/src/crypto/index.ts` (`aesGcmEncrypt`, `aesGcmDecrypt`) | Storage Lab |
| **Dictionary Attack** | Password attack technique | A. Course Concept | `packages/core/src/attacks/index.ts` (`runDictionaryAttack`) | Attack Simulator |
| **Brute-Force Search** | Exhaustive search algorithm | A. Course Concept | `packages/core/src/attacks/index.ts` (`runBruteForceAttack`, `computeSearchSpace`, `estimateCrackingTime`) | Attack Simulator |
| **Entropy** | Mathematical search-space measure | A. Course Concept | `packages/core/src/rules/analyzer.ts` (`entropy`, `charsetSize`) | Analyzer |
| **Risk = Likelihood x Impact** | Information security risk model | A. Course Concept | `packages/core/src/risk/index.ts` (`assessRisk`, `compareRiskReduction`) | Risk Assessment |
| **Pattern Detection & Scoring** | Original analyzer logic (not a crypto algorithm) | B. Original Logic | `packages/core/src/rules/analyzer.ts` (`analyze`, `findDictionaryWords`, etc.) | Analyzer & Inspection |
| **PBKDF2-HMAC-SHA256** | Password-based key derivation function | C. Beyond Syllabus | `packages/core/src/crypto/index.ts` (`pbkdf2Hex`) | Storage Lab |
| **CSPRNG Rejection Sampling** | Unbiased random generation | C. Beyond Syllabus | `packages/core/src/generate.ts` (`secureRandomIndex`, `generatePassword`) | Improve & Inspection |

---

## 2. Detailed Algorithm Specifications

### A. SHA-256 (`sha256Hex`, `bitDifference`)
- **Purpose:** Demonstrate one-way deterministic password fingerprinting, fixed 256-bit output length, and the avalanche effect.
- **Input -> Process -> Output:** Arbitrary UTF-8 string -> 64 compression rounds via Web Crypto `crypto.subtle.digest("SHA-256", ...)` -> 64-character hex digest (256 bits).
- **Complexity:** $O(n)$ in input byte length $n$.
- **Security Note:** Fast unsalted SHA-256 is **not** appropriate for production password storage because modern hardware evaluates billions of guesses per second.

### B. Salting (`generateSalt`, `sha256Salted`)
- **Purpose:** Prevent identical passwords from producing identical stored hashes and defeat precomputed lookup / rainbow tables.
- **Input -> Process -> Output:** Password + 128-bit (`16`-byte) CSPRNG salt -> `H(salt || password)` -> unique per-user record.
- **Clarification:** A salt does not make a weak password uncrackable; it forces attackers to test guesses independently per user.

### C. Encoding vs. Encryption vs. Hashing (`base64Encode`, `aesGcmEncrypt`, `sha256Hex`)
- **Base64:** Reversible 6-bit-to-ASCII mapping requiring **zero secret key**. Never encryption.
- **AES-GCM:** Authenticated encryption requiring a 256-bit secret key and fresh 96-bit IV per encryption. Modifying even 1 bit of ciphertext causes decryption to fail GMAC tag verification.
- **SHA-256:** One-way digest with no decryption key.

### D. Dictionary & Pattern Attacks (`runDictionaryAttack`, `runPatternAttack`)
- **Purpose:** Demonstrate how attackers prioritize known passwords and rule mutations.
- **Implementation:** Builds candidates from the bundled 1,000-entry common password dataset plus capitalization, leetspeak (`@`, `0`, `1`, `3`, `$`), suffix variants (`1`, `1!`, `123`, `!`, `2024`, `2025`), keyboard walks, years, and famous phrases, capped at 5,000 attempts inside a Web Worker.
- **Complexity:** $O(1)$ per Set/equality check; $O(|D|)$ bounded linear scan.

### E. Brute-Force Search & Time Estimation (`runBruteForceAttack`, `computeSearchSpace`, `estimateCrackingTime`)
- **Formula:** $\text{Search Space} = N^L$, where $N$ is the character-set size and $L$ is length.
- **Implementation:** Odometer-style lexicographical generator over restricted alphabets (`0-9` $N=10$, `a-z` $N=26$, `a-z0-9` $N=36$) capped at 150,000 attempts inside a Web Worker.
- **Overflow-Safe Estimation:** `estimateCrackingTime(N, L, rate)` computes $\log_{10}(\text{seconds}) = L \log_{10}(N) + \log_{10}(0.5) - \log_{10}(\text{rate})$ to estimate average exhaustive time for offline GPUs ($10^{10}$/s) and online rate-limited endpoints ($10$/s) without IEEE-754 overflow.
- **Complexity:** $O(N^L)$ worst-case exhaustive time; `computeSearchSpace` uses exact `BigInt` arithmetic up to $L \le 40$.

### F. Theoretical Entropy ($H = L \times \log_2 N$)
- **Formula:** $H = L \times \log_2(N)$.
- **Critical Distinction:** $H$ measures *theoretical* uniform random search space, **not** human password unpredictability. `Password1!` yields $10 \times \log_2(95) \approx 65.7$ theoretical bits yet scores **5/100** because rule-based detection catches the common root and suffix. Likewise, `correcthorsebatterystaple` yields >100 character bits yet is flagged as a famous phrase.

### G. Rule-Based Pattern Detection (`packages/core/src/rules/analyzer.ts`)
- **Detectors:**
  1. Exact & variant common-password matching (`Set` lookup + leading/trailing non-letter stripping + leetspeak normalization).
  2. Keyboard walks across horizontal QWERTY rows (`qwerty`, `asdfgh`, `zxcvbn`, `1234567890`) and diagonal columns (`1qaz`, `2wsx`, `3edc`, `4rfv`, `qazwsx`), forward & reverse.
  3. Sequential runs (`abc`, `1234`, `9876`, forward & reverse).
  4. Repeated characters (`(.)\1{2,}`) and repeated blocks (`(.{2,4})\1+`), plus exact offset tracking for duplicated passphrase words.
  5. Calendar / birth years (`1900`–`2099`).
  6. Dictionary word segmentation (dynamic programming over the 7,776-word EFF wordlist + common roots) to catch concatenated words while fairly evaluating CSPRNG separator-joined EFF passphrases.
- **Practical Bit Cap:** Pattern credit is capped by `Math.ceil(covered.size / 3)` so overlapping findings on the same characters never inflate `practicalBits`.
- **Complexity:** $O(L)$ for regex/walk/sequence scans; $O(L^2)$ DP for word segmentation.

### H. Risk Assessment (`assessRisk`, `compareRiskReduction`)
- **Formula:** $\text{Risk} = \text{Likelihood} \times \text{Impact}$ ($1..5 \times 1..5 = 1..25$).
- **Mapping:** Likelihood derives from analyzer score and critical findings; Impact derives from account category (`General` 2, `Social` 3, `Email` 4, `Banking` 5).
- **Control Prioritization:** `assessRisk` dynamically orders `controls` so remediations matching the password's active weaknesses (`length < 14` or detected `patterns`) appear first.
