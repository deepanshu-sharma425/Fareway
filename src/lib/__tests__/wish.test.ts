import { readWish, understoodText } from '../wish';

const names = (list: readonly { name: string }[]) => list.map(({ name }) => name).sort();

describe('readWish', () => {
  it.each([
    ['Snow, quiet, good for children', ['snow', 'quiet'], [], 'family'],
    ['tigers and jungle safari with kids', ['nature'], [], 'family'],
    ['no trekking please, my mother has bad knees', [], ['adventure'], 'parents'],
    ['party with friends, no temples', ['lively'], ['spiritual'], 'friends'],
    ['history but not temples', ['heritage'], ['spiritual'], null],
    ['not too crowded', ['quiet'], [], null],
    ['we want to relax and eat', ['food', 'quiet'], [], null],
    ['barf dekhni hai', ['snow'], [], null],
    ['sukoon chahiye, bheed nahi, pahad', ['mountain', 'quiet'], [], null],
    ['trekking nahi', [], ['adventure'], null],
    ['बर्फ और मंदिर', ['snow', 'spiritual'], [], null],
    ['भीड़ नहीं, ट्रेकिंग, बाघ', ['nature', 'adventure', 'quiet'], [], null],
    ['kuch bhi', [], [], null],
    ['', [], [], null],
  ])('%s', (text, likes, dislikes, company) => {
    const wish = readWish(text);
    expect(wish.likes).toEqual(likes);
    expect(wish.dislikes).toEqual(dislikes);
    expect(wish.company).toBe(company);
  });

  it.each([
    ['not Goa, some other beach', [], ['Goa']],
    ['we have already been to Manali and Shimla', [], ['Manali', 'Shimla']],
    ['Goa already seen, want surfing', [], ['Goa']],
    ['anywhere but Shimla', [], ['Shimla']],
    ['we know Goa and Kerala well', [], ['Goa', 'Kerala']],
    ['been to Leh, want to see Spiti', ['Spiti Valley'], ['Leh']],
    ['no snow, Goa or Kerala please', ['Goa', 'Kerala'], []],
    ['I have never been to Goa', ['Goa'], []],
    ['I would like Goa', ['Goa'], []],
    ['somewhere in Kerala', ['Kerala'], []],
    ['anything in the north east', ['North East'], []],
    ['Alleppey houseboat', ['Alappuzha'], []],
    ['Jammu and Kashmir', ['Jammu and Kashmir'], []],
  ])('finds the places in "%s"', (text, wanted, without) => {
    const wish = readWish(text);
    expect(names(wish.wanted)).toEqual(wanted);
    expect(names(wish.without)).toEqual(without);
  });

  /** The last question offers these words, and they count without the AI in both languages. */
  it.each([['No flights, Not much walking, Cool weather'], ['फ़्लाइट नहीं, कम पैदल चलना, ठंडी जगह']])(
    'understands "%s"',
    (text) => {
      expect(readWish(text)).toMatchObject({
        avoid: ['flight'],
        isEasy: true,
        temperature: 'cool',
      });
    },
  );

  it('knows what a place is good at', () => {
    const { likes, without } = readWish('something like Goa but quieter');
    expect(likes).toEqual(expect.arrayContaining(['quiet', 'beach']));
    expect(likes).not.toContain('lively');
    expect(names(without)).toEqual(['Goa']);
  });

  it('keeps words that fit only some places', () => {
    const words = (text: string) => readWish(text).words.map(({ typed }) => typed);
    expect(words('tea gardens and toy train')).toEqual(['tea gardens', 'toy train']);
    expect(words('I want to see lions')).toEqual(['lions']);
    expect(words('first trip abroad without a visa')).toEqual(['visa free']);
    expect(words('a good place with nice views and beaches')).toEqual([]);
    // It would find the places whose texts warn of crowds.
    expect(words('No crowds')).toEqual([]);
    expect(words('not too crowded, hot springs')).toEqual(['hot springs']);
  });

  it('reads how they want to travel', () => {
    expect(readWish('no flights please').avoid).toEqual(['flight']);
    expect(readWish('train se jana hai').avoid).toEqual(['flight']);
    expect(readWish('road trip with our own car').avoid).toEqual([
      'flight',
      'train',
      'bus',
      'taxi',
    ]);
    expect(readWish('a cheap flight').avoid).toEqual([]);
    expect(readWish("we don't want to walk much").isEasy).toBe(true);
    expect(readWish('away from the heat').temperature).toBe('cool');
    expect(readWish('somewhere warm').temperature).toBe('warm');
  });

  it('tells what it understood', () => {
    expect(understoodText('tigers, no flights, not Goa')).toBe(
      'nature, tigers, no flights and not Goa',
    );
    expect(understoodText('No crowds')).toBe('quiet places');
    expect(understoodText('asdf')).toBe('');
  });
});
