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
