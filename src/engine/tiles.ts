export enum Suit {
  Bamboo = 'bamboo',
  Characters = 'characters',
  Dots = 'dots',
}

export enum Wind {
  East = 'east',
  South = 'south',
  West = 'west',
  North = 'north',
}

export enum Dragon {
  Red = 'red',
  Green = 'green',
  White = 'white',
}

export enum BonusType {
  Flower = 'flower',
  Season = 'season',
}

export enum TileKind {
  Suited = 'suited',
  Wind = 'wind',
  Dragon = 'dragon',
  Bonus = 'bonus',
}

export type SuitedTile = {
  id: string;
  kind: TileKind.Suited;
  suit: Suit;
  rank: number; // 1-9
  copy: number; // 0-3
};

export type WindTile = {
  id: string;
  kind: TileKind.Wind;
  wind: Wind;
  copy: number;
};

export type DragonTile = {
  id: string;
  kind: TileKind.Dragon;
  dragon: Dragon;
  copy: number;
};

export type BonusTile = {
  id: string;
  kind: TileKind.Bonus;
  bonusType: BonusType;
  number: number; // 1-4
};

export type Tile = SuitedTile | WindTile | DragonTile | BonusTile;

/** Short string encoding for a tile face, e.g. "b3", "we", "dr", "f1" */
export function tileToString(tile: Tile): string {
  switch (tile.kind) {
    case TileKind.Suited:
      return `${tile.suit[0]}${tile.rank}`;
    case TileKind.Wind:
      return `w${tile.wind[0]}`;
    case TileKind.Dragon:
      return `d${tile.dragon[0]}`;
    case TileKind.Bonus:
      return `${tile.bonusType === BonusType.Flower ? 'f' : 's'}${tile.number}`;
  }
}

/** Returns whether two tiles have the same face (ignoring copy number) */
export function tilesMatch(a: Tile, b: Tile): boolean {
  return tileToString(a) === tileToString(b);
}

/** Returns whether a tile is a terminal (1 or 9 of any suit) */
export function isTerminal(tile: Tile): boolean {
  return tile.kind === TileKind.Suited && (tile.rank === 1 || tile.rank === 9);
}

/** Returns whether a tile is an honor (wind or dragon) */
export function isHonor(tile: Tile): boolean {
  return tile.kind === TileKind.Wind || tile.kind === TileKind.Dragon;
}

export function createTileSet(): Tile[] {
  const tiles: Tile[] = [];
  let id = 0;

  // Suited tiles: 3 suits x 9 ranks x 4 copies
  for (const suit of [Suit.Bamboo, Suit.Characters, Suit.Dots]) {
    for (let rank = 1; rank <= 9; rank++) {
      for (let copy = 0; copy < 4; copy++) {
        tiles.push({ id: String(id++), kind: TileKind.Suited, suit, rank, copy });
      }
    }
  }

  // Wind tiles: 4 winds x 4 copies
  for (const wind of [Wind.East, Wind.South, Wind.West, Wind.North]) {
    for (let copy = 0; copy < 4; copy++) {
      tiles.push({ id: String(id++), kind: TileKind.Wind, wind, copy });
    }
  }

  // Dragon tiles: 3 dragons x 4 copies
  for (const dragon of [Dragon.Red, Dragon.Green, Dragon.White]) {
    for (let copy = 0; copy < 4; copy++) {
      tiles.push({ id: String(id++), kind: TileKind.Dragon, dragon, copy });
    }
  }

  // Bonus: 4 flowers + 4 seasons
  for (let n = 1; n <= 4; n++) {
    tiles.push({ id: String(id++), kind: TileKind.Bonus, bonusType: BonusType.Flower, number: n });
  }
  for (let n = 1; n <= 4; n++) {
    tiles.push({ id: String(id++), kind: TileKind.Bonus, bonusType: BonusType.Season, number: n });
  }

  return tiles;
}
