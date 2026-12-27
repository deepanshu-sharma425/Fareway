# Data to check

Last search: 27 December 2026. Every price in the app is an estimate for the user. This list is about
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
  The app does not know about running days yet. The Rajdhani from Delhi to Goa runs only on Friday and
  Saturday.
- **Entry rules for other countries.** They are for Indian passports, as found on 27 December 2026, and
  they change often. Thailand went back to 30 days only in September 2026, and **Malaysia needs an e-visa
  from 1 January 2027**. Most pages are travel blogs, so check the embassy page before you rely on one.
  The links are in `src/data/places/abroad.ts`.
- **Places that close.** Kaziranga, Gir, Ranthambore, Kanha, Corbett and the Sundarbans close in the rains,
  and Badrinath, Kedarnath and Tungnath in winter. The app has whole months, but the real dates move by
  a week or two each year.
- **Things that were closed in December 2026.** The ropeway from Joshimath to Auli has not run since
  January 2023, and the road from Manali to Kaza is closed until about June.
- **E-pass for Ooty and Kodaikanal.** I found only one travel site that says it is still needed in 2026.
- **Dubai.** Flights stopped for some time in 2026 because of the conflict in the region. They run again,
  and the Indian foreign ministry has no warning for the UAE, but look again before you go.
- **Flights to other countries.** The fares are the usual lowest ones on Air India's route pages.
  Holidays cost much more.
- **Delhi to Varanasi sleeper class.** The lowest fare is ₹400. The upper ₹495 came from a page that
  does not clearly say which class it is.

## Connections with an estimate

| Trip                          | By                       | Price in the app           | Hours | Why it is an estimate                                                                           |
| ----------------------------- | ------------------------ | -------------------------- | ----- | ----------------------------------------------------------------------------------------------- |
| Jammu to Srinagar             | Shared taxi              | ₹950 to ₹1200              | 6.5   | The ₹800 to ₹1,000 seat fare from before the 18% rise of April 2026, plus 18%                   |
| Delhi to Chandigarh           | Sleeper class train      | ₹180 to ₹240               | 5     | The Netaji Express (12311) stops here at about 1:35 am, but only its Delhi-Kalka fare was found |
| Jaipur to Chandigarh          | AC chair car train       | ₹1200 to ₹1600             | 8     | Vande Bharat 20977 takes about 7 hours, but no Jaipur-Chandigarh fare was found                 |
| Delhi to Kalka                | AC chair car train       | ₹700 to ₹900               | 5     | The Kalka Shatabdi takes 4 hours, but no rupee fare was found                                   |
| Chandigarh to Kalka           | Local train              | ₹50 to ₹100                | 1.5   | The ride takes about 40 minutes, but no current rupee fare was found                            |
| Pathankot to Dharamshala      | Private taxi             | ₹3300 to ₹4000 per vehicle | 2.5   | The Rome2Rio taxi fare from Bhagsu, which is next to Dharamshala                                |
| Delhi to Rishikesh            | Sleeper class train      | ₹200 to ₹300               | 8.5   | Rome2Rio shows ₹200 to ₹1,600 for all classes, without a separate sleeper fare                  |
| Haridwar to Rishikesh         | Shared auto or local bus | ₹40 to ₹100                | 1.5   | Traveller posts and booking sites disagree, from ₹30 to ₹100                                    |
| Chandigarh to Haridwar        | Ordinary bus             | ₹300 to ₹500               | 5.5   | No fare was found, so this follows the Chandigarh-Rishikesh bus                                 |
| Delhi to Dehradun             | AC chair car train       | ₹1065                      | 6     | The Vande Bharat fare from its 2023 launch, because no newer fare was found                     |
| Chandigarh to Dehradun        | AC bus                   | ₹540 to ₹800               | 6.5   | AbhiBus shows a starting fare of ₹540, but no upper fare was found                              |
| Dehradun to Mussoorie         | Local bus                | ₹80 to ₹150                | 2     | No state bus fare was found                                                                     |
| Dehradun to Mussoorie         | Shared taxi              | ₹300 to ₹500               | 2     | The shared taxi fare from Dehradun airport                                                      |
| Bhubaneswar to Puri           | Local bus                | ₹90 to ₹150                | 2.5   | AbhiBus shows a starting fare of ₹86, but no upper fare was found                               |
| Delhi to Varkala              | 3AC sleeper train        | ₹2380 to ₹2600             | 49    | RailMitra shows ₹2,380 from an older fare table, and no newer fare was found                    |
| Thiruvananthapuram to Varkala | Express train            | ₹120 to ₹300               | 2     | Rome2Rio shows ₹120 to ₹950 for all classes, and this leaves out the AC classes                 |
| Thiruvananthapuram to Varkala | Private taxi             | ₹1000 to ₹1500 per vehicle | 1.5   | Rome2Rio shows ₹800 to ₹1,000 from the city, and airport taxis ask for more                     |

## The new places

On 27 December 2026 the app grew from 24 to 106 places. These numbers are all our own estimates:

- **The last part of the way**, from the nearest station or airport, in `src/data/lastMile.ts`. The
  distances are from OpenStreetMap. The fares are the usual rate for a bus, a shared taxi or a private
  taxi, times the distance.
- **All fares from cities without checked fares**, in `src/data/estimates.ts`. The formulas follow the
  checked fares.
- **Flights to the 8 new places abroad**, from the lowest fares on the pages of airlines and
  flight sites.

## Own car

All car trips are estimates: rounded road distance x ₹9 to ₹13 per km for fuel, tolls and parking. Check
the distance and hours on a map, and the rate against your own car.

## Other estimates

- Daily costs (stay, food, local travel) for every place in `src/data/places/`.
- The price of a mid-range and an expensive room. Two people share it, and one person pays it alone.
- The points from 0 to 3 for what a place has, such as beaches or food. I gave them after reading about
  each place. Nobody measured them.
- "Less known" means that few people read the page of the place on Wikipedia.
- Time added to the ticket time to get door to door: 4 hours for a flight, 5 for a flight to another
  country, 1 for a train, half an hour for a bus.
- The hotel price for a night on the way, ₹800 to ₹1,500, in `src/engine/config.ts`.
- `days`, `bestMonths`, and the rounded coordinates and heights of each place.

## Pages behind the daily costs

The daily costs of the newer places follow these travel guides. They are for simple hotels and local
food, and I rounded them. For the 82 places added on 27 December 2026 I compared them with these.

| Place           | Page                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------- |
| Goa             | https://trekgo.in/blog/how-to-travel-goa-on-a-budget                                     |
| Puri            | https://notify.india-guide.in/plan-a-trip/puri                                           |
| Varkala         | https://www.travelfika.com/tourism/varkala/varkala-trip-cost                             |
| Port Blair      | https://www.go2andaman.com/andaman-travel-budget-guide/                                  |
| Kathmandu       | https://www.bajajfinservmarkets.in/personal-loan/travel-loan/nepal-trip-cost-from-india  |
| Phuket, Bangkok | https://www.travelxp.com/en/blogs/holidays/how-much-does-a-thailand-trip-cost-from-india |
| Bali            | https://pickyourtrail.com/blog/is-bali-expensive-for-indans                              |
| Colombo         | https://www.hostelz.com/en/backpacker-budget/sri-lanka                                   |
| Hanoi           | https://vinpearl.com/en/vietnam-trip-cost-from-india                                     |
| Dubai           | https://www.zurichkotak.com/knowledge-center/travel-insurance/dubai-trip-cost-from-india |
| Almaty          | https://allblogs.in/post/almaty-summer-travel-guide-for-indians                          |

## Where the weather is from

The numbers are from the climate tables on Wikipedia. Not every place has a weather station. Then the app
uses the closest one, and makes it warmer or colder by 6.5 degrees for each
1,000 m of height.

| Place         | Table on Wikipedia       | Years     | Changed by |
| ------------- | ------------------------ | --------- | ---------- |
| manali        | Manali, Himachal Pradesh | 1991–2020 |            |
| shimla        | Shimla                   | 1991–2020 |            |
| dharamshala   | Dharamshala              | 1991–2020 |            |
| dalhousie     | Dalhousie, India         | 1961–1990 |            |
| kasauli       | Solan                    | 1991–2020 | −1.9°      |
| kasol         | Kasol                    |           |            |
| bir           | Palampur                 |           | −1.7°      |
| tirthan       | Bhuntar                  | 1991–2020 | −2.7°      |
| spiti         | Leh                      | 1951–2020 | −1°        |
| leh           | Leh                      | 1951–2020 |            |
| srinagar      | Srinagar                 | 1991–2020 |            |
| gulmarg       | Gulmarg                  | 1991–2020 |            |
| pahalgam      | Pahalgam                 | 1991–2020 |            |
| katra         | Katra, Jammu and Kashmir | 1991–2020 |            |
| rishikesh     | Rishikesh                |           |            |
| haridwar      | Haridwar                 |           |            |
| mussoorie     | Mussoorie                | 1971–2000 |            |
| nainital      | Nainital                 | 1961–1979 |            |
| corbett       | Pantnagar                | 1991–2020 |            |
| auli          | Joshimath                | 1971–2000 | −6°        |
| chopta        | Gopeshwar                |           | −7.3°      |
| munsiyari     | Pithoragarh              |           | −3.7°      |
| kedarnath     | Kedarnath                |           |            |
| badrinath     | Badrinath                |           |            |
| delhi         | New Delhi                | 1971–2020 |            |
| amritsar      | Amritsar                 | 1991–2020 |            |
| varanasi      | Varanasi                 | 1991–2020 |            |
| agra          | Agra                     | 1991–2020 |            |
| mathura       | Mathura                  | 1981–2010 |            |
| ayodhya       | Ayodhya                  |           |            |
| lucknow       | Lucknow                  | 1991–2020 |            |
| jaipur        | Jaipur                   | 1991–2020 |            |
| udaipur       | Udaipur                  | 1991–2020 |            |
| jodhpur       | Jodhpur                  | 1991–2020 |            |
| jaisalmer     | Jaisalmer                | 1991–2020 |            |
| pushkar       | Ajmer                    | 1991–2020 |            |
| bundi         | Bundi                    | 1991–2020 |            |
| mount-abu     | Mount Abu                | 1991–2020 |            |
| ranthambore   | Sawai Madhopur           | 1991–2020 |            |
| kutch         | Bhuj                     | 1991–2020 |            |
| dwarka        | Dwarka                   | 1991–2020 |            |
| gir           | Veraval                  | 1991–2020 |            |
| diu           | Diu, India               | 1991–2020 |            |
| mumbai        | Climate of Mumbai        | 1991–2020 |            |
| lonavala      | Lonavala                 |           |            |
| mahabaleshwar | Mahabaleshwar            | 1991–2020 |            |
| aurangabad    | Aurangabad               | 1991–2020 |            |
| shirdi        | Ahmednagar               | 1991–2020 |            |
| tarkarli      | Devgad                   | 1981–2010 |            |
| goa           | Goa                      |           |            |
| khajuraho     | Khajuraho                | 1991–2020 |            |
| orchha        | Jhansi                   | 1991–2020 |            |
| ujjain        | Ujjain                   | 1991–2020 |            |
| pachmarhi     | Pachmarhi                | 1991–2020 |            |
| kanha         | Mandla                   | 1991–2020 |            |
| hampi         | Ballari                  | 1981–2010 |            |
| mysuru        | Mysore                   | 1991–2020 |            |
| coorg         | Madikeri                 | 1981–2010 |            |
| chikmagalur   | Chikmagalur              | 1991–2020 |            |
| gokarna       | Gokarna, Karnataka       |           |            |
| kochi         | Kochi                    | 1991–2020 |            |
| munnar        | Munnar                   |           |            |
| alappuzha     | Alappuzha                | 1991–2020 |            |
| thekkady      | Munnar                   |           | +3.8°      |
| wayanad       | Kalpetta                 |           |            |
| varkala       | Varkala                  |           |            |
| ooty          | Ooty                     | 1991–2020 |            |
| kodaikanal    | Kodaikanal               | 1991–2020 |            |
| mahabalipuram | Mamallapuram             |           |            |
| puducherry    | Pondicherry              | 1991–2020 |            |
| madurai       | Madurai                  | 1991–2020 |            |
| rameswaram    | Pamban                   | 1991–2020 |            |
| kanniyakumari | Kanyakumari              | 1991–2020 |            |
| thanjavur     | Thanjavur                | 1991–2020 |            |
| tirupati      | Tirupati                 | 1991–2020 |            |
| hyderabad     | Hyderabad                | 1991–2020 |            |
| visakhapatnam | Visakhapatnam            | 1991–2020 |            |
| kolkata       | Kolkata                  | 1991–2020 |            |
| darjeeling    | Darjeeling               | 1991–2020 |            |
| digha         | Digha                    | 1991–2020 |            |
| sundarbans    | Diamond Harbour          | 1991–2020 |            |
| puri          | Puri (city)              | 1991–2020 |            |
| bodh-gaya     | Gaya, India              | 1991–2020 |            |
| gangtok       | Gangtok                  | 1991–2020 |            |
| pelling       | Gangtok                  | 1991–2020 | −3.2°      |
| shillong      | Shillong                 | 1991–2020 |            |
| kaziranga     | Tezpur                   | 1991–2020 |            |
| majuli        | Jorhat                   | 1991–2020 |            |
| tawang        | Tawang                   |           |            |
| port-blair    | Port Blair               | 1991–2020 |            |
| kathmandu     | Kathmandu                |           |            |
| pokhara       | Pokhara                  | 1991–2020 |            |
| bhutan        | Paro, Bhutan             | 1996–2017 |            |
| colombo       | Colombo                  | 1991–2020 |            |
| maldives      | Malé                     | 1991–2020 |            |
| bangkok       | Bangkok                  | 1991–2020 |            |
| phuket        | Phuket (city)            | 1991–2020 |            |
| bali          | Denpasar                 | 1991–2020 |            |
| singapore     | Singapore                | 1991–2020 |            |
| kuala-lumpur  | Kuala Lumpur             | 1991–2020 |            |
| hanoi         | Hanoi                    |           |            |
| da-nang       | Da Nang                  |           |            |
| dubai         | Climate of Dubai         |           |            |
| almaty        | Almaty                   | 1991–2020 |            |
| tbilisi       | Tbilisi                  | 1991–2020 |            |
| mauritius     | Port Louis               |           |            |
