// The automatic look at a fan's photo (Build 1230A; owner, 2026-12-25: "The
// system would flag it if it was not good"). NSFWJS, the same MIT model the
// page runs on the fan's device, run again here because that one can be
// skipped. Everything happens on this server; no photo goes to another company.
//
// It judges sexual content only. Violence, hate and photos of someone who did
// not agree are for reports, which hide an automatically approved photo until
// the founder has looked. Any failure here means "not sure", and it waits.
import fs from "node:fs";
import path from "node:path";

const HOME = path.join(process.cwd(), "assets", "nsfw");
const SIDE = 224; // what the model sees
// Lower than the page's own refusal (.5): a wrong flag only costs a look.
export const EXPLICIT_MAX = 0.12, SUGGESTIVE_MAX = 0.35;

let model = null;
function loadModel() {
  if (!model) model = (async () => {
    // The bundle is a browser build: give it a window of its own and hide Node.
    const w = { document: { createElement: () => ({ getContext: () => null, style: {} }) },
      navigator: { userAgent: "server" }, location: { href: "", search: "" }, addEventListener() {} };
    w.window = w.self = w;
    const quiet = { ...console, log() {}, info() {}, debug() {}, warn() {}, error() {} };
    const hidden = ["process", "module", "exports", "define", "require"];
    new Function("window", "self", "global", "globalThis", "document", "navigator", "location", "console", ...hidden,
      fs.readFileSync(path.join(HOME, "nsfwjs.min.js"), "utf8"))(w, w, w, w, w.document, w.navigator, w.location, quiet);
    const spec = JSON.parse(fs.readFileSync(path.join(HOME, "model", "model.json"), "utf8"));
    const bytes = fs.readFileSync(path.join(HOME, "model", "group1-shard1of1.bin"));
    return w.nsfwjs.load({ load: async () => ({
      modelTopology: spec.modelTopology, weightSpecs: spec.weightsManifest.flatMap(g => g.weights),
      weightData: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    }) }, { size: SIDE });
  })().catch(error => { model = null; throw error; });
  return model;
}

// Averages a rectangle of the photo down to the model's square.
export function shrink({ data, width }, x0, y0, w, h, side = SIDE) {
  const out = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) {
    const ya = y0 + Math.floor(y * h / side), yb = Math.max(ya + 1, y0 + Math.floor((y + 1) * h / side));
    for (let x = 0; x < side; x++) {
      const xa = x0 + Math.floor(x * w / side), xb = Math.max(xa + 1, x0 + Math.floor((x + 1) * w / side));
      let r = 0, g = 0, b = 0;
      for (let j = ya; j < yb; j++) for (let i = xa; i < xb; i++) { const k = (j * width + i) * 4; r += data[k]; g += data[k + 1]; b += data[k + 2]; }
      const n = (yb - ya) * (xb - xa), k = (y * side + x) * 4;
      out[k] = r / n; out[k + 1] = g / n; out[k + 2] = b / n; out[k + 3] = 255;
    }
  }
  return { data: out, width: side, height: side };
}

export const cleanScores = s => (s.Porn || 0) + (s.Hentai || 0) < EXPLICIT_MAX && (s.Sexy || 0) < SUGGESTIVE_MAX;

// True only when the whole photo and each square part of it look clean.
export async function photoLooksClean(jpeg) {
  const from = Date.now();
  try {
    const { decode } = (await import("jpeg-js")).default;
    const photo = decode(jpeg, { useTArray: true, maxResolutionInMP: 1, maxMemoryUsageInMB: 64 });
    const { width: w, height: h } = photo, seer = await loadModel();
    for (const [x, side] of [[0, w], [0, h], [Math.floor((w - h) / 2), h], [w - h, h]]) {
      const scores = {};
      for (const r of await seer.classify(shrink(photo, x, 0, side, h), 5)) scores[r.className] = r.probability;
      if (!(Object.keys(scores).length === 5) || !cleanScores(scores)) return false;
      if (Date.now() - from > 40000) return false; // too slow today: it waits
    }
    return true;
  } catch (error) {
    console.error("photo check failed; it waits for the founder", error?.message);
    return false;
  }
}

// Does the filter work where it is deployed? A drawn field goes through the
// whole check; no fan's photo is involved and nothing is stored.
export async function reviewWorks() {
  const { encode } = (await import("jpeg-js")).default;
  const data = Buffer.alloc(1200 * 516 * 4, 255), from = Date.now();
  for (let y = 0, k = 0; y < 516; y++) for (let x = 0; x < 1200; x++, k += 4) {
    const line = y > 170 && x % 120 < 5, turf = x % 240 < 120 ? 12 : 0;
    [data[k], data[k + 1], data[k + 2]] = line ? [235, 235, 235] : y <= 170 ? [90 + y / 3, 130 + y / 3, 190] : [50 + turf, 120 + turf, 55];
  }
  return { ok: await photoLooksClean(encode({ data, width: 1200, height: 516 }, 60).data), ms: Date.now() - from };
}
