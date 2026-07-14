import { calculateFaan, type FaanResult } from '@engine/scoring';
import { Wind, Suit, TileKind, Dragon } from '@engine/tiles';
import { MeldType } from '@engine/gameState';
import { parseTile } from './helpers';

// Helper to make tiles from notation
function tiles(notations: string[]) {
  return notations.map((n, i) => parseTile(n, String(i)));
}

function meld(type: MeldType, notations: string[], fromPlayer?: number) {
  return {
    type,
    tiles: notations.map((n, i) => parseTile(n, `m${i}`)),
    fromPlayer,
  };
}

describe('Faan Calculator — Basic Scoring', () => {
  test('All Chows = 1 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c2','c3','c4','c4']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.East,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'All Chows')).toBe(true);
    expect(result.elements.find(e => e.name === 'All Chows')?.faan).toBe(1);
  });

  test('All Pongs = 3 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b1','b1','b2','b2','b2','c3','c3','c3','d4','d4','d4','d5','d5']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'All Pongs')).toBe(true);
    expect(result.elements.find(e => e.name === 'All Pongs')?.faan).toBe(3);
  });

  test('Concealed Hand = 1 faan (no exposed melds)', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Concealed Hand')).toBe(true);
  });

  test('Self-Drawn = 1 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: true,
    });
    expect(result.elements.some(e => e.name === 'Self-Drawn')).toBe(true);
  });

  test('Dragon Pong = 1 faan each', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['dr','dr','dr','b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Dragon Pong')).toBe(true);
    expect(result.elements.find(e => e.name === 'Dragon Pong')?.faan).toBe(1);
  });

  test('Seat Wind Pong = 1 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['we','we','we','b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.East,
      prevailingWind: Wind.South,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Seat Wind Pong')).toBe(true);
  });

  test('Prevailing Wind Pong = 1 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['we','we','we','b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Prevailing Wind Pong')).toBe(true);
  });

  test('Half Flush (one suit + honors) = 3 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','we','we','we','dr','dr']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.South,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Half Flush')).toBe(true);
    expect(result.elements.find(e => e.name === 'Half Flush')?.faan).toBe(3);
  });

  test('Full Flush (one suit only) = 6 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b1','b1','b2','b3','b4','b5','b6','b7','b8','b9','b9','b9','b5']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Full Flush')).toBe(true);
    expect(result.elements.find(e => e.name === 'Full Flush')?.faan).toBe(6);
  });

  test('No Flowers or Seasons = 1 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'No Flowers/Seasons')).toBe(true);
  });

  test('Own Flower = 1 faan', () => {
    // East player has flower 1 (corresponds to East)
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']),
      melds: [],
      bonusTiles: tiles(['f1']),
      seatWind: Wind.East,
      prevailingWind: Wind.South,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Own Flower')).toBe(true);
    expect(result.elements.find(e => e.name === 'No Flowers/Seasons')).toBeUndefined();
  });

  test('total faan is sum of all elements', () => {
    // Self-drawn + Concealed Hand + All Chows + No Flowers = 1+1+1+1 = 4
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c2','c3','c4','c4']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: true,
    });
    expect(result.total).toBe(result.elements.reduce((sum, e) => sum + e.faan, 0));
  });
});

describe('Faan Calculator — Special Hands', () => {
  test('Small Three Dragons = 5 faan (2 dragon pongs + dragon pair)', () => {
    // dr dr dr + dg dg dg + dw dw (pair) + b1b2b3 + c1c2c3
    const result = calculateFaan({
      concealedTiles: tiles(['dr','dr','dr','dg','dg','dg','dw','dw','b1','b2','b3','c1','c2','c3']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Small Three Dragons')).toBe(true);
    expect(result.elements.find(e => e.name === 'Small Three Dragons')?.faan).toBe(5);
  });

  test('Small Three Dragons suppresses individual Dragon Pong elements', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['dr','dr','dr','dg','dg','dg','dw','dw','b1','b2','b3','c1','c2','c3']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    // The two dragon pongs must NOT also score 1 faan each on top of the 5
    expect(result.elements.some(e => e.name === 'Dragon Pong')).toBe(false);
    // Small Three Dragons 5 + Concealed Hand 1 + No Flowers/Seasons 1 = 7
    expect(result.total).toBe(7);
  });

  test('Small Four Winds = 6 faan (3 wind pongs + wind pair), correctly named', () => {
    // we we we + ws ws ws + ww ww ww + wn wn (pair) + b1b2b3
    const result = calculateFaan({
      concealedTiles: tiles(['we','we','we','ws','ws','ws','ww','ww','ww','wn','wn','b1','b2','b3']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Small Four Winds')).toBe(true);
    expect(result.elements.find(e => e.name === 'Small Four Winds')?.faan).toBe(6);
    expect(result.elements.some(e => e.name === 'Small Three Winds')).toBe(false);
  });

  test('Concealed Hand survives a concealed kong', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1']),
      melds: [meld(MeldType.ConcealedKong, ['c2','c2','c2','c2'])],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Concealed Hand')).toBe(true);
  });

  test('Concealed Hand lost with an exposed meld', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1']),
      melds: [meld(MeldType.Pong, ['c2','c2','c2'], 1)],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Concealed Hand')).toBe(false);
  });

  test('win-context flags each add 1 faan', () => {
    const base = {
      concealedTiles: tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: true,
    };
    const withFlags = calculateFaan({
      ...base,
      winByKongReplacement: true,
      winByLastTile: true,
      robbedKong: true,
    });
    expect(withFlags.elements.find(e => e.name === 'Kong Replacement Win')?.faan).toBe(1);
    expect(withFlags.elements.find(e => e.name === 'Last Tile Win')?.faan).toBe(1);
    expect(withFlags.elements.find(e => e.name === 'Robbing the Kong')?.faan).toBe(1);

    const without = calculateFaan(base);
    expect(withFlags.total).toBe(without.total + 3);
  });

  test('Big Three Dragons = 8 faan (3 dragon pongs)', () => {
    // dr dr dr + dg dg dg + dw dw dw + b1b2b3 + c1c1
    const result = calculateFaan({
      concealedTiles: tiles(['dr','dr','dr','dg','dg','dg','dw','dw','dw','b1','b2','b3','c1','c1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Big Three Dragons')).toBe(true);
    expect(result.elements.find(e => e.name === 'Big Three Dragons')?.faan).toBe(8);
  });

  test('All Honors = 13 faan (limit)', () => {
    // we we we + ws ws ws + wn wn wn + dr dr dr + dg dg
    const result = calculateFaan({
      concealedTiles: tiles(['we','we','we','ws','ws','ws','wn','wn','wn','dr','dr','dr','dg','dg']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.East,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'All Honors')).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(13);
  });

  test('All Terminals = 13 faan (limit)', () => {
    // b1b1b1 + b9b9b9 + c1c1c1 + c9c9c9 + d1d1
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b1','b1','b9','b9','b9','c1','c1','c1','c9','c9','c9','d1','d1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'All Terminals')).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(13);
  });

  test('Thirteen Orphans = 13 faan (limit)', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw','b1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Thirteen Orphans')).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(13);
  });

  test('Seven Pairs = 4 faan', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['b1','b1','b2','b2','b3','b3','c1','c1','c2','c2','c3','c3','d1','d1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Seven Pairs')).toBe(true);
    expect(result.elements.find(e => e.name === 'Seven Pairs')?.faan).toBe(4);
  });

  test('All Kongs = 13 faan (limit)', () => {
    const result = calculateFaan({
      concealedTiles: tiles(['d1','d1']),
      melds: [
        meld(MeldType.Kong, ['b1','b1','b1','b1'], 1),
        meld(MeldType.Kong, ['b2','b2','b2','b2'], 2),
        meld(MeldType.Kong, ['c1','c1','c1','c1'], 3),
        meld(MeldType.ConcealedKong, ['c2','c2','c2','c2']),
      ],
      bonusTiles: [],
      seatWind: Wind.South,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'All Kongs')).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(13);
  });

  test('Big Four Winds = 13 faan (limit)', () => {
    // we we we + ws ws ws + ww ww ww + wn wn wn + b1b1
    const result = calculateFaan({
      concealedTiles: tiles(['we','we','we','ws','ws','ws','ww','ww','ww','wn','wn','wn','b1','b1']),
      melds: [],
      bonusTiles: [],
      seatWind: Wind.East,
      prevailingWind: Wind.East,
      selfDrawn: false,
    });
    expect(result.elements.some(e => e.name === 'Big Four Winds')).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(13);
  });
});
