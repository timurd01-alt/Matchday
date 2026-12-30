// What the API needs from Node, for the local demo only: hashing, random bytes
// and a Postgres client that asks demo.py's in-memory database.
const K = [], H0 = [];
for (let n = 2, found = 0; found < 64; n++) {
  let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
  if (!prime) continue;
  if (found < 8) H0.push(Math.sqrt(n) % 1 * 4294967296 >>> 0);
  K.push(Math.cbrt(n) % 1 * 4294967296 >>> 0); found++;
}
const bytesOf = v => typeof v === "string" ? new TextEncoder().encode(v) : new Uint8Array(v);
function sha256(data) {
  const n = data.length, all = new Uint8Array((n + 72 >> 6) << 6); all.set(data); all[n] = 128;
  const view = new DataView(all.buffer); view.setUint32(all.length - 4, n * 8);
  const h = [...H0], w = new Uint32Array(64), r = (x, k) => x >>> k | x << 32 - k;
  for (let at = 0; at < all.length; at += 64) {
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? view.getUint32(at + i * 4) : w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ w[i - 15] >>> 3) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ w[i - 2] >>> 10);
    let [a, b, c, d, e, f, g, z] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = z + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
      z = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
    }
    [a, b, c, d, e, f, g, z].forEach((v, i) => { h[i] = h[i] + v | 0; });
  }
  const out = new Bytes(32); h.forEach((v, i) => new DataView(out.buffer).setInt32(i * 4, v)); return out;
}
class Bytes extends Uint8Array {
  toString(how) {
    if (how === "hex") return [...this].map(b => b.toString(16).padStart(2, "0")).join("");
    if (how === "base64url") return btoa(String.fromCharCode(...this)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return new TextDecoder().decode(this);
  }
  readUInt16BE(at) { return this[at] << 8 | this[at + 1]; }
}
const hasher = finish => { let all = new Uint8Array(0); const it = { update(v) { const b = bytesOf(v), n = new Uint8Array(all.length + b.length); n.set(all); n.set(b, all.length); all = n; return it; }, digest(how) { const d = finish(all); return how ? d.toString(how) : d; } }; return it; };
export default {
  createHash: () => hasher(sha256),
  createHmac: (_, secret) => {
    let key = bytesOf(secret); if (key.length > 64) key = sha256(key);
    const pad = x => { const p = new Uint8Array(64).fill(x); key.forEach((b, i) => { p[i] ^= b; }); return p; }, join = (a, b) => { const n = new Uint8Array(a.length + b.length); n.set(a); n.set(b, a.length); return n; };
    return hasher(data => sha256(join(pad(0x5c), sha256(join(pad(0x36), data)))));
  },
  randomBytes: n => globalThis.crypto.getRandomValues(new Bytes(n)),
  randomInt: n => Math.floor(Math.random() * n),
};
export class Client {
  async connect() {} async end() {}
  async query(sql, params = []) {
    const d = await (await window.realFetch("/sql", { method: "POST", body: JSON.stringify({ sql, params }) })).json();
    if (d.error) throw Object.assign(new Error(d.error), { code: d.code });
    return { rows: d.rows, rowCount: d.rows.length };
  }
}
