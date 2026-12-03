/* node:crypto minimal, synchrone, en JavaScript pur (@noble/hashes) : sha256, HMAC, scrypt, aléa, comparaison à temps constant. */
const { sha256 } = require("@noble/hashes/sha2.js"), { hmac } = require("@noble/hashes/hmac.js"), { scrypt } = require("@noble/hashes/scrypt.js");
const u8 = (v) => (typeof v === "string" ? Buffer.from(v, "utf8") : v);
const wrap = (kind, key) => { const parts = []; const o = { update(d) { parts.push(Buffer.from(u8(d))); return o; }, digest(enc) { const all = Buffer.concat(parts), out = Buffer.from(kind === "hmac" ? hmac(sha256, u8(key), all) : sha256(all)); return enc ? out.toString(enc) : out; } }; return o; };
const randomBytes = (n) => { const b = new Uint8Array(n); for (let i = 0; i < n; i += 65536) crypto.getRandomValues(b.subarray(i, Math.min(n, i + 65536))); return Buffer.from(b); };
module.exports = {
  createHash: (a) => { if (a !== "sha256") throw new Error("hash non géré : " + a); return wrap("hash"); },
  createHmac: (a, k) => { if (a !== "sha256") throw new Error("hmac non géré : " + a); return wrap("hmac", k); },
  randomBytes,
  scryptSync: (pw, salt, len) => Buffer.from(scrypt(u8(pw), u8(salt), { N: 16384, r: 8, p: 1, dkLen: len })),
  timingSafeEqual: (a, b) => { if (a.length !== b.length) throw new RangeError("longueurs différentes"); let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; },
  randomUUID: () => crypto.randomUUID()
};
