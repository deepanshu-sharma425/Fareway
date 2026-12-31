# Fareway

Fareway plans trips from India by flight, train, bus, taxi and car. It asks where you are, how much time
and money you have, who goes with you and what you like. Then it suggests three places, with the reasons,
the whole cost and the best way to get there. It is one code base for the web, Android and iPhone.

**Try it: [fareway.expo.app](https://fareway.expo.app)**, or
**[download the Android app](https://github.com/deepanshu-sharma425/Fareway/releases/latest)**

|                                                                                                        Say where you are                                                                                                        |                                                                 Answer eight short questions                                                                 |                                                                                        Get three places                                                                                         |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/home.webp" width="250" alt="The first page: a photo of a place that is good this month, the question Where are you now?, a search, the location button, big cities, and three tabs at the bottom" /> | <img src="docs/screenshots/question.webp" width="250" alt="Question 5 of 9: What do you like? Photos to choose from, such as mountains, beaches and snow" /> | <img src="docs/screenshots/picks.webp" width="250" alt="The best trip picked by AI, with a photo, the price, the hours, the money left and a reason. All answers are small buttons above it" /> |

|                                                                               See what it costs                                                                               |                                                                           Compare the routes                                                                           |                                                        See every step                                                         |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/costs.webp" width="250" alt="A trip to Goa: photos to swipe, the hours, the days there, the weather, the budget as a bar, and a button to book" /> | <img src="docs/screenshots/routes.webp" width="250" alt="Delhi to Leh in July: a photo, the month and the people as small buttons, and routes with price and hours" /> | <img src="docs/screenshots/route.webp" width="250" alt="One route in detail: each bus, its fare, and what to keep in mind" /> |

|                                                                      Change any of your answers                                                                      |                                                                                 See why it fits you                                                                                  |                                                                           Pick the hotel                                                                            |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/change.webp" width="250" alt="The kind of hotel, opened from the row of answers above the suggestions: budget, mid-range or expensive" /> | <img src="docs/screenshots/why.webp" width="250" alt="Reasons for Manali in January, each with a drawing and a bar: your wishes, the weather, the time, two people and the money" /> | <img src="docs/screenshots/hotel.webp" width="250" alt="The cost for each person with an expensive hotel: travel, hotel, food and getting around, and the total" /> |

|                                                                               Get a plan for each day                                                                               |                                                                Let your friends vote                                                                |                                     Read it in Hindi                                      |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/days.webp" width="250" alt="A plan for each day in Goa on one line, with the date, rough times and what to see in the morning, afternoon and evening" /> | <img src="docs/screenshots/vote.webp" width="250" alt="A page that friends open with a link. It shows which place is ahead and who voted for it" /> | <img src="docs/screenshots/hindi.webp" width="250" alt="The three best trips in Hindi" /> |

## How a trip starts

1. **Where are you now?** The first page asks only this. Tap one of 20 big cities, use your location, or
   type any place. The app knows 3,643 cities and towns. If it does not know yours, such as a village,
   or if you made a spelling mistake, AI finds a city close to it. The app remembers your city.
2. **Eight short questions.** How many days you have, the month, who goes, what you like (as many as you
   want), India or another country, the kind of hotel, and how much each person can spend. The budget
   page shows how many places fit each amount. At the end you can add a wish in your own words, such
   as "tigers, no flights, not Goa".
3. **Three suggestions.** The best match, a good one that costs less, and a good one that fewer people
   know. Your answers stand above them in one row. Tap one to change it, or ask for something cheaper,
   closer, warmer or cooler.
4. **Costs.** Travel, hotel, food, getting around and visa, for each person and for the group. The page
   also says why the place fits you, and what to think about first. Switch between a budget, a
   mid-range and an expensive hotel, and every price changes with it.
5. **A plan for each day.** What to see in the morning, afternoon and evening, with rough times for the
   way there and back. Pick the day you start, and the plan leaves out what is closed on that day. The
   links to Google Flights and Booking.com then open with your dates.
6. **Another way to get there.** Pick the train instead of the flight, and the app tells you how many
   hours longer it takes and how much time you have left there. Then you change the transport, or add
   days. Both buttons show the new price.

If you know where you want to go, or only want to look around, open **Explore**. It has all places by kind,
and first the ones that are good this month. Tap a photo to see the ways to get there.

## What it does

- **Compares whole routes, not single tickets.** Delhi to Leh in July has 399 possible routes. Fareway
  shows the best three by price, by comfort, and by a mix of both.
- **Tells you the bad parts too.** A night on a bus, 29 hours by road, or a climb that is too fast for
  your body.
- **Knows the seasons.** In December it says which roads are closed or risky, and why. For each place it
  knows the usual heat, cold and rain of every month, and when it is closed.
- **Thinks of who goes.** No long climb for older parents, no high mountain for small children.
- **Shows you the place.** Photos of all 106 places to swipe through, and three things to see in each.
- **Knows when it gets full.** Small bars show how many people go there in each month, and the app names
  a good month with fewer people. It also tells you when a big holiday is close to your trip.
- **Helps a group to choose.** Send a link, and everyone votes for one of your three trips. Friends need
  no account.
- **Speaks Hindi.** The whole app is in English and Hindi. The first time it follows the language of your
  phone. Change it in the settings, behind the circle on the first page. Before you sign in, the switch
  is at the top of the page.
- **Finds places in your budget.** Give it an amount and a number of days. It adds up travel, stay,
  food and visa, and shows what is left. When a day or a little more money would open a better place, it
  says so.
- **Understands a sentence.** "3 days in the hills under ₹8,000" is enough. English, Hindi and Hinglish
  all work.
- **Leads you to the tickets.** Fareway sells nothing. It opens Google Flights, IRCTC, redBus or Google
  Hotels, where you check the price and book.
- **Keeps your trips.** Sign up with an email or with Google, save routes, and delete your account
  whenever you want. If you forget your password, you get a code by email.
- **Reminds you.** Pick the day you start, under **Saved**. Your phone tells you 30 days before that it is
  time to book, and once more the day before you go. Only in the app, not on the website.
- **Always one tap from the start.** The bar at the top stays while you scroll. The house next to the back
  arrow closes everything, also after nine questions.

## More screens

|                                                                 Pick a place by its photo                                                                 |                                                   Places in your budget                                                   |                                                        Closed roads in winter                                                        |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/places.webp" width="250" alt="Explore: rows of photos, first the places that are at their best in December, then mountains" /> | <img src="docs/screenshots/budget.webp" width="250" alt="Mountain places that fit a budget of 8,000 rupees and 3 days" /> | <img src="docs/screenshots/winter.webp" width="250" alt="A list of closed and risky roads to Leh in December, each with a reason" /> |

|                                                               Saved trips                                                               |                                                      Sign in                                                      |                                                                      On a wide screen                                                                       |
| :-------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/saved.webp" width="200" alt="Saved trips as photo cards, one with the days that are left until it starts" /> | <img src="docs/screenshots/sign-in.webp" width="200" alt="Sign in with an email or with Google, below a photo" /> | <img src="docs/screenshots/wide.webp" width="460" alt="A trip to Udaipur on a computer: three photos, the facts of the trip, and the price next to them" /> |

The look comes from the green signs over Indian highways, and each day the first page shows another place
that is good in this month. If a phone or computer is set to reduce motion,
everything appears at once.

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

Only the owner of a Google account can create the key for this. It takes a few minutes and costs nothing.

```bash
npm run google
```

This opens the right page at Google and shows you what to choose there. When you have downloaded the file
that Google gives you, the command checks it, saves the two values in `.env.local`, and puts the app
online again. After that, the sign-in page shows **Continue with Google**.

If Google shows `redirect_uri_mismatch`, an address in the Google console is different from the one in
your browser. The console needs both of these, exactly as they are here:

```text
https://fareway.expo.app/api/auth/google/callback
http://localhost:8081/api/auth/google/callback
```

Fareway asks Google only for the name and the email. A new Google project only lets in the test users that
you add. To let in everyone, add the addresses of your `/about` and `/privacy` pages under **Branding** in
the Google console, and then press **Publish app** under **Audience**. Google shows the name and the logo of
your app only after **Verify branding** there. For that, first prove in
[Search Console](https://search.google.com/search-console) that the site is yours, and put the file that you
get in `public/`.

### Turn on emails for a forgotten password

The code for a new password comes by email, through [Brevo](https://www.brevo.com). The free plan sends
300 emails a day.

1. Make a free account at [brevo.com](https://www.brevo.com).
2. Under [Senders](https://app.brevo.com/senders), add the address that the emails come from, and confirm it.
3. Create a key under [API keys](https://app.brevo.com/settings/keys/api). On the same page, turn off
   **Block unknown IP addresses**, because the address of the server changes.
4. Run this. It asks for the key and the address, sends you a test email, and puts the app online again:

```bash
npm run brevo
```

Without a key, the sign-in page does not show **Forgot password?**. While you work on the app, the code
is printed in the terminal of `npm run web`.

### Turn on flight prices

Optional. With a free token from Travelpayouts, a trip by flight also shows the lowest price that somebody
found lately for those days. Without it, the app shows only its own estimates.

1. Sign up at [Travelpayouts](https://www.travelpayouts.com) and join its Aviasales program.
2. Copy the token from **Profile**, **API token**.
   [Their help page](https://support.travelpayouts.com/hc/en-us/articles/13024069738386-Where-to-find-API-token)
   shows where it is.
3. Put it in `.env.local`, after `TRAVELPAYOUTS_TOKEN=`, and run `npm run deploy`.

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

1. On your phone, open the
   [newest release](https://github.com/deepanshu-sharma425/Fareway/releases/latest) and tap the file
   that ends in `.apk`.
2. Open the file. Android asks once if your browser may install other apps. Google Play Protect may also
   offer to scan it first, because it is not from the Play Store.

Fareway runs on Android 7 and newer, and the file has 47 MB. A new version installs over the old one and
keeps your account and trips.

You only do this once. From version 2.2.0 on, the app tells you on the first page when there is something
new. Most updates are already on your phone by then and only need a tap on "Restart now". If one needs a
new file, the button downloads it.

### Build it yourself

```bash
npm run apk
```

This builds the app on your computer and puts it in `apk/fareway-2.3.1.apk`. You need
[Android Studio](https://developer.android.com/studio), and you need to have opened it once. The first
build downloads the missing Android tools, which can take half an hour and about 9 GB of disk space.
After that a build takes a few minutes.

To install it, copy the file to an Android phone and open it there. If that phone
already has the downloaded app, remove it first, because your build has its own signing key.

|                                                                                                   The app opens here                                                                                                   |                                                                                   What a trip costs                                                                                    |                                                            The ways to get there                                                            |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/android-home.webp" width="220" alt="Fareway on Android: a photo of a place that is good this month, the question Where are you now?, a search, big cities, and three tabs at the bottom" /> | <img src="docs/screenshots/android-trip.webp" width="220" alt="Fareway on Android: Goa for 6 days in January, with photos, the hours, the weather, the budget and a button to book" /> | <img src="docs/screenshots/android-routes.webp" width="220" alt="Fareway on Android: the routes from Mumbai to Goa with price and hours" /> |

### The address of the server

The website brings its own server, and an app file can't. So `app.json` names the address, and the app
asks that server for sign-in, AI and saved trips:

```json
["expo-router", { "origin": "https://fareway.expo.app", "apiRoutes": true }]
```

If you [host your own copy](#put-it-online), change the address there, run `npm run apk` again, and
install the new file over the old app.

You can also take out `"origin"`. Then the app opens on the first question, without sign-in. Routes,
prices, photos, closed roads, the budget search and all the questions work, even without internet.
Without AI the app picks the three places itself, and it knows only the 3,643 cities and towns in its
list.

### Keep the signing key

The first build makes a key, `android-key.p12`, and writes its password to `.env.local`. Copy both files
to a safe place, and do not share them. Android installs an update only when it is signed with the same
key. If the key is lost, people have to remove the app before they can install a new version.

### Send an update to the app

```bash
npm run deploy
```

This puts the website and the server online, and then sends the new version to every Android app. People
need no new file: the app loads the update when it opens, and shows a message that it is ready. If someone
taps "Later", they get it the next time they open the app. `npm run update` does only the part for the
app.

If the internet is slow and the upload stops, run the command again. Until it is done, the old version stays
online.

Some changes do not fit into an update: a new package with native code, a new Expo version, the icon or
the name of the app, and most settings in `app.json`. The command notices that, sends nothing to the apps,
and tells you to make a new file.

### Publish a new file

Only for the changes above.

1. In `app.json`, raise `version`, and raise `versionCode` by 1. Android installs only a file with the same
   or a higher `versionCode`.
2. Run `npm run apk`, and try the file on a phone.
3. Push your code. Then make a
   [new release](https://github.com/deepanshu-sharma425/Fareway/releases/new) on GitHub: type a tag such
   as `v2.4.0`, write what is new, attach the file and publish it.

The app looks for a new release when it opens, and offers people the file. The number in the tag has to
be the `version` from `app.json`.

After an update, the file of the release is still the old one. New people get the update a moment after the
first start. To give them the new version at once, run `npm run apk` without a new `version`, and replace
the file in the release.

The download link at the top of this page always leads to the newest release. Do not add the file to the
code, because Git keeps every version of it for ever.

### Share it with other people

Google has started to check who made an app before a phone installs it. The check reaches every country
in 2027, also for apps that do not come from a store. A
[limited distribution account](https://developer.android.com/developer-verification/guides/limited-distribution)
is free, needs no ID, and covers up to 50 phones. Register the name `com.fareway.trips` there.

## Settings

All settings live in `.env.local`. Git ignores this file, so your keys stay on your computer.

| Name                   | Needed for          | What it is                                                            |
| ---------------------- | ------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`         | Accounts            | The Neon connection string, with its password                         |
| `GROQ_API_KEYS`        | AI search           | One or more Groq keys, separated by commas                            |
| `GOOGLE_CLIENT_ID`     | Google sign-in      | From the Google console                                               |
| `GOOGLE_CLIENT_SECRET` | Google sign-in      | From the Google console                                               |
| `BREVO_API_KEY`        | Forgotten passwords | From Brevo. `npm run brevo` asks for it                               |
| `BREVO_SENDER`         | Forgotten passwords | The confirmed address that the emails come from                       |
| `TRAVELPAYOUTS_TOKEN`  | Flight prices       | Optional, from Travelpayouts                                          |
| `APP_ORIGIN`           | Your own proxy      | The public `https` address. `npm run deploy` takes it from `app.json` |
| `ANDROID_KEY_PASSWORD` | Android app         | Opens the signing key. `npm run apk` makes both                       |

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

### Finding the best match

Many places fit a budget, so each one gets a score from 0 to 100.

| What counts      | How                                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| What you like    | Each place has 0 to 3 points for each like. A place with both of your likes beats one with one |
| The weather      | The usual heat, cold and rain of your month. Snow counts only in the months with snow          |
| The way and time | How much of the holiday you travel, and if the days there are enough, or too many              |
| Who goes         | Short walks and a short way for parents and children, for example                              |
| The money        | A trip that takes the last rupee gets a little less                                            |
| Your own words   | "Tigers", "not too hot", "like Goa", "no flights", or the name of a place or a state           |

Heavy rain or a very long way pulls the whole score down, however nice the beach is. The first
suggestion has the best score. The second must cost at least a fifth less, the third is less known, and
a place that is almost the same as one above it loses points. The page **See all places that fit** has
the rest.

The code is in [src/engine/match.ts](src/engine/match.ts), [src/engine/pick.ts](src/engine/pick.ts) and
[src/lib/wish.ts](src/lib/wish.ts), and the numbers are in [src/engine/config.ts](src/engine/config.ts).

### What the AI does

The AI has three small jobs. Prices, hours and routes always come from the engine.

- **It finds the place you typed**, when the app does not know the name. The AI says where the place is.
  The server believes it only when the position, the state and the nearest big city fit together. Then
  the trip starts from a city close by, and you see both names before you go on.
- **It turns your sentence into a search.** The app checks every field and writes the reply itself.
- **It picks three places from the 12 best matches**, and gives a short reason for each. It can't name a
  place that is not in the list. A reason with a number, a price, a promise of safety, or a name that
  the app does not know about this place is not shown, and the app's own reason takes its spot. If the AI does not answer in a few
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
[src/server/placePrompt.ts](src/server/placePrompt.ts),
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
- A forgotten password is replaced with a code of 6 digits from an email. It works for 15 minutes, and
  the server keeps only its hash. The page says the same for an address without an account, so nobody can
  find out who has one. A new password ends every old session.
- **Delete account** removes the account and its saved trips from the database.

### The server

The screens and the server are in one project. Files that end in `+api.ts` in
[src/app/api/](src/app/api/) run only on the server.

| Address                                            | What it does                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| `POST /api/auth/sign-up`, `sign-in`, `sign-out`    | Start and end a session                                          |
| `GET` or `DELETE /api/auth/me`                     | Who is signed in, or delete the account                          |
| `/api/auth/google`, then `/callback` and `/finish` | The three steps of Google sign-in                                |
| `POST /api/place`                                  | Finds a typed place with AI. Needs a session                     |
| `POST /api/ask`                                    | Turns a sentence into a search. Needs a session                  |
| `POST /api/suggest`                                | AI picks three of 12 matches. Needs a session                    |
| `POST /api/auth/forgot`, `reset`                   | Send a code by email, and take a new password                    |
| `POST /api/groups`, `/api/groups/:id`              | Start a vote on trips, read it, or vote. Friends need no session |
| `GET /api/fares`                                   | The lowest flight price that somebody found lately               |
| `GET /api/near`                                    | The rough position of an internet connection                     |
| `GET` or `POST /api/trips`                         | List saved trips, or save one                                    |
| `DELETE /api/trips/:id`                            | Remove a saved trip                                              |

## Where things are

```text
src/
  app/          Screens and API routes. Every file is an address.
    (auth)/     Sign in, sign up, and the return from Google
    (app)/      The first question and the others, suggestions, costs, routes, saved trips
    api/        The server
  components/   Photos, icons, tabs, tiles, buttons, sheets
  engine/       Route engine, with tests
  data/         Cities, places, connections and photos, each with a source
  server/       Accounts, Google, AI, database, with tests
  session/      Who is signed in, on the phone and in the browser
  saved/        The list of saved trips
  reminders/    Messages on the phone before a trip starts
  i18n/         The Hindi texts. The English ones stand in the code
  lib/          Small helpers that screens and server share
  theme.ts      Colours, sizes and timing
scripts/        Terminal commands for the data, the engine, the Android app and the hosting
assets/photos/  The photos of the places
docs/           Screenshots, the demo script, the comparison with other apps, and the closing days
```

[PROGRESS.md](PROGRESS.md) has the plan, the decisions and the reasons behind them.
[docs/travel-app-comparison.md](docs/travel-app-comparison.md) compares Fareway with other trip apps.
[docs/demo.md](docs/demo.md) is a script for showing the app to someone in three minutes.

## Commands

| Command                                      | What it does                                                       |
| -------------------------------------------- | ------------------------------------------------------------------ |
| `npm run web`                                | Starts the app in the browser                                      |
| `npm start`                                  | Starts the server and shows the QR code for a phone                |
| `npm run apk`                                | Builds the Android app into `apk/`                                 |
| `npm run deploy`                             | Puts the website and the server online, and updates the apps       |
| `npm run update`                             | Only sends the new version to the Android apps                     |
| `npm run google`                             | Switches on Google sign-in                                         |
| `npm run brevo`                              | Switches on emails for a forgotten password                        |
| `npm test`                                   | Tests for the engine and the server                                |
| `npm run typecheck`, `npm run lint`          | Checks types and code style                                        |
| `npm run format`                             | Formats every file                                                 |
| `npm run check:data`                         | Checks every place and connection                                  |
| `npm run check:data -- all`                  | Also plans trips from all 3,643 cities                             |
| `npm run photos`                             | Downloads the photos again, from the list in `scripts/photos.json` |
| `npm run check:final`                        | Checks the results for real trips, and prints the numbers          |
| `npm run route -- delhi leh 7 1`             | Best routes in the terminal: from, to, month, people               |
| `npm run budget -- delhi 5000 3 10 mountain` | Best matches: from, budget, days, month, likes, hotel, who goes    |

After every push, GitHub runs the tests and checks by itself and shows the
[results](https://github.com/deepanshu-sharma425/Fareway/actions). They need no keys.

## Put it online

The app is online at **[fareway.expo.app](https://fareway.expo.app)**, on
[Expo's hosting](https://docs.expo.dev/eas/hosting/introduction/). After a change, this puts the new
version there, and into the [Android apps](#send-an-update-to-the-app):

```bash
npm run deploy
```

It sends the settings that the server needs, builds the website, and puts it online. The Android key
password stays on your computer.

To host your own copy:

1. Make a free account at [expo.dev](https://expo.dev/signup), and sign in with
   `npx eas-cli@latest login`.
2. In `app.json`, take out `owner`, `projectId` and the `url` under `updates`, and change `origin` to the
   address you want: `https://your-name.expo.app`.
3. Run `npx eas-cli@latest init`, and then `npx eas-cli@latest update:configure`. Without it, your app would
   get the updates of this one. In `src/lib/newApp.ts`, put the address of your own releases.
4. The first time, run `npm run deploy -- --dev-domain your-name`. If the address says that nothing was
   found, wait a minute.
5. For Google sign-in, run `npm run google`. It uses the address from `app.json`.

The free plan has three limits. It sends updates to at most 1,000 Android phones a month. A request to
the server gets only 10 milliseconds of computing time, so the pages are made in advance, the database
hashes the passwords, and the phone or browser does the route search. And after about 100 requests in a
few seconds, the server answers nobody for a short while. That is enough for a small group of people. For
more, Expo has paid plans.

## How far to trust the numbers

Every price and travel time is an estimate, so check before you book.

Trips start in 3,643 cities and towns, and go to 106 places: 90 in India and 16 in other countries.

- **Checked fares.** For 122 connections a web search found a page with the fare and the time. Most of them
  start in Delhi, Jaipur or Chandigarh, or are the last part of the way to a place in the hills.
- **All other fares are our own estimates.** The app works them out from the distance, and from how far the
  closest airport and railway station are. The app says so on every page that uses them.
  [DATA_TO_CHECK.md](DATA_TO_CHECK.md) says how, and what to check first.

Each fare links to its source or says "Our own estimate".

The costs for hotels, food and getting around are our own estimates too, and so are the points for each
like, and the bars for how full a month is. The weather is the average of many years, so your week can be different. Visa rules
are for people with an Indian passport, and they can change. Each one links to the page it is from.

## Known limits

- Tested in Chrome, and on Android 15 and 17 in an emulator. Nobody has tried it on a real phone yet,
  and the iPhone version has never been opened.
- Reminders come in the morning, but not at an exact minute. Some phones hold them back to save battery.
- The links for tickets open the start page of IRCTC and redBus. You type the cities there again.
- Nobody checks that an email is real when you sign up.
- The code for a new password comes from an address that ends in `brevosend.com`, because Fareway has no
  domain of its own. Look in the spam folder if you do not see it.
- The Hindi texts were written by an AI, and nobody who speaks Hindi at home has read them yet. Small
  towns, the reasons that the AI writes and the names of the photos stay in English.
- The day plan has rough times. No departure times, and a train that runs three days a week looks as if it runs every day.

## Sources and license

- Cities: [GeoNames](https://www.geonames.org/), CC BY 4.0. Airports:
  [OurAirports](https://ourairports.com/data/), public domain. Railway stations:
  [DataMeet](https://github.com/datameet/railways).
- Weather: [India Meteorological Department](https://mausam.imd.gov.in/) and other weather services, as
  listed on Wikipedia, CC BY-SA 4.0. Road distances: [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Photos: Wikimedia Commons. The page **Photos and data** in the app names every photographer and licence.
- Icons: the shapes are from [Lucide](https://lucide.dev), ISC license.

The code is under the MIT license. See [LICENSE](LICENSE).
