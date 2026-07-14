import { type Tile, Wind, TileKind, Suit, Dragon, BonusType, tileToString } from './tiles';
import { MeldType, type GameState } from './gameState';
import { faanToPoints } from './payment';

export type FaanElement = {
  name: string;
  faan: number;
};

export type FaanResult = {
  elements: FaanElement[];
  total: number;
};

export type ScoringInput = {
  concealedTiles: Tile[];
  melds: Array<{ type: MeldType; tiles: Tile[]; fromPlayer?: number }>;
  bonusTiles: Tile[];
  seatWind: Wind;
  prevailingWind: Wind;
  selfDrawn: boolean;
  winByKongReplacement?: boolean; // 嶺上開花 — won on a kong replacement tile
  winByLastTile?: boolean;        // 海底撈月 — won on the last live-wall tile / last discard
  robbedKong?: boolean;           // 搶槓 — won by robbing an added kong
};

export function calculateFaan(input: ScoringInput): FaanResult {
  const elements: FaanElement[] = [];
  const allTiles = [...input.concealedTiles, ...input.melds.flatMap(m => m.tiles)];
  const allMelds = extractMelds(input.concealedTiles, input.melds);
  const allNotations = allTiles.map(t => tileToString(t));

  // === Special / Limit Hands (check first) ===

  // Thirteen Orphans
  if (checkThirteenOrphans(allNotations)) {
    elements.push({ name: 'Thirteen Orphans', faan: 13 });
    const total = Math.min(elements.reduce((sum, e) => sum + e.faan, 0), 13);
    return { elements, total: 13 };
  }

  // Seven Pairs
  if (checkSevenPairs(allNotations)) {
    elements.push({ name: 'Seven Pairs', faan: 4 });
    // Still check other scoring elements below, but add Seven Pairs
  }

  // All Kongs
  const kongMelds = [...input.melds, ...allMelds].filter(
    m => m.type === MeldType.Kong || m.type === 'kong' || m.type === MeldType.ConcealedKong || m.type === 'concealed_kong'
  );
  if (input.melds.length === 4 && input.melds.every(m => m.type === MeldType.Kong || m.type === MeldType.ConcealedKong)) {
    elements.push({ name: 'All Kongs', faan: 13 });
    return { elements, total: 13 };
  }

  // Big Four Winds (pong/kong of all 4 winds)
  const windPongs = allMelds.filter(m =>
    (m.type === 'pong' || m.type === 'kong' || m.type === 'concealed_kong') &&
    m.tiles[0].kind === TileKind.Wind
  );
  const windPongWinds = new Set(windPongs.map(m => tileToString(m.tiles[0])));
  if (windPongWinds.size === 4) {
    elements.push({ name: 'Big Four Winds', faan: 13 });
    return { elements, total: 13 };
  }

  // All Honors (all tiles are winds or dragons)
  if (allTiles.length > 0 && allTiles.every(t => t.kind === TileKind.Wind || t.kind === TileKind.Dragon)) {
    elements.push({ name: 'All Honors', faan: 13 });
    return { elements, total: 13 };
  }

  // All Terminals (all tiles are 1s or 9s)
  if (allTiles.length > 0 && allTiles.every(t =>
    t.kind === TileKind.Suited && ((t as { rank: number }).rank === 1 || (t as { rank: number }).rank === 9)
  )) {
    elements.push({ name: 'All Terminals', faan: 13 });
    return { elements, total: 13 };
  }

  // Nine Gates check omitted for now (very rare, complex validation)

  // Big Three Dragons (pong/kong of all 3 dragons)
  const dragonPongMelds = allMelds.filter(m =>
    (m.type === 'pong' || m.type === 'kong' || m.type === 'concealed_kong') &&
    m.tiles[0].kind === TileKind.Dragon
  );
  const dragonPongTypes = new Set(dragonPongMelds.map(m => tileToString(m.tiles[0])));
  if (dragonPongTypes.size === 3) {
    elements.push({ name: 'Big Three Dragons', faan: 8 });
    // Don't add individual dragon pong faan — Big Three Dragons subsumes them
    addNonDragonScoring(elements, input, allTiles, allMelds);
    const total = elements.reduce((sum, e) => sum + e.faan, 0);
    return { elements, total };
  }

  // Small Three Dragons (2 dragon pongs + dragon pair)
  let hasSmallThreeDragons = false;
  if (dragonPongTypes.size === 2) {
    const counts = new Map<string, number>();
    allNotations.forEach(n => counts.set(n, (counts.get(n) || 0) + 1));
    const dragonNotations = ['dr', 'dg', 'dw'];
    const hasDragonPair = dragonNotations.some(d =>
      !dragonPongTypes.has(d) && (counts.get(d) || 0) >= 2
    );
    if (hasDragonPair) {
      hasSmallThreeDragons = true;
      elements.push({ name: 'Small Three Dragons', faan: 5 });
    }
  }

  // Small Four Winds (小四喜: 3 wind pongs + wind pair)
  if (windPongWinds.size === 3) {
    const counts = new Map<string, number>();
    allNotations.forEach(n => counts.set(n, (counts.get(n) || 0) + 1));
    const windNotations = ['we', 'ws', 'ww', 'wn'];
    const hasWindPair = windNotations.some(w =>
      !windPongWinds.has(w) && (counts.get(w) || 0) >= 2
    );
    if (hasWindPair) {
      elements.push({ name: 'Small Four Winds', faan: 6 });
    }
  }

  // Self-Drawn
  if (input.selfDrawn) {
    elements.push({ name: 'Self-Drawn', faan: 1 });
  }

  // Win-context bonuses
  if (input.winByKongReplacement) {
    elements.push({ name: 'Kong Replacement Win', faan: 1 }); // 嶺上開花
  }
  if (input.winByLastTile) {
    elements.push({ name: 'Last Tile Win', faan: 1 }); // 海底撈月
  }
  if (input.robbedKong) {
    elements.push({ name: 'Robbing the Kong', faan: 1 }); // 搶槓
  }

  // Concealed Hand (no exposed melds; concealed kongs don't break concealment)
  const hasExposedMelds = input.melds.some(
    m => m.type !== MeldType.ConcealedKong && m.fromPlayer != null
  );
  if (!hasExposedMelds) {
    elements.push({ name: 'Concealed Hand', faan: 1 });
  }

  // All Chows vs All Pongs
  if (allMelds.length >= 4) {
    const meldTypes = allMelds.map(m => m.type);
    const allChow = meldTypes.every(t => t === 'chow');
    const allPong = meldTypes.every(t => t === 'pong' || t === 'kong' || t === 'concealed_kong');

    if (allChow) {
      elements.push({ name: 'All Chows', faan: 1 });
    }
    if (allPong) {
      elements.push({ name: 'All Pongs', faan: 3 });
    }
  }

  // Dragon Pongs (suppressed when Small Three Dragons is awarded — 5 faan total)
  if (!hasSmallThreeDragons) {
    const dragonPongs = allMelds.filter(m =>
      (m.type === 'pong' || m.type === 'kong' || m.type === 'concealed_kong') &&
      m.tiles[0].kind === TileKind.Dragon
    );
    for (const dp of dragonPongs) {
      elements.push({ name: 'Dragon Pong', faan: 1 });
    }
  }

  // Seat Wind Pong
  const seatWindStr = windToTileNotation(input.seatWind);
  const hasSeatWindPong = allMelds.some(m =>
    (m.type === 'pong' || m.type === 'kong' || m.type === 'concealed_kong') &&
    m.tiles[0].kind === TileKind.Wind &&
    tileToString(m.tiles[0]) === seatWindStr
  );
  if (hasSeatWindPong) {
    elements.push({ name: 'Seat Wind Pong', faan: 1 });
  }

  // Prevailing Wind Pong
  const prevWindStr = windToTileNotation(input.prevailingWind);
  const hasPrevWindPong = allMelds.some(m =>
    (m.type === 'pong' || m.type === 'kong' || m.type === 'concealed_kong') &&
    m.tiles[0].kind === TileKind.Wind &&
    tileToString(m.tiles[0]) === prevWindStr
  );
  if (hasPrevWindPong) {
    elements.push({ name: 'Prevailing Wind Pong', faan: 1 });
  }

  // Half Flush / Full Flush
  const suitedTiles = allTiles.filter(t => t.kind === TileKind.Suited);
  const honorTiles = allTiles.filter(t => t.kind === TileKind.Wind || t.kind === TileKind.Dragon);
  const suits = new Set(suitedTiles.map(t => (t as { suit: Suit }).suit));

  if (suits.size === 1 && suitedTiles.length > 0) {
    if (honorTiles.length === 0) {
      elements.push({ name: 'Full Flush', faan: 6 });
    } else {
      elements.push({ name: 'Half Flush', faan: 3 });
    }
  }

  // Flower/Season scoring
  const windIndex = windToIndex(input.seatWind);
  let hasAnyBonus = false;

  for (const bonus of input.bonusTiles) {
    if (bonus.kind === TileKind.Bonus) {
      hasAnyBonus = true;
      if (bonus.number === windIndex + 1) {
        if (bonus.bonusType === BonusType.Flower) {
          elements.push({ name: 'Own Flower', faan: 1 });
        } else {
          elements.push({ name: 'Own Season', faan: 1 });
        }
      }
    }
  }

  // All Flowers / All Seasons
  const flowers = input.bonusTiles.filter(t => t.kind === TileKind.Bonus && t.bonusType === BonusType.Flower);
  const seasons = input.bonusTiles.filter(t => t.kind === TileKind.Bonus && t.bonusType === BonusType.Season);
  if (flowers.length === 4) {
    elements.push({ name: 'All Flowers', faan: 2 });
  }
  if (seasons.length === 4) {
    elements.push({ name: 'All Seasons', faan: 2 });
  }

  // No Flowers/Seasons
  if (!hasAnyBonus) {
    elements.push({ name: 'No Flowers/Seasons', faan: 1 });
  }

  const total = elements.reduce((sum, e) => sum + e.faan, 0);
  return { elements, total };
}

/**
 * Score the winner of a Finished game state.
 * Assembles the correct ScoringInput from the state (winner's full 14-tile hand,
 * melds, bonus tiles, winds, self-drawn and win-context flags) and includes the
 * point value via faanToPoints. Returns null if the game has no winner.
 */
export function scoreWinner(state: GameState): (FaanResult & { points: number }) | null {
  if (state.winner == null) return null;
  const winner = state.players[state.winner];
  const result = calculateFaan({
    concealedTiles: winner.hand,
    melds: winner.melds,
    bonusTiles: winner.bonusTiles,
    seatWind: state.seatWinds[state.winner],
    prevailingWind: state.prevailingWind,
    selfDrawn: state.selfDrawn,
    winByKongReplacement: state.winContext?.kongReplacement ?? false,
    winByLastTile: state.winContext?.lastTile ?? false,
    robbedKong: state.winContext?.robbedKong ?? false,
  });
  return { ...result, points: faanToPoints(result.total) };
}

function checkThirteenOrphans(notations: string[]): boolean {
  if (notations.length !== 14) return false;
  const required = ['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw'];
  const counts = new Map<string, number>();
  notations.forEach(n => counts.set(n, (counts.get(n) || 0) + 1));
  const hasAll = required.every(r => (counts.get(r) || 0) >= 1);
  if (!hasAll) return false;
  return required.some(r => (counts.get(r) || 0) >= 2);
}

function checkSevenPairs(notations: string[]): boolean {
  if (notations.length !== 14) return false;
  const counts = new Map<string, number>();
  notations.forEach(n => counts.set(n, (counts.get(n) || 0) + 1));
  const values = [...counts.values()];
  return values.length === 7 && values.every(c => c === 2);
}

function addNonDragonScoring(elements: FaanElement[], input: ScoringInput, allTiles: Tile[], allMelds: MeldInfo[]): void {
  // Add non-dragon scoring elements for Big Three Dragons
  if (input.selfDrawn) elements.push({ name: 'Self-Drawn', faan: 1 });
  if (input.winByKongReplacement) elements.push({ name: 'Kong Replacement Win', faan: 1 });
  if (input.winByLastTile) elements.push({ name: 'Last Tile Win', faan: 1 });
  if (input.robbedKong) elements.push({ name: 'Robbing the Kong', faan: 1 });
  const hasExposedMelds = input.melds.some(
    m => m.type !== MeldType.ConcealedKong && m.fromPlayer != null
  );
  if (!hasExposedMelds) elements.push({ name: 'Concealed Hand', faan: 1 });

  const suitedTiles = allTiles.filter(t => t.kind === TileKind.Suited);
  const suits = new Set(suitedTiles.map(t => (t as { suit: Suit }).suit));
  if (suits.size === 1 && suitedTiles.length > 0) {
    elements.push({ name: 'Half Flush', faan: 3 });
  }

  if (!input.bonusTiles.length) elements.push({ name: 'No Flowers/Seasons', faan: 1 });
}

function windToTileNotation(wind: Wind): string {
  const map: Record<Wind, string> = {
    [Wind.East]: 'we',
    [Wind.South]: 'ws',
    [Wind.West]: 'ww',
    [Wind.North]: 'wn',
  };
  return map[wind];
}

function windToIndex(wind: Wind): number {
  const map: Record<Wind, number> = {
    [Wind.East]: 0,
    [Wind.South]: 1,
    [Wind.West]: 2,
    [Wind.North]: 3,
  };
  return map[wind];
}

type MeldInfo = {
  type: string;
  tiles: Tile[];
};

/**
 * Extract melds from concealed tiles + already-formed melds.
 * For concealed tiles, decompose them into melds for scoring purposes.
 */
function extractMelds(concealedTiles: Tile[], existingMelds: Array<{ type: MeldType; tiles: Tile[] }>): MeldInfo[] {
  const melds: MeldInfo[] = existingMelds.map(m => ({ type: m.type, tiles: m.tiles }));

  // Parse concealed tiles into melds using the same win-detection logic
  const notations = concealedTiles.map(t => tileToString(t));
  const sorted = [...notations].sort();
  const foundMelds: MeldInfo[] = [];

  if (tryExtractMelds(sorted, concealedTiles, foundMelds)) {
    melds.push(...foundMelds);
  }

  return melds;
}

function tryExtractMelds(
  notations: string[],
  originalTiles: Tile[],
  result: MeldInfo[],
  hasPair: boolean = false,
): boolean {
  if (notations.length === 0) return hasPair;

  // Try pair
  if (!hasPair && notations.length >= 2 && notations[0] === notations[1]) {
    const remaining = notations.slice(2);
    if (tryExtractMelds(remaining, originalTiles, result, true)) return true;
  }

  // Try pong (three-of-a-kind)
  if (notations.length >= 3 && notations[0] === notations[1] && notations[1] === notations[2]) {
    const meldTiles = findTilesForNotation(originalTiles, notations[0], 3);
    const remaining = notations.slice(3);
    const saved = [...result];
    result.push({ type: 'pong', tiles: meldTiles });
    if (tryExtractMelds(remaining, originalTiles, result, hasPair)) return true;
    result.length = saved.length;
    saved.forEach((m, i) => result[i] = m);
  }

  // Try chow (sequence)
  if (notations.length >= 3) {
    const first = notations[0];
    const suit = first[0];
    const rank = Number(first.slice(1));
    if (['b','c','d'].includes(suit) && !isNaN(rank) && rank <= 7) {
      const second = `${suit}${rank + 1}`;
      const third = `${suit}${rank + 2}`;
      const idx2 = notations.indexOf(second, 1);
      if (idx2 > 0) {
        const idx3 = notations.indexOf(third, idx2 + 1);
        if (idx3 > 0) {
          const remaining = [...notations];
          remaining.splice(idx3, 1);
          remaining.splice(idx2, 1);
          remaining.splice(0, 1);
          const meldTiles = [
            findTilesForNotation(originalTiles, first, 1)[0],
            findTilesForNotation(originalTiles, second, 1)[0],
            findTilesForNotation(originalTiles, third, 1)[0],
          ];
          const saved = [...result];
          result.push({ type: 'chow', tiles: meldTiles });
          if (tryExtractMelds(remaining, originalTiles, result, hasPair)) return true;
          result.length = saved.length;
          saved.forEach((m, i) => result[i] = m);
        }
      }
    }
  }

  return false;
}

function findTilesForNotation(tiles: Tile[], notation: string, count: number): Tile[] {
  const found: Tile[] = [];
  for (const t of tiles) {
    if (tileToString(t) === notation && found.length < count) {
      found.push(t);
    }
  }
  return found;
}
