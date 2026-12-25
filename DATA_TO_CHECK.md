# Data to check

Last search: 25 December 2026. Every price in the app is an estimate for the user. This list is about
where each number came from.

"checked" in the data means that a web search found a page with this fare and travel time. I read the
search summaries, not every full page, and most pages are booking sites, not official fare tables.
Before you show the app to someone, open the links for the trips you will demo.

When you confirm a number, change it in `src/data/connections.ts`, replace `estimate` with `source`
and the link, and remove the row here. Then run `npm run check:data`.

## Check these first

- **Jammu to Srinagar Vande Bharat.** Your notes say ₹450 to ₹715 for a chair car. The pages I found
  give ₹665 to ₹880, so the app uses that. Check on IRCTC.
- **Delhi to Leh HRTC bus.** Your notes mention a night stop in Keylong. The timetable I found leaves
  Delhi at 12:10 pm, reaches Keylong at 5:30 am and Leh at 7 pm, so the app adds no hotel night.
- **Srinagar to Leh flight.** It was not in your notes. Air India sells it, and it changes the results
  for Leh, so check that it runs in the month you demo.
- **Delhi to Srinagar flight in June.** The app uses ₹4,300 to ₹8,200. One page showed about ₹21,000
  in the June peak.
- **Delhi to Jaisalmer flight.** I could not confirm which months it runs. The app says all year.
- **Trains that do not run every day.** Jaipur to Udaipur Vande Bharat (about 3 days a week),
  Chandigarh to Varanasi (about 2 days a week) and Jammu to Srinagar Vande Bharat (6 days a week).
  The app does not know about running days yet.
- **Delhi to Varanasi sleeper class.** The lowest fare is ₹400. The upper ₹495 came from a page that
  does not clearly say which class it is.

## Connections with an estimate

| Trip                     | By                       | Price in the app           | Hours | Why it is an estimate                                                                           |
| ------------------------ | ------------------------ | -------------------------- | ----- | ----------------------------------------------------------------------------------------------- |
| Jammu to Srinagar        | Shared taxi              | ₹950 to ₹1200              | 6.5   | The ₹800 to ₹1,000 seat fare from before the 18% rise of April 2026, plus 18%                   |
| Delhi to Chandigarh      | Sleeper class train      | ₹180 to ₹240               | 5     | The Netaji Express (12311) stops here at about 1:35 am, but only its Delhi-Kalka fare was found |
| Jaipur to Chandigarh     | AC chair car train       | ₹1200 to ₹1600             | 8     | Vande Bharat 20977 takes about 7 hours, but no Jaipur-Chandigarh fare was found                 |
| Delhi to Kalka           | AC chair car train       | ₹700 to ₹900               | 5     | The Kalka Shatabdi takes 4 hours, but no rupee fare was found                                   |
| Chandigarh to Kalka      | Local train              | ₹50 to ₹100                | 1.5   | The ride takes about 40 minutes, but no current rupee fare was found                            |
| Pathankot to Dharamshala | Private taxi             | ₹3300 to ₹4000 per vehicle | 2.5   | The Rome2Rio taxi fare from Bhagsu, which is next to Dharamshala                                |
| Delhi to Rishikesh       | Sleeper class train      | ₹200 to ₹300               | 8.5   | Rome2Rio shows ₹200 to ₹1,600 for all classes, without a separate sleeper fare                  |
| Haridwar to Rishikesh    | Shared auto or local bus | ₹40 to ₹100                | 1.5   | Traveller posts and booking sites disagree, from ₹30 to ₹100                                    |
| Chandigarh to Haridwar   | Ordinary bus             | ₹300 to ₹500               | 5.5   | No fare was found, so this follows the Chandigarh-Rishikesh bus                                 |
| Delhi to Dehradun        | AC chair car train       | ₹1065                      | 6     | The Vande Bharat fare from its 2023 launch, because no newer fare was found                     |
| Chandigarh to Dehradun   | AC bus                   | ₹540 to ₹800               | 6.5   | AbhiBus shows a starting fare of ₹540, but no upper fare was found                              |
| Dehradun to Mussoorie    | Local bus                | ₹80 to ₹150                | 2     | No state bus fare was found                                                                     |
| Dehradun to Mussoorie    | Shared taxi              | ₹300 to ₹500               | 2     | The shared taxi fare from Dehradun airport                                                      |

## Own car

All 36 car trips are estimates: rounded road distance x ₹9 to ₹13 per km for fuel, tolls and parking.
Check the distance and hours on a map, and the rate against your own car.

## Other estimates

- Daily costs (stay, food, local travel) for every place in `src/data/places.ts`.
- Time added to the ticket time to get door to door: 4 hours for a flight, 1 for a train, half an hour
  for a bus.
- The hotel price for a night on the way, ₹800 to ₹1,500, in `src/engine/config.ts`.
- `minDays`, `bestMonths`, and the rounded coordinates and heights of each place.
