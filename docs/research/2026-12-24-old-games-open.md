# Every game this season opens (Build 1229A)

The browser already held every final of the season (`team-form-history.js`, used by Results). Other pages
only looked in the current feed. No new data, no new public file, no provider calls.

- **By id**: a game's id changes when it leaves the feed (`cbbd-376257` -> `ncaam-376257`), its number does
  not: 757 of 757 finished games in both lists had the same teams. A bare number is refused, because it can
  be another provider's.
- **By teams and day** (Scorecard, team pages, profiles): both teams, spelled by rating where the lists
  differ, sides either way round for neutral sites. If only one team name matches, the hour and the final
  must match too. Without the final, Southern at Houston took Southern Miss's pick.
- Graded games found: 798 of 800 football, 2,467 of 2,467 basketball. The two missing are games between
  schools outside FBS that the archive does not hold under that day and name.
- The window left out Matchday's pick on 59 of the 400 newest basketball games ("St" against "State"); now
  0 of 400 in both sports disagree with the Scorecard.
- Four basketball finals differ by one to three points between the engine's record and the archive (Robert
  Morris-IU Indianapolis, Muskingum-Akron, Lamar-Abilene Christian, Florida A&M-Florida State). Same winner in
  each; neither list was changed.
