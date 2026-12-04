import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(async (e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? files(p) : /\.(?:ts|tsx|css)$/.test(e.name) ? [p] : [];
  }))).flat();
}
const failures = [];
const skipWordlist = (p) => p.replaceAll("\\", "/").endsWith("/wordlist.ts"); // "fetch" is an EFF word
for (const p of await files("packages/core/src")) {
  const c = await readFile(p, "utf8");
  if (/\b(?:XMLHttpRequest|localStorage|sessionStorage|indexedDB|sendBeacon|WebSocket)\b/.test(c)) failures.push(`${p}: persistence or network API in core`);
  if (!skipWordlist(p) && /\bfetch\s*\(/.test(c)) failures.push(`${p}: network call in core`);
  if (/Math\.random\s*\(/.test(c)) failures.push(`${p}: Math.random is forbidden for security code`);
  if (/from\s+["'](?:react|@psa\/web)/.test(c)) failures.push(`${p}: core must not import UI`);
}
for (const p of await files("apps/web/src")) {
  const c = await readFile(p, "utf8");
  if (/\b(?:localStorage|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|WebSocket|document\.cookie)\b/.test(c)) failures.push(`${p}: storage, cookie or network API in app`);
  if (/\bfetch\s*\(/.test(c)) failures.push(`${p}: network call in app`);
  if (/console\.(?:log|info|debug|warn|error)/.test(c)) failures.push(`${p}: console logging can leak passwords`);
  if (/Math\.random\s*\(/.test(c)) failures.push(`${p}: Math.random is forbidden`);
  if (/https?:\/\/(?!www\.w3\.org)/.test(c) && !p.endsWith(".css")) failures.push(`${p}: external URL in app source`);
}
if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log("Boundary lint passed: no storage, network, logging or Math.random in password code.");
