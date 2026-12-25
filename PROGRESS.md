# Progress

Raasta plans trips in India by flight, train, bus, taxi and car. Read this file first in a new chat.
Work stops after each phase until the user says "next".

| Phase | What                                                          | State                    |
| ----- | ------------------------------------------------------------- | ------------------------ |
| 1     | Route engine, data and tests, no screens                      | Done on 25 December 2026 |
| 2     | Search, Results, Route details and Explore screens in Expo Go | Next                     |
| 3     | Saved trips, reminders, map, animations                       |                          |
| 4     | AI search with a small backend                                |                          |
| 5     | APK, README, GitHub Actions, demo script                      |                          |

## Commands

| Command                                         | What it does                                                    |
| ----------------------------------------------- | --------------------------------------------------------------- |
| `npm run web -- --port 8090`                    | Opens the test page in the browser                              |
| `npm run route -- delhi leh 7 4`                | Top 3 routes per filter: from, to, month, travellers            |
| `npm run budget -- delhi 5000 3 10 mountain`    | Budget search: from, budget, days, month, optional tag          |
| `npm test`, `npm run typecheck`, `npm run lint` | Tests, types, code style                                        |
| `npm run check:data`                            | Checks places and connections                                   |
| `npm run check:final`                           | The final checks from the brief, on real data, with the numbers |

## Where things are

- `src/engine/`: plain TypeScript, no React. Start at `searchTrip.ts`. All numbers are in `config.ts`.
- `src/data/`: places and connections. `DATA_TO_CHECK.md` lists what still needs a better source.
- `scripts/`: the terminal commands.

## Decisions

- **List every route.** The network is small, so the engine lists all routes of up to 4 legs and gives
  each one full totals. Dijkstra is used only to double-check the cheapest ticket.
- **Clearly worse routes are dropped** (added to the brief). The detour limit alone let in Delhi to
  Srinagar through Jaipur. A route goes away if another is at least 1.1 times better in price, hours
  and tiredness.
- **Fast climb is measured over 24 hours, not per leg** (changed from the brief). Per leg, Delhi to
  Srinagar to Leh by two flights had no altitude warning and beat the direct flight on Comfort.
- **The Manali-Leh road shows the altitude warning** because it crosses a pass above 5,000 m.
- **December, Delhi to Leh:** "only flights" means that every way into Leh is a flight. A train to
  Srinagar and then a flight is allowed.
- **Own car has comfort 3.** The brief gives no number for it.
- **Door-to-door hours** add 4 hours to a flight, 1 to a train and half an hour to a bus.
- **Fonts (for phase 2):** the user asked for Apple fonts everywhere, in place of Khand and Mukta.
  Apple licenses San Francisco only for its own platforms, so it can't be put in the Android app. Plan:
  Inter, a free font with a similar look, on Android, and the system font on iOS, which is San
  Francisco.
- **Extra package:** `tsx`, which runs the TypeScript scripts in the terminal. It is not in the app.

## Known limits

- No running days: a train that runs 3 days a week looks daily.
- No clock times: the engine adds 2 hours per change and does not know when a train leaves.
- `npm audit` reports problems in the development tools that Expo and Jest install. Not looked at yet.
- `App.tsx` is a simple test page for the engine, tried in Chrome only. Phase 2 replaces it.
