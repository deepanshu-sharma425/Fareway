# Fareway

Fareway plans trips from India by flight, train, bus, taxi and car. You say where you want to go, and it
compares the ways to get there by price, comfort and time. If you do not know where to go, it asks you
six questions and suggests three places. It is one code base for the web, Android and iPhone.

**Try it: [fareway.expo.app](https://fareway.expo.app)**

|                                                                           Pick a trip                                                                           |                                                      Compare the routes                                                      |                                                        See every step                                                        |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/home.png" width="250" alt="Home screen with a line map on a green board and the sentence: From Delhi to Leh in July for 1 person" /> | <img src="docs/screenshots/routes.png" width="250" alt="Three routes from Delhi to Leh with price, hours and the changes" /> | <img src="docs/screenshots/route.png" width="250" alt="One route in detail: each bus, its fare, and what to keep in mind" /> |

## Not sure where to go?

|                                                              Answer six questions                                                               |                                                            Get three places                                                            |                                                        See what it costs                                                         |
| :---------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/question.png" width="250" alt="Question 3 of 6: What kind of place? Mountains, beach, cities and forts, and more" /> | <img src="docs/screenshots/picks.png" width="250" alt="Three places picked by AI, each with its price, the money left and a reason" /> | <img src="docs/screenshots/costs.png" width="250" alt="Goa by train: this takes 42 hours longer. Go by flight, or add 2 days" /> |

1. **Questions.** Where you start, how many days you have, what kind of place, India or another
   country, how much you can spend, and when you go. The app remembers your city. You can add a wish in your own words, such as "snow, good for
   children".
2. **Suggestions.** The app finds every place that fits your days and budget. AI picks the best three
   and says why.
3. **Costs.** Travel, hotel, food, getting around and visa, for each person and for the group.
4. **Another way to get there.** Pick the train instead of the flight, and the app tells you how many
   hours longer it takes and how much time you have left there. Then you change the transport, or add
   days. Both buttons show the new price.

## What it does

- **Compares whole routes, not single tickets.** Delhi to Leh in July has 399 possible routes. Fareway
  shows the best three by price, by comfort, and by a mix of both.
- **Tells you the bad parts too.** A night on a bus, 29 hours by road, or a climb that is too fast for
  your body.
- **Knows the seasons.** In December it says which roads are closed or risky, and why.
- **Suggests a place.** Mountains, beaches, old cities or spiritual places, in India and in seven
  other countries.
- **Finds places in your budget.** Give it an amount and a number of days. It adds up travel, stay,
  food and visa, and shows what is left.
- **Understands a sentence.** "3 days in the hills under ₹8,000" is enough. English, Hindi and Hinglish
  all work.
- **Keeps your trips.** Sign up with an email or with Google, save routes, and delete your account
  whenever you want.

## More screens

|                                                       Closed roads in winter                                                        |                                                  Places in your budget                                                   |                                                 Saved trips                                                 |
| :---------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/winter.png" width="250" alt="A list of closed and risky roads to Leh in December, each with a reason" /> | <img src="docs/screenshots/budget.png" width="250" alt="Mountain places that fit a budget of 8,000 rupees and 3 days" /> | <img src="docs/screenshots/saved.png" width="250" alt="Three saved trips, each with its route as a line" /> |

|                                              Sign in                                              |                                                          On a wide screen                                                          |
| :-----------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/sign-in.png" width="200" alt="Sign in with an email or with Google" /> | <img src="docs/screenshots/wide.png" width="560" alt="The home screen on a computer, with the map on a green board on the left" /> |

The map is not a picture. The app draws it from its own list of places, and your route draws itself on
top. The road on the sign-in page drives for a few seconds and then
stops. If a phone or computer is set to reduce motion, everything appears at once.

## Start it

You need [Node.js](https://nodejs.org) 22.13+, 24.3+, or 26 and newer.

```bash
npm install
cp .env.example .env.local
npm run web
```

The app opens at `http://localhost:8081`. The trip pages ask you to sign in first, so set up the
database before you use it. AI search and Google sign-in are extra.

### Connect the database

Accounts and saved trips are in a Postgres database at [Neon](https://neon.com). The free plan is enough.

1. Create a project at [console.neon.tech](https://console.neon.tech).
2. Click **Connect** and copy the connection string. It starts with `postgresql://`.
3. Put it in `.env.local`, after `DATABASE_URL=`. The password is part of it, so do not share it.
4. Stop the server and start it again. The app makes its tables on the first sign-up.

### Turn on AI search

1. Create a free key at [console.groq.com/keys](https://console.groq.com/keys).
2. Put it in `.env.local`, after `GROQ_API_KEYS=`. If you have more than one key, separate them with
   commas.
3. Stop the server and start it again.

### Turn on Google sign-in

This part happens in your own Google account. It takes a few minutes and costs nothing.

1. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview), pick or create a
   project, and click **Get started**.
2. Enter the app name and your email. For the audience, choose **External**. Do not choose Personal:
   then only your own account can sign in, and Google does not let you change it later.
3. Open **Clients**, click **Create client**, and choose **Web application**. Use this type for the
   phone app too, because the server talks to Google, not the phone.
4. Under **Authorized redirect URIs**, add this address:

   ```text
   http://localhost:8081/api/auth/google/callback
   ```

   It must match exactly. If you start the app on another port, add that address as well.

5. Click **Create** and copy the client ID and the client secret at once. Google shows the secret only
   one time.
6. Put both values in `.env.local`:

   ```text
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

7. Stop the server and start it again.

Fareway asks Google only for the name and the email, so you do not need a list of test users.

If Google shows `redirect_uri_mismatch`, the address in step 4 is different from the one in your
browser. Check the port, and check `http` against `https`.

### Open it on a phone while you work on it

- **Android:** install [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) from
  the Play Store, run `npm start`, and scan the QR code. The phone and the computer must be on the same
  Wi-Fi.
- **iPhone:** Expo Go now needs a paid Apple developer account.
  [Expo's guide](https://docs.expo.dev/get-started/set-up-your-environment/?platform=ios&device=physical&mode=expo-go)
  has the steps. The simulator on a Mac works without one: install Xcode and run `npm run ios`.

Google sign-in does not work over a Wi-Fi address, because Google accepts only `localhost` and `https`.
On a phone, use an email, or set `APP_ORIGIN` to an `https` address that leads to your computer.

## Android app

```bash
npm run apk
```

This builds the app on your computer and puts it in `apk/fareway-1.0.0.apk`, a file of 23 MB. You need
[Android Studio](https://developer.android.com/studio), and you need to have opened it once. The first
build downloads the missing Android tools, which can take half an hour and about 9 GB of disk space.
After that a build takes a few minutes.

To install it, copy the file to an Android phone and open it there. Android asks once if the app you
open it with, such as Files or Chrome, may install other apps. Google Play Protect may also offer to
scan it first, because it is not from the Play Store. Fareway runs on Android 7 and newer.

|                                                                  The app opens here                                                                   |                                                                  One route                                                                  |                                                            Places in your budget                                                             |
| :---------------------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/android-home.png" width="220" alt="Fareway on Android: the map and the sentence From Delhi to Leh in July for 1 person" /> | <img src="docs/screenshots/android-route.png" width="220" alt="Fareway on Android: a bus to Manali and a shared taxi to Leh, with fares" /> | <img src="docs/screenshots/android-budget.png" width="220" alt="Fareway on Android: places that fit a budget of 10,000 rupees and 5 days" /> |

### The address of the server

The website brings its own server, and an app file can't. So `app.json` names the address, and the app
asks that server for sign-in, AI and saved trips:

```json
["expo-router", { "origin": "https://fareway.expo.app", "apiRoutes": true }]
```

If you [host your own copy](#put-it-online), change the address there, run `npm run apk` again, and
install the new file over the old app.

You can also take out `"origin"`. Then the app opens straight on the trip planner, without sign-in.
Routes, prices, closed roads, the budget search and the six questions all work, even without internet,
but the app picks the three places itself, without AI.

### Keep the signing key

The first build makes a key, `android-key.p12`, and writes its password to `.env.local`. Copy both files
to a safe place, and do not share them. Android installs an update only when it is signed with the same
key. If the key is lost, people have to remove the app before they can install a new version.

### Share it with other people

Google has started to check who made an app before a phone installs it. The check reaches every country
in 2027, also for apps that do not come from a store. A
[limited distribution account](https://developer.android.com/developer-verification/guides/limited-distribution)
is free, needs no ID, and covers up to 50 phones. Register the name `com.fareway.trips` there.

## Settings

All settings live in `.env.local`. Git ignores this file, so your keys stay on your computer.

| Name                   | Needed for     | What it is                                                            |
| ---------------------- | -------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`         | Accounts       | The Neon connection string, with its password                         |
| `GROQ_API_KEYS`        | AI search      | One or more Groq keys, separated by commas                            |
| `GOOGLE_CLIENT_ID`     | Google sign-in | From the Google console                                               |
| `GOOGLE_CLIENT_SECRET` | Google sign-in | From the Google console                                               |
| `APP_ORIGIN`           | Your own proxy | The public `https` address. `npm run deploy` takes it from `app.json` |
| `ANDROID_KEY_PASSWORD` | Android app    | Opens the signing key. `npm run apk` makes both                       |

Never start one of these names with `EXPO_PUBLIC_`. Expo puts such values inside the app, where anyone
can read them.

## How it works

### Finding routes

The route engine is plain TypeScript in [src/engine/](src/engine/). It knows nothing about screens.

1. It lists every route of up to 4 legs that is open in your month.
2. It drops big detours, and routes that are clearly worse in price, hours and comfort at the same time.
3. It adds up the real cost of each route: tickets, waiting time, and a hotel night when you need one.
4. It ranks what is left three times.
   - **Price** puts the lowest average price first.
   - **Comfort** puts the least tiring route first. Hours, changes and fast climbs all count.
   - **Best mix** looks for a route that is bad at nothing, so a very cheap route can't hide that it is
     very tiring.

All the numbers behind these rules are in [src/engine/config.ts](src/engine/config.ts).

### Finding a place

For each place, the engine plans the whole trip there and back, once for every kind of transport.

- It takes the most comfortable seats that your budget allows, and leaves out routes that take far
  longer than others with the same transport.
- The best way is the fastest one you can pay for. If two ways take about as long, it is the cheaper
  one.
- A place fits when the money is enough, and when the days left after the travel are enough for it.
- If you pick a slower way, the engine compares the time you have left with the time of the best way.
  From that it works out how many days to add.

The code is in [src/engine/budget.ts](src/engine/budget.ts).

### What the AI does

The AI has two small jobs. Prices, hours and routes always come from the engine.

- **It turns your sentence into a search.** The app checks every field and writes the reply itself.
- **It picks three places from the list that already fits**, and gives a short reason for each. It
  can't name a place that is not in the list. A reason with a number, a price or a promise of safety is
  not shown, and the app's own text about the place takes its spot. If the AI does not answer in a few
  seconds, the app picks the places itself and says so.

The server shares the requests between three models on Groq: `gpt-oss-120b`, `gpt-oss-20b` and
`qwen3.8-27b`.

- Two requests in a row use a different model and a different key.
- If a model fails, is busy or gives a strange answer, the server asks another one.
- A model that reached its limit rests for as long as Groq says. A key that stopped working rests for
  an hour.

Groq counts its limits per organization and per model, not per key. Keys from one organization share
one limit, so the three models give you the extra room, and extra keys are only a backup. On the free
plan each model had 100 requests a day in December 2026, which makes about 300 AI answers a day.

The code is in [src/server/balancer.ts](src/server/balancer.ts),
[src/server/askPrompt.ts](src/server/askPrompt.ts) and
[src/server/suggestPrompt.ts](src/server/suggestPrompt.ts).

### Accounts

- Accounts, sessions and saved trips are in a Postgres database at Neon. Only the server talks to it.
  The tests use a small Postgres that runs inside Node, so they never touch your data.
- Passwords are stored only as bcrypt hashes, which the database makes. Session tokens are stored only
  as hashes too, and they end after 60 days.
- After 8 wrong passwords for one email, sign-in waits up to 15 minutes. The AI answers each
  person 20 times an hour.
- With Google, the server does the exchange and checks who signed in. The client secret never reaches
  the phone or the browser.
- Google can confirm who owns a Gmail address, and an email sign-up can't. So if you sign up with a
  Gmail address and a password, and later use Google with the same address, Google takes over that
  account and the old password stops working.
- **Delete account** removes the account and its saved trips from the database.

### The server

The screens and the server are in one project. Files that end in `+api.ts` in
[src/app/api/](src/app/api/) run only on the server.

| Address                                            | What it does                                    |
| -------------------------------------------------- | ----------------------------------------------- |
| `POST /api/auth/sign-up`, `sign-in`, `sign-out`    | Start and end a session                         |
| `GET` or `DELETE /api/auth/me`                     | Who is signed in, or delete the account         |
| `/api/auth/google`, then `/callback` and `/finish` | The three steps of Google sign-in               |
| `POST /api/ask`                                    | Turns a sentence into a search. Needs a session |
| `POST /api/suggest`                                | AI picks three places. Needs a session          |
| `GET` or `POST /api/trips`                         | List saved trips, or save one                   |
| `DELETE /api/trips/:id`                            | Remove a saved trip                             |

## Where things are

```text
src/
  app/          Screens and API routes. Every file is an address.
    (auth)/     Sign in, sign up, and the return from Google
    (app)/      Home, questions, suggestions, costs, routes, saved trips
    api/        The server
  components/   The map, the sentence, buttons, sheets
  engine/       Route engine, with tests
  data/         Places and connections, each with a source
  server/       Accounts, Google, AI, database, with tests
  session/      Who is signed in, on the phone and in the browser
  saved/        The list of saved trips
  lib/          Small helpers that screens and server share
  theme.ts      Colours, sizes and timing
scripts/        Terminal commands for the engine and the Android app
docs/           The screenshots in this file
```

[PROGRESS.md](PROGRESS.md) has the plan, the decisions and the reasons behind them.

## Commands

| Command                                      | What it does                                              |
| -------------------------------------------- | --------------------------------------------------------- |
| `npm run web`                                | Starts the app in the browser                             |
| `npm start`                                  | Starts the server and shows the QR code for a phone       |
| `npm run apk`                                | Builds the Android app into `apk/`                        |
| `npm run deploy`                             | Puts the website and the server online                    |
| `npm test`                                   | Tests for the engine and the server                       |
| `npm run typecheck`, `npm run lint`          | Checks types and code style                               |
| `npm run format`                             | Formats every file                                        |
| `npm run check:data`                         | Checks every place and connection                         |
| `npm run check:final`                        | Checks the results for real trips, and prints the numbers |
| `npm run route -- delhi leh 7 1`             | Best routes in the terminal: from, to, month, people      |
| `npm run budget -- delhi 5000 3 10 mountain` | Budget search: from, budget, days, month, type of place   |

## Put it online

The app is online at **[fareway.expo.app](https://fareway.expo.app)**, on
[Expo's hosting](https://docs.expo.dev/eas/hosting/introduction/). After a change, this puts the new
version there:

```bash
npm run deploy
```

It sends the settings that the server needs, builds the website, and puts it online. The Android key
password stays on your computer.

To host your own copy:

1. Make a free account at [expo.dev](https://expo.dev/signup), and sign in with
   `npx eas-cli@latest login`.
2. In `app.json`, take out `owner` and `projectId`, and change `origin` to the address you want:
   `https://your-name.expo.app`.
3. Run `npx eas-cli@latest init`.
4. The first time, run `npm run deploy -- --dev-domain your-name`. If the address says that nothing was
   found, wait a minute.
5. For Google sign-in, add `https://your-name.expo.app/api/auth/google/callback` in the Google console.

The free plan has two limits. A request gets only 10 milliseconds of computing time, so the pages are
made in advance, the database hashes the passwords, and the phone or browser does the route search. And
after about 100 requests in a few seconds, the server answers nobody for a short while. That is enough
for a small group of people. For more, Expo has paid plans.

## How far to trust the numbers

Every price and travel time is an estimate, so check before you book.

The app covers 3 starting points, 24 destinations and 168 connections. 16 destinations are in India and
8 are in other countries. For 115 connections a web search found a page with the fare and the time. The
other 53 are our own estimates: 36 trips with your own car, worked out from the distance, and 17 where
no clear fare was found.
[DATA_TO_CHECK.md](DATA_TO_CHECK.md) lists them. In the app, each fare links to its source or says "Our
own estimate".

The daily costs for hotel, food and getting around are our own estimates for simple travel. Visa rules
are for people with an Indian passport, and they can change. Each one links to the page it is from.

## Known limits

- Tested in Chrome, and on Android 15 and 17 in an emulator. Nobody has tried it on a real phone yet,
  and the iPhone version has never been opened.
- Google sign-in was tested with a stand-in for Google, not with a real client ID.
- No "forgot password" and no check that an email is real. Both need a service that sends emails.
- Trips start in Delhi, Jaipur or Chandigarh. Trips to other countries leave from Delhi, by flight, and
  to Kathmandu also by bus.
- No departure times, and a train that runs three days a week looks as if it runs every day.

## License

MIT. See [LICENSE](LICENSE).
