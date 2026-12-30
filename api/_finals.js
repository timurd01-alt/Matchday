// This season's finals for the Pick 'Em server, unpacked from the script the
// site's own pages load (pipeline/build_team_form.py). There is no JSON copy:
// a public file of every game is the dataset CFBD's and CBBD's terms forbid.
export function readFinals(script) {
  const line = /^window\.MATCHDAY_FINALS=(\{.*\});$/m.exec(String(script || ""));
  if (!line) {
    // The layout before Build 1227G, until the first deploy replaces it.
    const old = /^window\.MATCHDAY_TEAM_FORM = (\{.*\});$/m.exec(String(script || ""));
    return old ? JSON.parse(old[1]) : null;
  }
  const finals = {};
  for (const [comp, { t: teams, g: games }] of Object.entries(JSON.parse(line[1]))) {
    finals[comp] = games.map(([id, , home, away, hs, as]) => ({
      id: typeof id === "number" ? `${comp}-${id}` : id, status: "FINISHED",
      home: { name: teams[home] }, away: { name: teams[away] }, score: { home: hs, away: as },
    }));
  }
  return finals;
}

export async function loadFinals(origin) {
  const response = await fetch(`${origin}/team-form-history.js`, { redirect: "error" });
  return response.ok ? readFinals(await response.text()) : null;
}
