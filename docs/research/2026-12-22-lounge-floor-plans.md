# Lounge floor plans: how real sports bars are laid out (2026-12-22)

The owner rejected the Lounge layouts: the rooms shared one idea, arcade
cabinets stood in front of the exit, and a couch sat in the middle of the floor.
This is what the published guidance says and how all 33 rooms now follow it.

## What the guides say

| Point | Source |
|---|---|
| Keep entry points, service paths and exits clear; avoid bottlenecks at the bar and the kitchen door | Search summaries of the Toast and Block Renovation guides |
| High-tops go near the bar, where they do not block server paths or the view of the screens | Block Renovation |
| Banquettes and booths run along walls; corner booths that see two screens are the best seats | Block Renovation |
| Seats at the bar should see the main screens | Block Renovation |
| Drink rails and ledges make the standing zone | Block Renovation |
| Games such as pool, darts and arcade machines get their own zone | DIRECTV for Business |
| Four to five feet between tables | DIRECTV for Business |

Pages read: [Block Renovation](https://www.blockrenovation.com/guides/sports-bar-interior-design-remodel-commercial),
[DIRECTV for Business](https://www.directv.com/insider/directv-for-business/optimize-sports-bar-layout/).
Toast's and Foyr's floor plan guides refused the automated read, so nothing here
rests on them beyond search summaries. Neither page that loaded says where a
lounge sofa goes, and no source gave a rule for arcade machines beyond "own zone".

## The rules every room follows

1. The door and the space inside it stay empty.
2. A walkway runs from the door to the bar and along the front to the games.
3. The sofa has a wall behind it. (Our rule: the guides are silent on sofas.)
4. Booths stand at the edge of the room or beside the sofa corner.
5. Dining tables stand in rows; small tables go near the bar or the sofa.
6. Rails and ledges run along the open edges.
7. The jukebox, arcade, pop-a-shot and the room's keepsake share one corner.
8. No two rooms have the same plan.

`tests/test_lounge.py` checks 1, 3 and 8, that nothing overlaps, and that every
seat and game can be reached on foot from the door.

The game's aisles are drawn tighter than the 4 to 5 feet in the guide, because
32 seats have to fit in a room that is readable on a phone.

## Second pass, 2026-12-22: no overlaps, one feature per lounge, different towns

Owner: "No overlaps!!!", "not every lounge needs to have a basketball hoop, or an
arcade", "Make them unique in their own way", "The only things that must be there
are the flags and the screens, including the leaderboard", "Also make a bathroom."

- **Shared by every lounge:** flags, both screens, the Pick 'Em leaders board
  (drawn at 80% of its old size), the bar with its kitchen, and a restroom.
- **One big feature each, never repeated** (`EXTRAS`, `FEATURES`): porch swing
  (SEC), blocking sled (Big Ten), mechanical bull (Big 12), climbing wall
  (Pac-12), jazz stage (American), mine cart (Mountain West), airboat (Sun Belt)
  and so on. Only Matchday, Big East and ACC have a hoop.
- **Playable pieces:** pinball (Horizon) and skee-ball (NEC) open the arcade; the
  DJ booth (MEAC) and record crates (OVC) open the music moods.
- **The trophy and basketball shelf is gone** from every room.
- **Overlap rule:** floor footprints were not enough, because a tall piece in
  front hides one behind it. The floor-plan test now also compares outlines as
  seen on screen: nothing may cover a sofa, its table or its rug.
- **Restroom:** never behind the bar, never blocked. The fan walks in, the door
  shows IN USE for 2.6 seconds, and the fan comes back out.
- **Towns** (`TOWNS`): what lies behind, ahead and beside each lounge is picked
  from 17 edges and 8 backdrops; no two lounges share a combination.

## Third pass, 2026-12-22: drawn by hand, no two alike

Owner: "Its like u are the person that constructs the whole thing", "Make use of
the free space on the wall", "As long as they are not a carbon copy of each other
in terms of layout", "I dont like the flat design here", "what is this".

- An automatic planner passed every overlap check and still made rooms that
  looked wrong, so each plan is now drawn by hand. The tool only nudges spacing.
- **Where the big piece stands varies:** in the middle (boxing ring, bull, chess,
  pool table, train table, record bins, fish tank), by the window, in a back
  corner, or on the left wall. `EXTRAS` takes an optional y and x for it.
- **Wall sets** (`DECOR`, `HUNG`): each lounge has its own sign, three pieces
  under the flags and a row of small plates. They are drawn solid (`solid`,
  `slab3`), with a side, a shadow and light from above.
- **Every item must be obvious at a glance.** The framed court floor, saddle,
  oyster boat and band hats were replaced for failing that.
- `test_no_two_lounges_share_a_layout_or_a_wall_set` guards both rules.
