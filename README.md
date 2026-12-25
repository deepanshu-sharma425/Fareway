# Raasta

Raasta plans trips in India by flight, train, bus, taxi and car. You say where you want to go, and it
compares the ways to get there by price, comfort and time. It is one code base for the web, Android
and iPhone.

|                                                                  Pick a trip                                                                   |                                                      Compare the routes                                                      |                                                        See every step                                                        |
| :--------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/home.png" width="250" alt="Home screen with a line map and the sentence: From Delhi to Leh in July for 1 person" /> | <img src="docs/screenshots/routes.png" width="250" alt="Three routes from Delhi to Leh with price, hours and the changes" /> | <img src="docs/screenshots/route.png" width="250" alt="One route in detail: each bus, its fare, and what to keep in mind" /> |

## What it does

- **Compares whole routes, not single tickets.** Delhi to Leh in July has 399 possible routes. Raasta
  shows the best three by price, by comfort, and by a mix of both.
- **Tells you the bad parts too.** A night on a bus, 29 hours by road, or a climb that is too fast for
  your body.
- **Knows the seasons.** In December it says which roads are closed or risky, and why.
- **Finds places in your budget.** Give it an amount and a number of days. It adds up travel, stay and
  food, and shows what is left.
- **Understands a sentence.** "3 days in the hills under ₹8,000" is enough. English, Hindi and Hinglish
  all work.
- **Keeps your trips.** Sign up with an email or with Google, save routes, and delete your account
  whenever you want.

## More screens

|                                                       Closed roads in winter                                                        |                                                  Places in your budget                                                   |                                                 Saved trips                                                 |
| :---------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/winter.png" width="250" alt="A list of closed and risky roads to Leh in December, each with a reason" /> | <img src="docs/screenshots/budget.png" width="250" alt="Mountain places that fit a budget of 8,000 rupees and 3 days" /> | <img src="docs/screenshots/saved.png" width="250" alt="Three saved trips, each with its route as a line" /> |

|                                              Sign in                                              |                                                    On a wide screen                                                    |
| :-----------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/sign-in.png" width="200" alt="Sign in with an email or with Google" /> | <img src="docs/screenshots/wide.png" width="560" alt="The home screen on a computer, with the map on the left half" /> |

The map is not a picture. The app draws it from its own list of places, and your route draws itself on
top. If a phone or computer is set to reduce motion, everything appears at once.

## Start it

You need [Node.js](https://nodejs.org) 22.13+, 24.3+, or 26 and newer.

```bash
npm install
cp .env.example .env.local
npm run web
```

The app opens at `http://localhost:8081`. You can create an account with any email right away, because
accounts are stored in a file on your computer. AI search and Google sign-in need one more step each.
Everything else works without them.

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

Raasta asks Google only for the name and the email, so you do not need a list of test users.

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
On a phone, use an email, or set `RAASTA_ORIGIN` to an `https` address that leads to your computer.

## Android app

```bash
npm run apk
```

This builds the app on your computer and puts it in `apk/raasta-1.0.0.apk`, a file of 23 MB. You need
[Android Studio](https://developer.android.com/studio), and you need to have opened it once. The first
build downloads the missing Android tools, which can take half an hour and about 9 GB of disk space.
After that a build takes a few minutes.

To install it, copy the file to an Android phone and open it there. Android asks once if the app you
open it with, such as Files or Chrome, may install other apps. Google Play Protect may also offer to
scan it first, because it is not from the Play Store. Raasta runs on Android 7 and newer.

|                                                                  The app opens here                                                                  |                                                                 One route                                                                  |                                                            Places in your budget                                                            |
| :--------------------------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/android-home.png" width="220" alt="Raasta on Android: the map and the sentence From Delhi to Leh in July for 1 person" /> | <img src="docs/screenshots/android-route.png" width="220" alt="Raasta on Android: a bus to Manali and a shared taxi to Leh, with fares" /> | <img src="docs/screenshots/android-budget.png" width="220" alt="Raasta on Android: places that fit a budget of 10,000 rupees and 5 days" /> |

### Connect the app to your server

The website brings its own server, and an app file can't. So without a server address, the app opens
straight on the trip planner. Routes, prices, closed roads and the budget search all work, even without
internet. Sign in, AI search and saved trips stay hidden, because they need the server. To turn them on:

1. [Put the server online](#put-it-online).
2. Give the app its address. In `app.json`, replace `"expo-router"` with this:

   ```json
   ["expo-router", { "origin": "https://your-address" }]
   ```

3. Run `npm run apk` again, and install the new file over the old app.

### Keep the signing key

The first build makes a key, `android-key.p12`, and writes its password to `.env.local`. Copy both files
to a safe place, and do not share them. Android installs an update only when it is signed with the same
key. If the key is lost, people have to remove the app before they can install a new version.

### Share it with other people

Google has started to check who made an app before a phone installs it. The check reaches every country
in 2027, also for apps that do not come from a store. A
[limited distribution account](https://developer.android.com/developer-verification/guides/limited-distribution)
is free, needs no ID, and covers up to 50 phones. Register the name `com.raasta.app` there.

## Settings

All settings live in `.env.local`. Git ignores this file, so your keys stay on your computer.

| Name                   | Needed for     | What it is                                                              |
| ---------------------- | -------------- | ----------------------------------------------------------------------- |
| `GROQ_API_KEYS`        | AI search      | One or more Groq keys, separated by commas                              |
| `GOOGLE_CLIENT_ID`     | Google sign-in | From the Google console                                                 |
| `GOOGLE_CLIENT_SECRET` | Google sign-in | From the Google console                                                 |
| `RAASTA_ORIGIN`        | Going online   | The public `https` address of the app, when it runs behind a proxy      |
| `RAASTA_DB`            | Going online   | Where to store the accounts. Without it, the app uses `.data/raasta.db` |
| `ANDROID_KEY_PASSWORD` | Android app    | Opens the signing key. `npm run apk` makes both                         |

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

### AI search

The AI has one small job: it turns your sentence into a search. Prices, hours and routes come from the
engine, and every reply on the screen is written by the app. So the AI can't invent a fare or a place.

The server shares the requests between three models on Groq: `gpt-oss-120b`, `gpt-oss-20b` and
`qwen3.8-27b`.

- Two requests in a row use a different model and a different key.
- If a model fails, is busy or gives a strange answer, the server asks another one.
- A model that reached its limit rests for as long as Groq says. A key that stopped working rests for
  an hour.

Groq counts its limits per organization and per model, not per key. Keys from one organization share
one limit, so the three models give you the extra room, and extra keys are only a backup. On the free
plan each model had 100 requests a day in December 2026, which makes about 300 searches a day.

The code is in [src/server/balancer.ts](src/server/balancer.ts) and
[src/server/askPrompt.ts](src/server/askPrompt.ts).

### Accounts

- Accounts, sessions and saved trips are in one SQLite file. Node has SQLite built in, so there is no
  database to install.
- Passwords are stored only as scrypt hashes. Session tokens are stored only as hashes too, and they
  end after 60 days.
- After 8 wrong passwords for one email, sign-in waits up to 15 minutes. AI search allows 20 sentences
  an hour per person.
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
| `GET` or `POST /api/trips`                         | List saved trips, or save one                   |
| `DELETE /api/trips/:id`                            | Remove a saved trip                             |

## Where things are

```text
src/
  app/          Screens and API routes. Every file is an address.
    (auth)/     Sign in, sign up, and the return from Google
    (app)/      Home, routes, one route, budget search, saved trips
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
| `npm test`                                   | Tests for the engine and the server                       |
| `npm run typecheck`, `npm run lint`          | Checks types and code style                               |
| `npm run format`                             | Formats every file                                        |
| `npm run check:data`                         | Checks every place and connection                         |
| `npm run check:final`                        | Checks the results for real trips, and prints the numbers |
| `npm run route -- delhi leh 7 1`             | Best routes in the terminal: from, to, month, people      |
| `npm run budget -- delhi 5000 3 10 mountain` | Budget search: from, budget, days, month, type of place   |

## Put it online

```bash
npx expo export --platform web
npx expo serve
```

The first command builds the app into `dist/`. The second one runs that build on your computer, so you
can try it first.

For a real server you need two things:

- **A host that runs Node and keeps its disk.** The accounts are in a file. Hosts without a lasting
  disk, such as Vercel or Netlify, would lose them. Set `RAASTA_DB` to a path on the disk that stays.
- **An `https` address.** Set `RAASTA_ORIGIN` to it, and add
  `https://your-address/api/auth/google/callback` in the Google console.

`npx expo serve` is meant for testing. For the real server, use one of
[Expo's adapters](https://docs.expo.dev/router/web/server-runtime/#hosting-on-third-party-services),
for example the one for Express. It does not read `.env.local`, so enter the settings at your host.

Then [connect the Android app](#connect-the-app-to-your-server) to the same address.

## How far to trust the numbers

Every price and travel time is an estimate, so check before you book.

The app covers 3 starting points, 12 destinations and 142 connections. For 93 connections a web search
found a page with the fare and the time. The other 49 are our own estimates: 36 trips with your own
car, worked out from the distance, and 13 where no clear fare was found.
[DATA_TO_CHECK.md](DATA_TO_CHECK.md) lists them. In the app, each fare links to its source or says "Our
own estimate".

## Known limits

- Tested in Chrome, and on Android 15 and 17 in an emulator. Nobody has tried it on a real phone yet,
  and the iPhone version has never been opened.
- Google sign-in was tested with a stand-in for Google, not with a real client ID.
- No "forgot password" and no check that an email is real. Both need a service that sends emails.
- Trips start in Delhi, Jaipur or Chandigarh.
- No departure times, and a train that runs three days a week looks as if it runs every day.

## License

MIT. See [LICENSE](LICENSE).
# Fareway
