import { createTileSet, type Tile } from './tiles';

export type Wall = {
  live: Tile[];
  dead: Tile[];
};

/** Simple seeded PRNG (mulberry32) */
function seededRandom(seed: number): () => number {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function shuffle(arr: Tile[], rng: () => number): Tile[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildWall(seed?: number): Wall {
  const rng = seed != null ? seededRandom(seed) : Math.random;
  const tiles = shuffle(createTileSet(), rng);
  return {
    dead: tiles.slice(0, 14),
    live: tiles.slice(14),
  };
}

export function drawFromLive(wall: Wall): { tile: Tile; wall: Wall } | null {
  if (wall.live.length === 0) return null;
  const [tile, ...rest] = wall.live;
  return { tile, wall: { ...wall, live: rest } };
}

export function drawFromDead(wall: Wall): { tile: Tile; wall: Wall } | null {
  if (wall.dead.length === 0) return null;
  const [tile, ...rest] = wall.dead;
  // Replenish dead wall from end of live wall
  const newLive = wall.live.slice(0, -1);
  const replenish = wall.live.length > 0 ? [wall.live[wall.live.length - 1]] : [];
  return {
    tile,
    wall: { dead: [...rest, ...replenish], live: newLive },
  };
}
