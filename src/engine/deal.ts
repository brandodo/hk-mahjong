import { type Tile, TileKind } from './tiles';
import { type Wall, drawFromLive, drawFromDead } from './wall';

export type DealtHands = {
  hands: [Tile[], Tile[], Tile[], Tile[]];
  bonusTiles: [Tile[], Tile[], Tile[], Tile[]];
  wall: Wall;
};

export function dealTiles(initialWall: Wall, dealerIndex: number = 0): DealtHands {
  let wall = initialWall;
  const hands: [Tile[], Tile[], Tile[], Tile[]] = [[], [], [], []];
  const bonusTiles: [Tile[], Tile[], Tile[], Tile[]] = [[], [], [], []];

  // Deal 4 tiles at a time, 3 rounds = 12 each, starting from dealer
  for (let round = 0; round < 3; round++) {
    for (let offset = 0; offset < 4; offset++) {
      const player = (dealerIndex + offset) % 4;
      for (let i = 0; i < 4; i++) {
        const draw = drawFromLive(wall);
        if (!draw) throw new Error('Wall exhausted during deal');
        hands[player].push(draw.tile);
        wall = draw.wall;
      }
    }
  }

  // Dealer gets 2 more, others get 1 more
  for (let i = 0; i < 2; i++) {
    const draw = drawFromLive(wall);
    if (!draw) throw new Error('Wall exhausted during deal');
    hands[dealerIndex].push(draw.tile);
    wall = draw.wall;
  }
  for (let offset = 1; offset < 4; offset++) {
    const player = (dealerIndex + offset) % 4;
    const draw = drawFromLive(wall);
    if (!draw) throw new Error('Wall exhausted during deal');
    hands[player].push(draw.tile);
    wall = draw.wall;
  }

  // Replace bonus tiles with draws from dead wall
  for (let player = 0; player < 4; player++) {
    wall = replaceBonusTiles(hands, bonusTiles, player, wall);
  }

  return { hands, bonusTiles, wall };
}

function replaceBonusTiles(
  hands: Tile[][],
  bonusTiles: Tile[][],
  player: number,
  wall: Wall,
): Wall {
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = hands[player].length - 1; i >= 0; i--) {
      if (hands[player][i].kind === TileKind.Bonus) {
        bonusTiles[player].push(hands[player][i]);
        hands[player].splice(i, 1);
        const draw = drawFromDead(wall);
        if (!draw) throw new Error('Dead wall exhausted');
        hands[player].push(draw.tile);
        wall = draw.wall;
        changed = true;
      }
    }
  }
  return wall;
}
