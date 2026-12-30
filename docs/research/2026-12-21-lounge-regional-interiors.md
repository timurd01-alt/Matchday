# Lounge rooms: regional interiors (2026-12-21)

Every conference has its own Lounge room. The outside (landmark, shops, trees)
came first; this note covers the inside. Web searches on real bars were used for
general features only. No real bar's name, sign, logo or layout is copied.

## What the sources support, and where it went

| Feature found | Used in |
|---|---|
| Wisconsin supper clubs: knotty pine, dark wood, curved booths, twinkly lights (Atlas Obscura, National Geographic, Milwaukee Magazine) | Big Ten, Summit |
| Texas dance halls: long communal tables, red-check cloths, neon, tin siding (Texas Monthly, National Geographic) | Big 12, CUSA, UAC; check cloths also in SEC, SWAC |
| Delta juke joints: painted walls, string lights all year, dance floor (Mississippi Encyclopedia, Punch) | SWAC, MEAC, American |
| New York and Philadelphia taverns: long mahogany bar, tile floor, wooden booths (Time Out, WHYY) | Big East, A-10, MAAC, NEC |
| Settle by the fire, rough beams, Windsor chairs (Colonial Williamsburg) | America East, Patriot |
| New Mexico: adobe, Saltillo and Talavera tile, vigas (Santa Fe, Sunset) | Mountain West |
| Montana saloons: mahogany back bar, log rooms (Legends of America, montanakids.com) | Big Sky, Pac-12, SoCon |
| Rust Belt corner bars: wood panelling, booths, arcade bowling (Post-Gazette, Scoundrel's Field Guide) | MAC, Horizon |
| California tiki: bamboo, thatch, rattan (PBS, Atlas Obscura) | WCC, Big West, ASUN |
| Mory's: dark-stained room, tables carved with initials (National Register nomination, NPR) | Ivy League |

## Not confirmed by a source

Newspaper-covered crawfish tables with corrugated tin (Southland, Sun Belt),
surfboards as bar decor (Big West, WCC), beer-keg seats, cowhide rugs, and the
marching-band field outside SWAC are common knowledge or our own design, not
something these searches documented. Most settle and Windsor-chair evidence was
from Virginia, not New England.

## How it is built

`INSIDE` in `app-lounge.js` gives each room a floor plan (six, `PLANS`), wall
finish, bar, tables, seats, sofa, rug and light. `arrange()` moves the furniture
in place, so seat ids never change and the server list stays valid.
`tests/test_lounge.py` checks no two rooms share an interior and that nothing
overlaps or blocks a seat in any plan.

Fans were redrawn as adults: about 3.3 heads tall (was 2.6), with a neck,
shoulders, longer legs and brows. Pokemon Platinum's adult characters guided
proportions only.
