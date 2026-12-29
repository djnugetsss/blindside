# blindside

A daily sports draft game for iOS. The name is always lowercase: "blindside".
Target: App Review submission on 2026-12-28. Scope discipline matters: build only the current phase.

## Game

- Two sports, each with its own daily puzzle. Players only ever see "Basketball" and "Football",
  never "NBA" or "NFL". Code uses `nba` and `nfl` as internal keys.
- Each day: 15 player-season cards, shown one at a time, name and team hidden.
  A card shows position, stat line and a price from $1 to $5.
- Budget $15, 5 slots. DRAFT or PASS, no going back.
- NBA slots: PG SG SF PF C. NFL slots: QB RB WR WR TE. At least 3 cards per position.
- A player can only fill an open slot. Always keep $1 per open slot.
  A slot still empty at the end gets a low-scoring "benchwarmer".
- Price roughly tracks quality, with some bargains and traps.
- Scoring: NBA = PTS + 1.2 REB + 1.5 AST + 3 STL + 3 BLK. NFL = PPR.
- Difficulty target over 300 days: taking every card averages about 65%, and a value strategy using
  only what is on screen scores at least 15 points more. `difficulty.test.ts` enforces this.
- Result: reveal names, show the score as a % of the best possible lineup for that day
  under the same budget and slots (brute force).
- Same puzzle for everyone on a given local date, seeded. One attempt per sport per day.
- Points (basketball) or yards (football) lead every card and are never hidden or covered.
- Players rotate in five groups, so nobody appears twice within five days. Every day has 3 to 6 cards
  at $4+ and 5 to 9 at $2 or less.
- The day changes at local midnight. A game being played at that moment can be finished and counts for
  its own day; returning from the background after midnight loads the new day.
- Streaks count finished days, per sport. Sharing is plain text and never names a player.

## Tech

- Latest stable Expo, TypeScript, Expo Router, Reanimated, Gesture Handler, expo-haptics.
- Read the current Expo docs before using any API. Do not rely on memory.
- No backend, accounts, ads, analytics or payments. Bundled JSON, local storage, works offline.
- Game logic is pure and unit-tested, and never imports UI code.

## Data

- At least 100 player-seasons per sport, from a source whose license allows use in an app.
- Show the user each source and its license before using it.
- Never invent stats or recall them from memory. All stats come through the import script.
- Spot-check 10 rows per sport against the source.
- No photos, team logos, or NBA/NFL logos or branding anywhere.

Approved sources (both CC BY 4.0, credited in the app's Credits screen):
- NBA: SportsDataverse `espn_nba_player_boxscores`, seasons 2001-02 to 2021-22. Upstream is ESPN;
  the user accepted that risk on 2026-12-28. Later seasons lack exact PG/SG/SF/PF/C labels.
- NFL: nflverse `stats_player` regular seasons, 1999 to 2025.

Changing the data, config or puzzle code changes the daily puzzle, so after launch players on
different app versions would see different puzzles.

## Code

- `src/game/`: pure logic and tests. `src/data/`: generated JSON, never edit by hand.
- `src/theme.ts`: tokens. `src/components/`: UI. `src/game/testing/`: difficulty bots.
- `src/lib/storage.ts`: saved games and history. Never prune old days: they stop clock-change retries.
- `src/lib/use-today.ts`: midnight rollover. `src/game/streak.ts`, `share.ts`: streaks and share text.
- `src/app/`: screens. `src/links.ts`: web addresses, empty until the pages are hosted.
- `src/content/privacy.ts`: the policy shown in the app. `site/privacy.html` must match; a test checks.
- `site/`: privacy and support pages to host. `store/`: listing text, screenshots, `data-rights.md`.
- `assets/icon.svg`: icon source. Store images never show a real player's name.
- `art.tsx`: original SVG art. `scene.tsx`: dunk and field goal. `fire.tsx`: 95%+ celebration.
- `npm run check-release` lists placeholders that still need filling in.
- Native changes go in `app.json`, then `npx expo prebuild -p ios --no-clean`. Without `--no-clean` it recreates `ios/`.
- `npm test`, `npm run typecheck`, `npm run import-data -- CACHE_DIR`
- On a phone: `npx expo run:ios --configuration Release --device`

## Look

- Clean like Uber: big type, lots of space, bottom sheets, one main button.
- Off-white `#FBFBFB`, orange primary `#FF9900`, red accent `#ED532C`, near-black text, taken from
  the user's screenshots. Text on orange or red is near-black, not white, for contrast.
- Must fit iPhone SE through Pro Max with no clipping, including at the largest text size.
- DRAFT and PASS buttons, plus swipe right to draft and left to pass.
- Fonts: PT Sans for UI and numbers, Playwrite DE Grund for the logo and accents.
- Portrait, iPhone first. All colors, type and spacing come from theme tokens.

## Motion

- Animate only transforms and opacity, on the UI thread, to hold 60fps. Timings live in `motion` in the theme.
- Never block input for more than 1.2s. A tap skips the scene and the reveal.
- Before the result, effects depend only on price ($4+ gets the scene), never on quality.
- Reduce Motion skips every animation. Haptics stay on.

## Plan

1. **Game + data** (done): import scripts, game logic, tests, theme tokens, plain UI.
   Done when both sports are playable start to finish, tests and typecheck pass,
   and it runs on the user's phone. Then stop and tell the user what to test.
2. **Design** (done): apply the look above, matching the screenshots.
3. **Animations** (done, except a 60fps check on a phone): card, draft/pass and reveal motion, gestures, haptics.
4. **Results / share / polish** (built, awaiting user review): results screen, share, edge cases, accessibility.
5. **Release** (in progress): icon, splash, in-app privacy, screenshots, listing and web page drafts are done.
   Left: host the pages, fill in placeholders, decide on data rights, paid membership, upload, submission.

Do not start a phase until the user says so.
