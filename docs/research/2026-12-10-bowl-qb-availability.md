# Bowl QB availability backtest, 2022-25

2026-12-10. The owner asked to run the backtest proposed in `2026-12-09-injury-data-sources.md`: can CFBD transfer-portal entries (data Matchday already licenses) flag a bowl starter who won't play?

## Summary

- **Knowing who plays is worth a lot in bowls.** A regular starter who misses the bowl costs his team about **8.4 points** against the model. That held when each season was left out in turn (6.5 to 9.2). If the model had known who would play, its Brier on the 6+ point disagreements would improve by **−0.047 (−0.073 to −0.023)**. Over all bowls the gain is −0.013 (−0.026 to +0.001).
- **The portal can't supply it anymore.** Since the 2025-26 cycle the FBS portal window is January 2-16, after most bowls. A player now announces his plans in December and formally enters in January, so CFBD's entry dates land after the game. Fetching them would only measure the 2021-24 December-window era, so no CFBD calls were spent.
- **The model's own data can't supply it either.**
  - When the starter was already out in the last game, the model is already right: ratings and the QB term have absorbed it.
  - The whole loss is in the starters who played the last game and then missed the bowl (opt-outs, portal plans, late injuries). The model overrates those teams by 8.7 points.
  - Two pre-game terms built from owned data were tested out of sample, and both made the forecast slightly worse: a bowl weight for the QB-change flag, and a logistic P(starter misses).
- **Nothing applied, nothing sealed.** No candidate passes the rule (out-of-sample CI excluding 0). The signal lives only in December news, which is the owner's sourcing decision (`2026-12-09-injury-data-sources.md`): written permission from the conferences, or entering the facts by hand.

## Method

- **Rows:** the read-only weekly replay of today's football model (`2026-12-09-cfb-weakness-followup/replay.py`), bowls and CFP games of 2022-25. That gives 174 games; 167 have both quarterbacks identified, and all 167 have a closing line. 2021 can't be replayed because there's no 2020 season for its preseason prior.
- **Regular starter and bowl passer:** same definitions as the production QB term (`matchday_engine/qb_adjust.py`). The regular starter is the season's most frequent main passer (most attempts, at least 10) before the bowl. The bowl passer is the main passer in the bowl's box score. This uses no provider calls. Script: `bowl_qb.py`.
- **Scoring:** model-only probability Phi(margin/17) against the closing line (sigma 13.75, as fitted in the 12-09 follow-up). Brier differences carry 95% CIs from a season+date block bootstrap (4,000 draws). Each term is fitted on three seasons and applied to the fourth.
- **Scripts:** `ceiling.py` (stage 1) and `pregame.py` (stage 2). Their per-game outputs carry closing lines, so they stay in `C:\MatchdayEngineData\research\2026-12-08-cfb-season-review\` (`bowl_qb.json`, `bowl_ceiling_out.md`, `bowl_pregame_out.md`).

## How often the starter misses a bowl

97 of 334 bowl team-games: 2022 21/80, 2023 31/80, 2024 25/88, 2025 20/86. The 2023 bowls are typical of the list: Caleb Williams, Drake Maye and Jayden Daniels sat out for the draft; Kyle McCord, Dillon Gabriel and Will Howard had entered the portal; Jordan Travis was injured.

Missing-starter rate by pre-game fact (team-games):

| Fact | Yes | No |
|---|---|---|
| QB-change flag already on (last game's passer was not the regular starter) | 0.87 (n=45) | 0.20 |
| Starter QBR under 50 | 0.44 (48) | 0.26 |
| Starter with 10+ starts | 0.21 (170) | 0.37 |
| Game on Dec 31 or later | 0.20 (85) | 0.32 |
| Campus site (CFP first round) | 0.14 (22) | 0.30 |

## Stage 1: the ceiling (who actually played)

Term: margin + beta × (away starter missing − home starter missing), with beta fitted on the other three seasons.

| Brier difference (negative = better) | Value (95% CI) |
|---|---|
| Known QB vs current model, all bowls | −0.0132 (−0.0262 to +0.0006) |
| Known QB vs current model, 6+ pt disagreements (n=60) | **−0.0469 (−0.0731 to −0.0226)** |
| Current model vs market, all bowls | +0.0156 (−0.0136 to +0.0440) |
| Known QB vs market, all bowls | +0.0025 (−0.0218 to +0.0271) |
| Current model vs market, 6+ pt disagreements | +0.0471 (−0.0275 to +0.1148) |

- **Bowls are where the model and market split most:** 60 of 167 bowls (36%) are 6+ point disagreements.
- **Knowing who plays nearly closes the gap:** it brings the model level with the market over all bowls.
- **It's a ceiling, not a forecast:** it uses who actually played, which isn't known in advance.

## Stage 2: what the engine could have known

| Bowl team-games | n | Actual − model | Actual − market | Model − market |
|---|---|---|---|---|
| Flag on, starter missing | 39 | −1.9 | −1.8 | +0.1 |
| Flag on, starter played | 6 | +1.1 | −3.8 | −4.9 |
| **Flag off, starter missing** | **58** | **−8.7** | −3.6 | +5.1 |
| Flag off, starter played | 231 | +2.5 | +1.3 | −1.2 |

- **Flag on:** the starter missed the last game too, so the ratings and QB term have already absorbed the backup, and the model matches the market. There is nothing to gain here.
- **Flag off, starter missing:** this is where the error sits, about 15 team-games per bowl season. The market moves about 5 points toward it and still lags by 3.6.
- **Nothing owned flags these teams.** No stored fact distinguishes them before kickoff; only the December announcement does.

Pre-game terms, fitted leave-one-season-out (Brier vs current model, negative = better):

| Term | All bowls | 6+ pt disagreements | Margin MAE (pts) |
|---|---|---|---|
| Bowl weight for the change flag (LOSO weights +6.1, −2.6, +5.3, +2.8) | +0.0034 (−0.0019 to +0.0088) | +0.0088 (−0.0003 to +0.0174) | +0.38 (+0.13 to +0.62) |
| P(starter misses) from flag, starts, QBR, date, site | +0.0049 (−0.0002 to +0.0099) | +0.0102 (+0.0003 to +0.0196) | +0.44 (+0.20 to +0.67) |

Both make the forecast worse. They are dropped, not sealed.

## Side lead, untested: the QB-change term in the regular season

The same replay, fitted in-sample on 2022-25 regular-season games where one side carries the change flag (559 games), puts the flag's weight at −0.89 home points per away flag. Production uses +1.2, the opposite sign. Its original fit (`matchday_engine/qb_adjust.py` docstring) was leave-one-season-out on 512 change games and showed a small gain.

This is an in-sample number on today's replayed model, not a result. It needs its own out-of-sample test before anyone reads anything into it.

## What would capture it

Only a December announcement (opt-out, portal plans, injury) flags the 58 surprises, and those come from news.

- **The term itself is known:** about 8.4 points per missing starter, fitted here.
- **What it needs is a source** the owner can use: written permission from the conferences, or a person entering a handful of starter-out facts from coaches' and players' own announcements. Both are in `2026-12-09-injury-data-sources.md`.
- **A shadow would wait for the source:** "bowl starter-out term from entered facts" can be pre-registered once one exists, not before. It would have nothing to read.
