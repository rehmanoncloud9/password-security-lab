import { describe, expect, it } from "vitest";
import { aesGcmDecrypt, aesGcmEncrypt, base64Decode, base64Encode, bitDifference, generateSalt, pbkdf2Hex, sha256Hex, sha256Salted } from "../src/crypto/index.js";

describe("SHA-256", () => {
  it("abc (FIPS 180-4)", async () => expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
  it("empty string", async () => expect(await sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"));
  it("fixed 64 hex length", async () => expect((await sha256Hex("x".repeat(1000))).length).toBe(64));
  it("avalanche: one char change flips roughly half of 256 bits", async () => {
    const d = bitDifference(await sha256Hex("password1"), await sha256Hex("password2"));
    expect(d).toBeGreaterThan(90); expect(d).toBeLessThan(166);
  });
});
describe("salting", () => {
  it("same password, different salts, different hashes", async () => {
    const a = generateSalt(), b = generateSalt();
    expect(a).not.toBe(b);
    expect(await sha256Salted("hunter2", a)).not.toBe(await sha256Salted("hunter2", b));
  });
  it("unsalted hashes of equal passwords are equal", async () => expect(await sha256Hex("hunter2")).toBe(await sha256Hex("hunter2")));
});
describe("PBKDF2-HMAC-SHA256 published vectors", () => {
  const salt = Buffer.from("salt").toString("hex");
  it("c=1", async () => expect(await pbkdf2Hex("password", salt, 1)).toBe("120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b"));
  it("c=2", async () => expect(await pbkdf2Hex("password", salt, 2)).toBe("ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43"));
  it("c=4096", async () => expect(await pbkdf2Hex("password", salt, 4096)).toBe("c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a"));
  it("rejects bad iteration counts", async () => { await expect(pbkdf2Hex("p", salt, 0)).rejects.toThrow(); });
});
describe("Base64 is encoding, reversible by anyone", () => {
  it("round trip incl. unicode", () => { expect(base64Encode("abc")).toBe("YWJj"); expect(base64Decode(base64Encode("پاس ورڈ"))).toBe("پاس ورڈ"); });
});
describe("AES-GCM", () => {
  it("round trip", async () => { const b = await aesGcmEncrypt("secret"); expect(await aesGcmDecrypt(b)).toBe("secret"); });
  it("fresh IV each time", async () => { const a = await aesGcmEncrypt("x"); const b = await aesGcmEncrypt("x", a.keyHex); expect(a.ivHex).not.toBe(b.ivHex); });
  it("tampered ciphertext fails authentication", async () => {
    const b = await aesGcmEncrypt("secret");
    const flipped = (parseInt(b.ciphertextHex.slice(0, 2), 16) ^ 1).toString(16).padStart(2, "0") + b.ciphertextHex.slice(2);
    await expect(aesGcmDecrypt({ ...b, ciphertextHex: flipped })).rejects.toThrow();
  });
  it("wrong key fails", async () => {
    const b = await aesGcmEncrypt("secret"); const o = await aesGcmEncrypt("other");
    await expect(aesGcmDecrypt({ ...b, keyHex: o.keyHex })).rejects.toThrow();
  });
});
