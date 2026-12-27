import type { Crowd } from '@/engine/types';

/**
 * How full each place is, from January to December: 1 is quiet and 4 is as full as it gets. These are
 * our own estimates, from the season, the school holidays and the big festivals. India publishes
 * visitors by month for very few places.
 */
const PATTERNS: Record<string, readonly string[]> = {
  // Snow and New Year in winter, and everyone from the hot plains in May and June.
  '322344212323': [
    'manali',
    'shimla',
    'dharamshala',
    'dalhousie',
    'kasauli',
    'kasol',
    'mussoorie',
    'nainital',
  ],
  '212343112322': ['bir', 'tirthan', 'chopta', 'munsiyari'],
  '433343211224': ['auli'],
  '223444332212': ['srinagar', 'pahalgam'],
  '443344322214': ['gulmarg'],
  '111124443211': ['leh', 'spiti'],
  '334344333434': ['katra'],
  '111244223311': ['kedarnath', 'badrinath'],
  '334444433333': ['rishikesh', 'haridwar'],
  '433333111334': ['corbett', 'ranthambore', 'gir', 'kanha', 'kaziranga'],
  // Forts and temples of the plains fill up when it is cool.
  '443211122344': [
    'agra',
    'jaipur',
    'udaipur',
    'jodhpur',
    'jaisalmer',
    'pushkar',
    'bundi',
    'khajuraho',
    'orchha',
    'aurangabad',
    'hampi',
    'bodh-gaya',
  ],
  '443211222344': ['varanasi', 'amritsar', 'lucknow', 'delhi'],
  '444332333344': ['mathura', 'ayodhya', 'ujjain', 'dwarka', 'shirdi', 'puri', 'tirupati'],
  '322342222434': ['mount-abu', 'pachmarhi'],
  '442111111234': ['kutch'],
  '322331122434': ['diu', 'digha', 'tarkarli'],
  '333222223334': ['mumbai', 'hyderabad', 'visakhapatnam'],
  '322222122434': ['kolkata'],
  '221124443223': ['lonavala'],
  '332442112334': ['mahabaleshwar'],
  '433231122334': ['goa', 'gokarna', 'varkala'],
  '432341122334': ['munnar', 'alappuzha', 'thekkady', 'wayanad', 'kochi'],
  '322333222434': ['mysuru', 'coorg', 'chikmagalur'],
  '322443222324': ['ooty', 'kodaikanal'],
  '432343222334': ['madurai', 'rameswaram', 'kanniyakumari', 'thanjavur'],
  '433222222334': ['mahabalipuram', 'puducherry'],
  '223442112433': ['darjeeling', 'gangtok', 'pelling'],
  '333321112344': ['shillong', 'sundarbans', 'majuli'],
  '122332112321': ['tawang'],
  '443331112334': ['port-blair'],
  '223432112442': ['kathmandu', 'pokhara'],
  '123432113432': ['bhutan'],
  '443322331224': ['colombo'],
  '443321222334': ['maldives'],
  '443322331234': ['bangkok', 'phuket'],
  '322223443224': ['bali'],
  '332223322234': ['singapore', 'kuala-lumpur'],
  '233433332333': ['hanoi'],
  '223334442112': ['da-nang'],
  '444321112344': ['dubai'],
  '332123443213': ['almaty'],
  '212233444322': ['tbilisi'],
  '433322223444': ['mauritius'],
};

export const CROWDS: Record<string, readonly Crowd[]> = Object.fromEntries(
  Object.entries(PATTERNS).flatMap(([months, places]) =>
    places.map((place) => [place, [...months].map((level) => Number(level) as Crowd)]),
  ),
);
