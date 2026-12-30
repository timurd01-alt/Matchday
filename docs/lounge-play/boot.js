// The local demo only: the site's calls to its API run the API's own code here
// in the page, against demo.py's database. See demo.py.
(() => {
  const env = { PUBLIC_DATA_ORIGIN: location.origin, RATE_LIMIT_SECRET: "local demo" };
  window.process = { env }; window.realFetch = window.fetch.bind(window); window.API_CALLS = [];
  const api = import("/api/leaderboard.js").then(m => m.default);
  async function run(url, init = {}) {
    const query = Object.fromEntries(new URL(url).searchParams), method = init.method || "GET", out = { status: 200, headers: {} };
    window.API_CALLS.push({ at: Date.now(), method, action: query.action, bytes: String(init.body || "").length });
    const res = { setHeader: (k, v) => { out.headers[k] = v; }, status: c => { out.status = c; return res; }, json: v => { out.body = JSON.stringify(v); return res; }, send: v => { out.body = v; return res; }, end: () => res };
    await (await api)({ method, query, body: init.body, headers: { origin: location.origin, "content-type": "application/json", "content-length": String(init.body || "").length, "x-forwarded-for": location.hostname }, socket: {} }, res);
    return new Response(out.body, { status: out.status === 204 ? 200 : out.status });
  }
  window.apiCall = async (action, body, query = "") => (await run(`https://demo.test/api/leaderboard?action=${action}${query}`, body ? { method: "POST", body: JSON.stringify(body) } : {})).json();
  window.fetch = (url, init) => {
    const at = String(url?.url || url);
    if (at.includes("vercel.app/api/leaderboard")) return run(at, init);
    if (at.includes("vercel.app")) return Promise.reject(new TypeError("The demo has no live service."));
    return window.realFetch(url, init);
  };
  navigator.sendBeacon = (url, blob) => { blob.text().then(body => run(String(url), { method: "POST", body })); return true; };
})();
