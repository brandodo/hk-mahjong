import { isWinningHand } from '@engine/winDetection';

describe('Win detection', () => {
  test('4 melds + 1 pair = win (all chows + pair)', () => {
    // b1b2b3 + b4b5b6 + b7b8b9 + c1c1c1 + c2c2
    expect(isWinningHand(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2'])).toBe(true);
  });

  test('4 pongs + 1 pair = win', () => {
    // b1b1b1 + b2b2b2 + c3c3c3 + d4d4d4 + we we
    expect(isWinningHand(['b1','b1','b1','b2','b2','b2','c3','c3','c3','d4','d4','d4','we','we'])).toBe(true);
  });

  test('mixed melds + pair = win', () => {
    // b1b2b3 + c4c4c4 + d5d6d7 + wewews + drdrdg... no
    // b1b2b3 + b4b4b4 + c1c2c3 + d7d8d9 + we we
    expect(isWinningHand(['b1','b2','b3','b4','b4','b4','c1','c2','c3','d7','d8','d9','we','we'])).toBe(true);
  });

  test('13 orphans = win', () => {
    expect(isWinningHand(['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw','b1'])).toBe(true);
  });

  test('13 orphans with different pair = win', () => {
    expect(isWinningHand(['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw','dw'])).toBe(true);
  });

  test('seven pairs = win', () => {
    expect(isWinningHand(['b1','b1','b2','b2','b3','b3','c1','c1','c2','c2','c3','c3','d1','d1'])).toBe(true);
  });

  test('incomplete hand = not win', () => {
    expect(isWinningHand(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c2','c3','c4','c5'])).toBe(false);
  });

  test('wrong number of tiles = not win', () => {
    expect(isWinningHand(['b1','b2','b3'])).toBe(false);
  });

  test('almost thirteen orphans missing one = not win', () => {
    expect(isWinningHand(['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','b2','b2'])).toBe(false);
  });
});
