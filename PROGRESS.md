# Progress

Fareway plans trips from India by flight, train, bus, taxi and car. Read this file first in a new chat.
Work stops after each phase until the user says "next". [README.md](README.md) explains how to start the
app, the settings, the commands and where things are.

| Phase | What                                                 | State                                               |
| ----- | ---------------------------------------------------- | --------------------------------------------------- |
| 1     | Route engine, data and tests, no screens             | Done on 25 December 2026                            |
| 2     | Search, Results, Route details and Explore screens   | Done on 25 December 2026                            |
| 3     | Saved trips, reminders, map, animations              | Done. Reminders came on 28 December 2026            |
| 4     | AI search with a small backend                       | Done on 25 December 2026                            |
| Extra | Accounts with an email or Google (the user's wish)   | Done. Google is on since 28 December 2026           |
| Extra | Questions, AI suggestions and costs (user's wish)    | Done on 25 December 2026                            |
| Extra | Every Indian city, new look, photos (user's wish)    | Done on 27 December 2026                            |
| Extra | Deeper suggestions, 106 places, hotels (user's wish) | Done on 27 December 2026                            |
| Extra | Day plan, crowds, votes, Hindi, new password         | Done on 28 December 2026, with real emails by Brevo |
| Extra | Updates inside the app, with a message (user's wish) | Done on 28 December 2026                            |
| 5     | APK, README, GitHub Actions, demo script             | Done on 28 December 2026                            |
| Extra | New look with tabs and photos first (user's wish)    | Done on 29 December 2026                            |

## Decisions about the engine

- **List every route.** The network is small, so the engine lists all routes of up to 4 legs and gives
  each one full totals. Dijkstra is used only to double-check the cheapest ticket.
- **The trips for the likely answers are worked out early.** While the person answers the last questions,
  `prepareMatches` does it in pieces of 6 milliseconds, so taps stay quick and the results open at once.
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
- **Extra package:** `tsx`, which runs the TypeScript scripts in the terminal. It is not in the app.

## Decisions about the questions and the costs

- **The engine makes the list, the AI only picks from it.** So a suggestion always fits the days and the
  budget, and the prices on the screen are the engine's.
- **Whole trips use the most comfortable seat the budget allows.** The cheapest route is often a sleeper
  coach with three changes, and nobody wants that for a holiday.
- **The best way is the fastest that fits the budget.** Among ways that take about as long (12 hours,
  there and back together) it is the cheapest. Your own car is only the best way when nothing else
  exists, because not everyone has one.
- **A slower way is compared with the best way at the days the person chose.** "Add days" keeps that
  first choice in mind, so a person can go back to it.
- **Altitude.** The AI once suggested Leh for a family with children. Now it knows which places have an
  altitude risk, and the costs page shows the warning.
- **The entry rules for other countries** are for Indian passports.

## Decisions about the suggestions

[docs/travel-app-comparison.md](docs/travel-app-comparison.md) has the research behind these.

- **A score first, the AI after it.** `src/engine/match.ts` gives every trip that fits a score from the
  likes, the weather, the way, who goes, the money and the person's own words. The AI only sees trips that
  are nearly as good as the best one, at most 12. With a free choice it took Kasol and Nainital for
  someone who wanted snow in January, and the app's own list had two places with snow above them. It sees
  more only when the app did not understand the person's own words.
- **Three picks that are different:** the best match, one that costs at least a fifth less, and one that
  fewer people know. Two places of the same kind close to each other never both win.
- **The AI is asked once,** for the first answers. After that the person changes the answers often, and
  each change shows new places at once, without waiting and without using up the free AI limits. The link
  "Let the AI choose again" is there for those who want it.
- **A reason may only name what we know.** A model can praise a lake that is in another state. So every
  name in its sentence must be in our own facts of that place. The same goes for "quiet", "less known",
  "snow", "warm" and "children". When the facts say no, the app shows its own sentence.
- **Hotels in three classes.** A budget bed, a mid-range room and an expensive room. Two people share a
  room, and one person pays it alone. The price for a night is the middle half of all places, because
  Dubai and Pushkar have little in common.
- **Your own words are read by code, not by AI,** in `src/lib/wish.ts`: likes, dislikes, places, regions,
  "like Goa", "no flights", and simple Hindi. It is instant, and it works without internet.
- **Every number about the weather is from a table.** "Best months" alone said nothing about a hot April
  in Ranthambore.
- **The photo grows from the card into the page** with our own small effect (`photoMove.ts`). Expo 58 has
  a zoom like this only for iPhones, and Reanimated's shared elements are still behind a flag here.

## Decisions about the day plan, the crowds and the vote

- **The engine makes the day plan** (`src/engine/dayPlan.ts`), not the AI. It takes the sights from
  `src/data/visits.ts` in their order, puts what the person likes first, and leaves out what is closed on that
  weekday or in that month. The weekly closing days and their sources are in
  [docs/closing-days.md](docs/closing-days.md).
- **The times are rough on purpose.** Nobody knows yet which train it will be. A night bus leaves in the
  evening before the first day, everything else at six in the morning.
- **Rest comes first in the mountains.** High places start with a day of rest.
- **How full a month is, is our own estimate** (`src/data/crowds.ts`), and the page says so. India
  publishes visitors by month for very few places.
- **The holidays of 2027** are from the list of the central government. Dates that follow the moon can
  still move by a day.
- **Live prices need a partner.** Amadeus closed its free service in July 2026. Travelpayouts gives the
  lowest prices that people found lately, so the app calls them that and never "live". Without a token
  the line is not there.
- **Friends vote without an account.** The link has a long random name, and each phone keeps a secret for
  its own vote. A vote and its names are deleted after 60 days.

## Decisions about Hindi

- **The English text is the key.** `t('Best time to go')` looks the text up in `src/i18n/hi/`, so the code
  stays readable, and a missing text shows English. A test reads the code and all the data, and fails
  when a text has no Hindi one.
- **`Txt` translates by itself.** Only texts with a value in them need `t()`. A sentence with blanks is one
  text, because Hindi has another order: "{place} के सभी रास्तों की तुलना करें".
- **The Hindi texts load only for people who read them,** about 340 KB.
- **The server speaks English,** and the app translates its messages. The AI writes its reasons in English,
  so in Hindi the app shows its own reason.

## Decisions about the starting city

- **The first page asks one thing: where are you now?** The user wants nothing else on it. There are 20
  big cities to tap, the location button, and a search in 3,643 cities and towns. Only a name that is
  not in the list goes to the AI, so most people never wait for it.
- **The app never guesses the starting city.** It asks once and remembers the answer on the phone or in
  the browser.
- **The AI has to prove a place.** Models are often wrong about the position of a village. So the
  position, the state and the nearest big city must fit together, and otherwise the next model tries.
  The person sees the city before the trip starts from it.
- **Fares from the other cities are estimates.** `src/data/estimates.ts` works them out from the distance,
  with formulas fitted to the checked fares from Delhi, Jaipur and Chandigarh. The app marks them on
  every page. Checked fares for all cities would need a paid service.
- **Phones ask only for the rough location.** That is enough to find a city. Android then uses Wi-Fi and
  phone masts, and never GPS. The emulator has neither, so there it was tested with a made-up position.

## Decisions about the app

- **Look.** The user wants it minimal, with animations, and not like something an AI made. Everything
  that asks something is a green Indian highway sign with yellow, and every result lies on white paper
  below a real photo. The dashed yellow line, the line with stops and the travelling dot carry the design.
  Texts are short and in simple English.
- **A bigger look on 29 December 2026** (the user's wish, with ideas from other apps). It replaces the
  older rule of no round corners and no shadows:
  - **Three tabs** (`TabBar`): Plan, Explore and Saved. At the bottom of a phone, near the thumb, as most
    travel apps have them, and in the top bar on a computer. Only the three main pages show them.
  - **Photos first.** The photos of a place turn like pages (`Gallery`), and a computer shows three at
    once. The first page and the sign-in page show a place that is good this month, a new one each day
    (`src/lib/cover.ts`). The first page still asks only one question.
  - **Answers are tiles with a drawing** (`Options`), and later small buttons in one row (`Chip`). They replace
    the long sentence with coloured words, which took many lines above the results.
  - **The price and Book it stay at the bottom of a trip** on a phone, and the bar at the top stays too, with
    the way back.
  - **The parts of a trip have drawings:** three facts, a bar for the budget, and a line through the days.
  - **While the AI chooses,** photos of the places that it chooses from go by.
  - The round corners, the shadow and the heights of the bars are in `src/theme.ts`.
- **All of it came as an update inside the app.** It needed no new native parts, so gradients are
  `backgroundImage` and swipes are scroll views.
- **The top bar is small** (the user's wish, 28 December 2026): the logo in place of the name, and one
  yellow circle with the first letter of the person. It opens the settings, and the language is there.
  People without an account have no settings, so the sign-in and the vote page keep a short switch.
- **Explore works without a starting city.** The app asks for it when someone taps a place, and never guesses.
- **Ideas from travel sites** (27 December 2026, looked at Holidify, Headout, Thrillophilia, Lonely
  Planet, Airbnb and Google Travel): large real photos, a price on every result, price and hours on the
  sort tabs, tabs with icons for the kind of place, things to see, the best months, and links to the
  sites that sell the tickets.
- **Photos are from Wikimedia Commons.** `scripts/photos.json` is the list. `npm run photos` checks each
  licence, and makes small files. Each of the 424 photos was looked at, because file names there can
  be wrong. The page `/credits` names the photographers, which the licences ask for.
- **No map.** It was a line on an empty green area and told nobody anything. A real map needs a map
  service.
- **A house next to the back arrow** (28 December 2026). The nine questions are nine pages, so the way home
  was nine taps. The house closes them all, and Back does not walk through them again. For that the first
  page is always at the bottom of the stack (`anchor: 'index'`), also when a link opens another page.
- **A link to a trip survives the sign-in** (`src/session/linkedPage.ts`). Before, everyone without an
  account landed on the first page after signing in.
- **Tab titles are in `PageTitle`.** Since SDK 58 Expo Router does not take them from the options of a
  screen. `generateMetadata` puts the title and a description into the HTML, for the preview in a chat.
- **Ticket links.** Google Flights and Google Hotels open with a search. The searches of IRCTC and redBus
  need a date and their own station codes, so their start page opens.
- **Fonts.** The user asked for Apple fonts everywhere, in place of Khand and Mukta. Apple licenses San
  Francisco only for its own platforms, so Android gets Inter, a free font with a similar look. iPhone
  and the web use the system font.
- **Large text needs taller lines on Android.** Android cuts the bottom of the g and the y when the line
  is too tight for Inter. `tight` in `src/components/Txt.tsx` takes care of it.
- **On Android a style has the font and the weight,** although `Inter_700Bold` is bold already. Inter has
  no Hindi letters. Android fills them in from its own font, and without the weight they are thin.
- **Bold is weight 600 on Android, never 700.** For 700 React Native looks for `Inter_700Bold_bold.ttf`,
  does not find it, and shows Roboto. The first file of 2.2.0 had this mistake. An update repaired it.
- **The Inter files are inside the Android app** (`expo-font` in `app.json`), so the first page does not wait
  for them. `src/fonts.android.ts` loads them only where they are missing, as in Expo Go.

## Decisions about the Android app

- **`npm run apk` builds on this computer**, not in Expo's cloud. That needs no account and uploads
  nothing. `android/` is made again from `app.json`, so do not edit it by hand.
- **Without a server address the app starts without sign in.** An app file has no server inside, and a
  sign-in screen that can't work would lock everyone out. `src/lib/server.ts` decides what to show. The
  web app always shows everything.
- **Own signing key.** Expo's template signs with a key that is public, so anyone could make an update
  for the app. `android-key.p12` is ours. It is not in git, so the user has to keep a copy.
- **`com.fareway.trips`** is the name Android knows the app by. It can't change later: a new name is a new
  app.
- **32-bit phones are included**, because cheap phones in India often use a 32-bit Android.
- **Updates come through Expo** (`expo-updates`, since 2.2.0). The app loads them while it opens, never waits
  for them, and shows a message when one is ready. `src/components/UpdateSheet.tsx` shows it only on the
  first page and the sign-in page, because a restart loses the answers on every other page.
- **An update can only replace TypeScript and pictures.** `npm run apk` writes down the native parts of the
  file, next to it in `apk/`. `npm run update` compares, and refuses when something native changed: the old
  app would crash. Then people need a new file, and the app finds it as the newest release on GitHub.
- **Reminders are messages of the phone itself** (`src/reminders/phone.ts`, since 2.3.0), so they need no
  server and no connection. The phone's own list is the only place that knows them. A saved trip has only a
  month, so the person picks the day. They come at about 10 in the morning. The exact minute needs one more
  permission, and nobody needs it here.
- **Signing out drops all reminders,** so the next person gets none of them. When a session ends by itself they
  stay, because the same person comes back.
- **`version` in `app.json` is the version of the file.** Raise it only for a new file. Updates go to apps
  with exactly this version.
- **The build uses few processor cores on a computer with little memory.** C++ compilers would fill the
  8 GB of this Mac.

## Decisions about the server

- **AI requests are shared between models, not only keys.** The three Groq keys share one limit: the
  number of requests left went down by one with each call, whichever key was used. Three models have
  three separate limits.
- **The AI writes one kind of text for people: the reason for a suggestion.** Code drops a reason with a
  number, a link or a promise of safety. The search replies are written by the app, because the AI once
  told a traveller to try a place that we did not have. There it only fills in fields. A word like
  "hills" is not taken for a place, and "Himachal" searches the places we have there.
- **One Google client for the web and phones.** The server talks to Google, so the secret stays there
  and the app needs no extra native package.
- **Opening Google needs no database** (since 28 December 2026). It took about 3 seconds, now the server
  answers at once: what it must remember goes with the person as a sealed text (`src/server/seal.ts`) that
  only the server can open. The sign-in page asks for this address before the tap. Coming back is one query.
- **Google wins a Gmail address.** Emails are not checked at sign-up, so someone could sign up with an
  address that is not theirs and wait for the owner. When the owner comes with Google, the account goes
  to them, and the old password and sessions stop working. For other mail providers Google does not
  prove who owns the address, so there the password stays.
- **Accounts are in Postgres at Neon** (changed on 25 December 2026, before it was a SQLite file). The
  host needs no disk. Each query takes about 0.3 seconds from India to the database in Ohio, so the
  server asks for everything in as few queries as it can. Tests use PGlite.
- **One query per action.** Signing up, signing in and saving a new password are one query each. The server
  makes missing tables only when Postgres says that one is missing, not at every start.
- **Online on Expo's free hosting** (since 25 December 2026), at fareway.expo.app. A request gets only 10
  milliseconds of computing time there. So the pages are made at build time (`web.output: static`), the
  app sends the places that fit and the server only checks them, and passwords are hashed with bcrypt
  in the database. An old scrypt hash is replaced when the person signs in.
- **A code by email, not a link** (`/forgot`). A link would open the website, also for people who use the
  Android app. The code has 6 digits, works for 15 minutes and for 5 tries. Brevo sends the email.
- **When a phone can't say where it is,** `/api/near` takes the rough position from the internet connection.
  Expo's hosting sends it with each request. It can be wrong, so the app asks "Are you near Jaipur?".
- **The app waits 20 seconds for an answer** and then says that there is no connection. Android itself
  waits for ever, and on a train a page would load without an end. The server needs 14 seconds at most.
- **Limits are counted in the database**, because the host runs many small servers that share no memory:
  8 sign-in tries in 15 minutes per email, 20 AI answers an hour per person, and 30 new accounts an hour
  per network.
- **`npm run deploy` picks the settings it sends.** Expo's own command sends all of `.env.local`, also
  the password of the Android key.
- **`/about` says what Fareway does,** for people who land on the sign-in page. It is also the home page in
  the Google console, because Google does not accept a page that only asks people to sign in.
- **`public/google….html` stays.** It proves to Google that the site is the user's. Without the file the proof
  ends.
- **Google has accepted the name and the logo** (28 December 2026). A change of the name, the logo or the two
  pages in the Google console needs a new check. The text of both pages is in the HTML, because a checker may
  not run JavaScript.
- **`/privacy` says only what the code does.** Google wants the page before everyone may sign in. A change in
  what the server stores, or a new service, needs a change there.
- **`npm run google` does everything about Google except the clicks.** Only the owner of a Google account
  can make the client. The command checks the file from Google, saves it and deploys.

## Known limits

- Tested in Chrome, and on Android 15 and 17 in an emulator, with and without a server. Not on a real
  phone yet. The iPhone version has never been opened.
- Browsers that run without a person are refused by IRCTC and redBus, and Google Flights asked for a check
  after a few tries. So nobody has tested those three links from the app to the end.
- Emails are not checked at sign-up. The codes come from an address at `brevosend.com`, because there is no
  own domain, so they can land in spam.
- Nobody who speaks Hindi at home has read the Hindi texts yet. Small towns, the names of the photos and
  the reasons of the AI stay in English. There is no other language.
- The free hosting blocks everyone for a short while after about 100 requests in a few seconds.
- The crowds are estimates, and only 22 sights have a checked closing day.
- No running days: a train that runs 3 days a week looks daily.
- No clock times: the engine adds 2 hours per change and does not know when a train leaves.
- `npm audit` reports problems in the tools of Expo and Jest, and in a part of react-native-svg that the
  app does not use. None of that code is in the built app. Expo has to update its tools first.
