// Privacy canary: runs the real analyzer, crypto and generator while watching network and storage.
import assert from "node:assert/strict";
import { analyze, generatePassword, sha256Hex, pbkdf2Hex, aesGcmEncrypt, generateSalt } from "../packages/core/dist/index.js";

const CANARY = "CANARY-SECRET-UNIQUE-TOKEN-9876543210";
let calls = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (...a) => { calls++; return realFetch(...a); };
const writes = [];
globalThis.localStorage = { setItem: (k, v) => writes.push(k + v), getItem: () => null };
globalThis.sessionStorage = globalThis.localStorage;
const logs = [];
const origLog = console.log; console.log = (...a) => logs.push(a.join(" "));

analyze(CANARY);
await sha256Hex(CANARY);
await pbkdf2Hex(CANARY, generateSalt(), 1000);
await aesGcmEncrypt(CANARY);
generatePassword({ mode: "random", length: 20, lowercase: true, uppercase: true, numbers: true, symbols: true });
generatePassword({ mode: "passphrase", wordCount: 6 });

console.log = origLog;
assert.equal(calls, 0, "network was used");
assert.equal(writes.length, 0, "storage was written");
assert.ok(!logs.join("\n").includes(CANARY), "password was logged");
console.log("Privacy canary passed: 0 network calls, 0 storage writes, 0 log leaks.");
