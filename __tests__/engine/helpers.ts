import { type GameState, GamePhase, type PlayerState } from '@engine/gameState';
import { type Tile, TileKind, Suit, Wind, Dragon, BonusType } from '@engine/tiles';
import { type Wall } from '@engine/wall';

// Parse short tile notation to create tiles
export function parseTile(notation: string, id: string): Tile {
  const first = notation[0];
  const rest = notation.slice(1);

  // Dragon tiles: dr, dg, dw
  if (first === 'd' && (rest === 'r' || rest === 'g' || rest === 'w')) {
    const dragonMap: Record<string, Dragon> = { r: Dragon.Red, g: Dragon.Green, w: Dragon.White };
    return { id, kind: TileKind.Dragon, dragon: dragonMap[rest], copy: 0 };
  }

  // Suited tiles: b1-b9, c1-c9, d1-d9
  if ((first === 'b' || first === 'c' || first === 'd') && /^\d$/.test(rest)) {
    const suitMap: Record<string, Suit> = { b: Suit.Bamboo, c: Suit.Characters, d: Suit.Dots };
    return { id, kind: TileKind.Suited, suit: suitMap[first], rank: Number(rest), copy: 0 };
  }

  // Wind tiles: we, ws, ww, wn
  if (first === 'w') {
    const windMap: Record<string, Wind> = { e: Wind.East, s: Wind.South, w: Wind.West, n: Wind.North };
    return { id, kind: TileKind.Wind, wind: windMap[rest], copy: 0 };
  }

  // Flower tiles: f1-f4
  if (first === 'f') {
    return { id, kind: TileKind.Bonus, bonusType: BonusType.Flower, number: Number(rest) };
  }

  // Season tiles: s1-s4
  if (first === 's') {
    return { id, kind: TileKind.Bonus, bonusType: BonusType.Season, number: Number(rest) };
  }

  throw new Error(`Unknown tile: ${notation}`);
}

export function createTestState(opts: {
  hands: string[][];
  phase?: GamePhase;
  activePlayer?: number;
}): GameState {
  let nextId = 0;
  const players = opts.hands.map(hand => ({
    hand: hand.map(n => parseTile(n, String(nextId++))),
    melds: [],
    bonusTiles: [],
    discards: [],
  })) as unknown as [PlayerState, PlayerState, PlayerState, PlayerState];

  // Create a dummy wall with remaining tiles
  const wallTiles: Tile[] = [];
  for (let i = 0; i < 80; i++) {
    wallTiles.push(parseTile('b9', String(nextId++)));
  }

  return {
    phase: opts.phase ?? GamePhase.Discarding,
    wall: { live: wallTiles.slice(14), dead: wallTiles.slice(0, 14) },
    players,
    activePlayer: opts.activePlayer ?? 0,
    prevailingWind: Wind.East,
    seatWinds: [Wind.East, Wind.South, Wind.West, Wind.North],
    dealerIndex: 0,
    turnNumber: 0,
    discardSeq: 0,
    lastDiscard: null,
    currentDraw: null,
    winner: null,
    winningTile: null,
    selfDrawn: false,
    minFaan: 3,
  };
}
