/**
 * Browser-native Web Crypto hashing & warmed measurement module.
 * Executes 100% locally in the browser using crypto.subtle and crypto.getRandomValues.
 * Never transmits inputs or derived digests.
 */

export type WebCryptoAlgorithm = "sha256" | "pbkdf2_sha256";

export interface WebCryptoHashRecord {
  readonly id: string;
  readonly algorithm: WebCryptoAlgorithm;
  readonly encoded: string;
  readonly saltHex: string | null;
  readonly iterations: number | null;
  readonly medianMs: number;
  readonly minMs: number;
  readonly maxMs: number;
  readonly iqrMs: number;
  readonly repetitions: number;
  readonly environment: string;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

function computeStats(samples: number[]): { median: number; min: number; max: number; iqr: number } {
  const sorted = [...samples].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
  const q1 = sorted[Math.floor(sorted.length * 0.25)] ?? sorted[0]!;
  const q3 = sorted[Math.floor(sorted.length * 0.75)] ?? sorted[sorted.length - 1]!;
  return {
    median: Number(median.toFixed(3)),
    min: Number((sorted[0] ?? 0).toFixed(3)),
    max: Number((sorted[sorted.length - 1] ?? 0).toFixed(3)),
    iqr: Number((q3 - q1).toFixed(3)),
  };
}

function getSubtle(): SubtleCrypto {
  if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.subtle) {
    throw new Error("Web Crypto SubtleCrypto is unavailable in this runtime.");
  }
  return globalThis.crypto.subtle;
}

async function deriveOnce(
  input: string,
  algorithm: WebCryptoAlgorithm,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const subtle = getSubtle();
  const encodedInput = new TextEncoder().encode(input);
  if (algorithm === "sha256") {
    const digest = await subtle.digest("SHA-256", encodedInput);
    return new Uint8Array(digest);
  }
  const keyMaterial = await subtle.importKey("raw", encodedInput, "PBKDF2", false, ["deriveBits"]);
  const saltCopy = new Uint8Array(salt.byteLength);
  saltCopy.set(salt);
  const bits = await subtle.deriveBits(
    { name: "PBKDF2", salt: saltCopy, iterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashAndMeasureWebCrypto(options: {
  readonly input: string;
  readonly algorithm: WebCryptoAlgorithm;
  readonly iterations?: number;
  readonly repetitions?: number;
}): Promise<WebCryptoHashRecord> {
  if (!options.input) {
    throw new Error("Enter a sample value to hash.");
  }
  const iterations = options.algorithm === "pbkdf2_sha256" ? (options.iterations ?? 600_000) : 1;
  if (options.algorithm === "pbkdf2_sha256" && (iterations < 10_000 || iterations > 2_000_000)) {
    throw new Error("PBKDF2 iterations must be between 10,000 and 2,000,000.");
  }
  const repetitions = Math.min(Math.max(options.repetitions ?? 5, 3), 10);

  const salt = new Uint8Array(16);
  if (options.algorithm === "pbkdf2_sha256") {
    globalThis.crypto.getRandomValues(salt);
  }

  // Warm-up run (unreported)
  await deriveOnce(options.input, options.algorithm, salt, iterations);

  const samples: number[] = [];
  let lastDigest: Uint8Array = new Uint8Array(0);
  for (let i = 0; i < repetitions; i += 1) {
    const start = performance.now();
    lastDigest = await deriveOnce(options.input, options.algorithm, salt, iterations);
    samples.push(performance.now() - start);
  }

  const stats = computeStats(samples);
  const digestHex = toHex(lastDigest);
  const saltHex = options.algorithm === "pbkdf2_sha256" ? toHex(salt) : null;
  const encoded =
    options.algorithm === "sha256"
      ? `$sha256$${digestHex}`
      : `$pbkdf2-sha256$i=${iterations}$${saltHex}$${digestHex}`;

  const cores = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical cores` : "browser runtime";

  return {
    id: `wc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    algorithm: options.algorithm,
    encoded,
    saltHex,
    iterations: options.algorithm === "pbkdf2_sha256" ? iterations : null,
    medianMs: stats.median,
    minMs: stats.min,
    maxMs: stats.max,
    iqrMs: stats.iqr,
    repetitions,
    environment: `Browser Web Crypto (${cores})`,
  };
}

export async function verifyWebCryptoHash(
  record: WebCryptoHashRecord,
  candidate: string,
): Promise<{ matched: boolean; verificationMs: number }> {
  const start = performance.now();
  const parts = record.encoded.split("$");
  if (record.algorithm === "sha256") {
    const expectedHex = parts[2] ?? "";
    const derived = await deriveOnce(candidate, "sha256", new Uint8Array(0), 1);
    const matched = constantTimeEqual(derived, fromHex(expectedHex));
    return { matched, verificationMs: Number((performance.now() - start).toFixed(3)) };
  }
  const iterations = record.iterations ?? 600_000;
  const salt = record.saltHex ? fromHex(record.saltHex) : new Uint8Array(16);
  const expectedHex = parts[4] ?? "";
  const derived = await deriveOnce(candidate, "pbkdf2_sha256", salt, iterations);
  const matched = constantTimeEqual(derived, fromHex(expectedHex));
  return { matched, verificationMs: Number((performance.now() - start).toFixed(3)) };
}
