import { type Tile, Wind, TileKind, Suit, Dragon, BonusType, tileToString } from './tiles';
import { MeldType } from './gameState';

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
};

export function calculateFaan(input: ScoringInput): FaanResult {
  const elements: FaanElement[] = [];
  const allTiles = [...input.concealedTiles, ...input.melds.flatMap(m => m.tiles)];
  const allMelds = extractMelds(input.concealedTiles, input.melds);

  // Self-Drawn
  if (input.selfDrawn) {
    elements.push({ name: 'Self-Drawn', faan: 1 });
  }

  // Concealed Hand (no exposed melds, excluding concealed kongs)
  const hasExposedMelds = input.melds.some(
    m => m.type !== MeldType.ConcealedKong && m.fromPlayer != null
  );
  if (!hasExposedMelds && input.melds.length === 0) {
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

  // Dragon Pongs
  const dragonPongs = allMelds.filter(m =>
    (m.type === 'pong' || m.type === 'kong' || m.type === 'concealed_kong') &&
    m.tiles[0].kind === TileKind.Dragon
  );
  for (const dp of dragonPongs) {
    elements.push({ name: 'Dragon Pong', faan: 1 });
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
