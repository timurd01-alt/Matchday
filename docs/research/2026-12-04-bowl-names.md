# Bowl names on the CFP tab's Bowl season cards (Build 1204O)

NCAA.com's free relay lists every bowl matchup but no bowl name or venue
(checked `/game/<id>` too, 2026-12-03). CFBD has names in `notes`, but every
CFBD call spends the shared monthly pool, and the engine does not store notes.

Wikipedia's "<season>-<yy> NCAA football bowl games" page carries a
"Non-College Football Playoff games" table: date, EST kickoff, bowl, stadium
and city, and the teams once paired, with each team linked as
"<year> <Team> football team". `bowl_slate.py` reads it at deploy (stdlib
HTML parser, row/col spans expanded, footnotes dropped) only while the relay
lists bowls.

Matching: both teams on the same EST date, else one team, else a unique
kickoff time that day.

Check on the 2025 season: 35 of 35 non-playoff bowls from the real relay
board matched their Wikipedia row. The 2026-27 page already lists 36 bowls
with dates, kickoffs and sites; teams arrive with Sunday's pairings.
