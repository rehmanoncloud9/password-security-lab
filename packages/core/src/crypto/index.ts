/**
 * Course crypto demos built on the Web Crypto API (no custom primitives).
 * SHA-256: hash. PBKDF2-HMAC-SHA256: password based key derivation (beyond course).
 * AES-GCM: authenticated encryption. Base64: ENCODING only, not security.
 */
const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = (): SubtleCrypto => {
  if (!globalThis.crypto?.subtle) throw new Error("Web Crypto is unavailable");
  return globalThis.crypto.subtle;
};

export const toHex = (b: ArrayBuffer | Uint8Array): string =>
  [...new Uint8Array(b instanceof Uint8Array ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b)]
    .map((x) => x.toString(16).padStart(2, "0")).join("");
export const fromHex = (h: string): Uint8Array => {
  if (!/^([0-9a-f]{2})*$/i.test(h)) throw new Error("Invalid hex");
  return Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16));
};

/** Cryptographically secure random bytes (never Math.random). */
export function randomBytes(n: number): Uint8Array {
  if (!Number.isInteger(n) || n < 0 || n > 65536) throw new RangeError("Bad length");
  if (!globalThis.crypto?.getRandomValues) throw new Error("Web Crypto is unavailable");
  return globalThis.crypto.getRandomValues(new Uint8Array(n));
}
export const generateSalt = (bytes = 16): string => toHex(randomBytes(bytes));

export async function sha256Hex(text: string): Promise<string> {
  return toHex(await subtle().digest("SHA-256", enc.encode(text)));
}
/** Salted SHA-256 demo: H(salt || password). Still NOT suitable for password storage (too fast). */
export const sha256Salted = (password: string, saltHex: string): Promise<string> => sha256Hex(saltHex + password);

/** Number of differing bits between two equal length hex digests (avalanche demo). */
export function bitDifference(aHex: string, bHex: string): number {
  const a = fromHex(aHex), b = fromHex(bHex);
  if (a.length !== b.length) throw new Error("Length mismatch");
  let d = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i]! ^ b[i]!; while (x) { d += x & 1; x >>= 1; } }
  return d;
}

export async function pbkdf2Hex(password: string, saltHex: string, iterations: number, bytes = 32): Promise<string> {
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 2_000_000) throw new RangeError("Bad iteration count");
  if (!Number.isInteger(bytes) || bytes < 1 || bytes > 1024) throw new RangeError("Bad output length");
  const key = await subtle().importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await subtle().deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex) as BufferSource, iterations }, key, bytes * 8);
  return toHex(bits);
}

export const base64Encode = (text: string): string => {
  let s = ""; for (const b of enc.encode(text)) s += String.fromCharCode(b);
  return btoa(s);
};
export const base64Decode = (b64: string): string => {
  let bin: string;
  try { bin = atob(b64); } catch { throw new Error("Invalid Base64"); }
  return dec.decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export interface AesBox { readonly keyHex: string; readonly ivHex: string; readonly ciphertextHex: string }
export async function aesGcmEncrypt(plaintext: string, keyHex?: string): Promise<AesBox> {
  const raw = keyHex !== undefined ? fromHex(keyHex) : randomBytes(32);
  if (raw.length !== 32 && raw.length !== 16 && raw.length !== 24) throw new RangeError("AES key must be 128, 192 or 256 bits");
  const iv = randomBytes(12); // fresh 96 bit nonce per message
  const key = await subtle().importKey("raw", raw as BufferSource, "AES-GCM", false, ["encrypt"]);
  const ct = await subtle().encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, enc.encode(plaintext));
  return { keyHex: toHex(raw), ivHex: toHex(iv), ciphertextHex: toHex(ct) };
}
/** Throws if the key is wrong or the ciphertext was modified (authentication tag fails). */
export async function aesGcmDecrypt(box: AesBox): Promise<string> {
  const key = await subtle().importKey("raw", fromHex(box.keyHex) as BufferSource, "AES-GCM", false, ["decrypt"]);
  const pt = await subtle().decrypt({ name: "AES-GCM", iv: fromHex(box.ivHex) as BufferSource }, key, fromHex(box.ciphertextHex) as BufferSource);
  return dec.decode(pt);
}
