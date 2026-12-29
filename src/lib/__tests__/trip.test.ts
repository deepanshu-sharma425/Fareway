import { priceText } from '../trip';

describe('priceText', () => {
  it('shows a range only when the two prices differ on the screen', () => {
    expect(priceText(1000, 1700)).toBe('₹1,000 to ₹1,700');
    expect(priceText(1839, 1839)).toBe('₹1,839');
    expect(priceText(1838.6, 1839.4)).toBe('₹1,839');
  });
});
