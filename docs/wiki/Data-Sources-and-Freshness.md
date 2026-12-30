# Data Sources and Freshness

Matchday uses only providers whose terms allow public display of their data:

- CollegeFootballData and CollegeBasketballData for schedules, final scores, teams and the polls
- The Odds API for available pregame market information
- Open-Meteo for game-day weather (CC BY 4.0)
- Wikipedia for program history facts (CC BY-SA 4.0)

No scraping, unofficial endpoints, RSS headlines or team logos. See docs/PROVIDER_COMPLIANCE.md.

## Refresh model

Production runs an hourly pregame/postgame fetch. Result-pending and near-kickoff competitions are checked hourly; distant fixtures and dormant seasons may use longer provider caches. This cadence is intended to lock predictions and collect final results, not provide minute-by-minute scores.

The Odds API is queried only for upcoming fixtures close to kickoff—currently within three hours—and its response is cached for three hours. The independent model can still publish and lock when market data is unavailable.

Starting lineups, injuries, and other licensed details may not exist until close to kickoff and may be unavailable on a provider's current tier.

For a completed competition, Matchday may show an organizer's published Team of the Season when it can be linked and attributed directly. That editorial selection is labeled as official-source content, not model output. If neither a complete attributed selection nor enough real lineup data exists, Matchday shows the measured attacking leaders and does not call the partial list an XI.

## Reading timestamps

A displayed update time describes the generated Matchday dataset, not necessarily the publication time of every upstream field. Provider outages, quota limits, postponed events, and correction delays can temporarily affect freshness. Reloading the browser only reads the latest published dataset; it cannot force an upstream provider to update.

## Missing information

An empty lineup, injury list, table, leaderboard, or market does not mean Matchday verified that nothing exists. It can mean the provider or subscription tier does not supply that field. Matchday intentionally avoids inventing missing data.

The canonical provider checklist and attribution notes live in [PROVIDER_COMPLIANCE.md](https://github.com/timurd01-alt/Matchday/blob/main/docs/PROVIDER_COMPLIANCE.md). That document is an engineering checklist, not legal advice.
