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
- **Purpose:** Demonstrate how attackers prioritize known passwords and rule mutations before ever trying brute force.
- **Ranked candidate pipeline (`runDictionaryAttack`):**
  1. **Tier 1 — exact blocklist:** all 1,000 bundled entries in their original priority order.
  2. **Tier 2 — core transformations:** the top ~300 roots receive capitalize, UPPERCASE, reverse, vowel leet, basic leet, aggressive leet, capitalized vowel leet, uppercase vowel leet, and reverse/de-leet substitutions.
  3. **Tier 3 — prefix/suffix families:** the top ~100 roots receive numeric suffixes (`1`, `12`, `123`, `1234`), common affixes (`1!`, `!`, `!!`, `@`, `#`, `$`), numeric patterns (`99`, `007`), years (`2019`–`2026`), and matching prefixes.
  4. **Tier 4 — combined rules:** case and leet bases for the top ~50 roots combined with common numeric, symbol, and year suffixes.
- **Leet rules:** vowel (`a→@`, `e→3`, `i→1`, `o→0`), basic (`a→@`, `e→3`, `i→1`, `o→0`, `s→$`), aggressive (`a→4`, `b→8`, `e→3`, `g→9`, `i→!`, `o→0`, `s→5`, `t→7`), plus separate reverse substitutions (`4→a`, `7→t`, `5→s`, `!→i`).
- **Deduplication & ordering:** a `Set<string>` yields each candidate once while preserving first-seen priority; candidate ordering is fully deterministic.
- **Attempt semantics:** the lazy generator is consumed only up to the 5,000-attempt ceiling. `capped` is `true` only when at least one additional unique candidate exists beyond the budget. An exactly exhausted pipeline reports `capped: false`, and a successful match is never capped.
- **Pattern attack:** keyboard walks, repeated characters, years, and root+suffix templates, bounded to its generated template list.
- **Complexity:** $O(1)$ average per `Set`/equality check; at most 5,000 candidate tests per run. Real-world wordlists and rule engines are orders of magnitude larger, so an unsuccessful simulation is not proof of safety.

### E. Brute-Force Search & Time Estimation (`runBruteForceAttack`, `computeSearchSpace`, `estimateCrackingTime`)
- **Formula:** $\text{Search Space} = N^L$, where $N$ is the character-set size and $L$ is the target length in Unicode code points (`Array.from(target).length`).
- **Out-of-charset precheck:** every target code point must exist in the selected charset. If any character is outside the charset, the run returns immediately with zero attempts, `capped: false`, and the `Out of Bounds` label; no candidates are generated or counted.
- **Fixed-length enumeration:** every candidate has exactly the target's length. The generator does not sweep lengths $1..L$, so the implemented candidate space matches the UI's $N^L$ model.
- **Tiered ordering:** digits-only candidates run first when the charset contains digits, lowercase-only candidates run second when it contains lowercase, and the remaining full-charset candidates run last. The full phase skips candidates composed entirely of digits or entirely of lowercase letters, eliminating cross-phase duplicates without storing a large `Set`.
- **Odometer:** a reusable `Int32Array` index buffer advances lexicographically; comparison is index-based and stops at the first mismatching character. Strings are constructed only when a candidate is sampled, reported, matched, or needed for the final progress state.
- **Attempt budget:** at most `min(requested, 150,000)` actual tests. `capped` is `!matched && budgetExhausted`, where budget exhaustion requires both reaching the limit and $N^L$ exceeding it. Reaching exactly the final candidate is exhaustion rather than truncation, and a successful match is never capped.
- **Progress:** reported approximately every 10,000 actual attempts plus a final state; skipped duplicate candidates are never counted as attempts.
- **Overflow-Safe Estimation:** `estimateCrackingTime(N, L, rate)` computes $\log_{10}(\text{seconds}) = L \log_{10}(N) + \log_{10}(0.5) - \log_{10}(\text{rate})$ to estimate average exhaustive time for offline GPUs ($10^{10}$/s) and online rate-limited endpoints ($10$/s) without IEEE-754 overflow.
- **Complexity:** $O(N^L)$ worst-case exhaustive time, bounded to 150,000 tests in the browser demo; `computeSearchSpace` uses exact `BigInt` arithmetic up to $L \le 40$. Bounded simulation results are not a definitive measurement of real-world password strength.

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
