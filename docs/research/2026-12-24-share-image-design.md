# Share images: what works, and three directions (2026-12-24)

Why: the owner rejected two rebuilds ("bloated", then "looks like dogshit") and asked for research first.

## What was looked at
- The F5 (Owen Phillips): https://thef5.substack.com/p/rank-tile-charts and its leaderboard and matchup tables.
- "The Coolest Basketball Data Visualizations Ever Made": https://beyondtherk.substack.com/p/the-coolest-basketball-data-visualizations
- Tableau, 6 tips for social charts: https://www.tableau.com/blog/6-tips-to-design-charts-for-social-media
- Flourish, charts for social media: https://flourish.studio/blog/social-media-charts-and-graphs/
- ScoreVision, 2025-26 sports graphics trends (a vendor): https://blog.scorevision.com/top-4-trends-for-sports-graphics-2025-2026
- Box Out matchup template and Dribbble sports posters.

## Findings
1. Tableau cites Meta: about 1.7 seconds per post on a phone. One message, a title that states it, a simple chart, few guides.
2. The F5's images are cream with black type; color appears only in the data and the team marks.
3. The most memorable examples make the data an object (coins on a court, a tie, a chalkboard).
4. Team posters lean on player photos and logos. Matchday uses neither, so that style looks empty here.
5. Halftone and print texture are listed as a current trend.

## Directions drawn (real data)
- A, Paper: cream page, tidy table, colored number cells.
- B, Poster: flat team colors, halftone, cropped giant letters.
- C, Pennants: a felt pennant per team; its length is the number. Charts use the paper style.

Recommended: C. Nothing is built into the site yet.
Open for C: closely bunched values (schedule strength) make pennants of near-equal length, so those lists suit the paper table.

## Outcome (Build 1227V)
The owner rejected all three and pointed back at the dark list images. Shipped: that set with a large
MATCHDAY TERMINAL bar, one-line headlines, Home's field or court for head to heads, and axis charts in
one wide shape (badges only, no grid, no TikTok or Portrait version).
