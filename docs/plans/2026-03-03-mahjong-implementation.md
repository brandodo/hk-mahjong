# Hong Kong Mahjong — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a playable Hong Kong Mahjong game with AI opponents in Expo/React Native.

**Architecture:** Pure TypeScript game engine (no UI deps) handles all rules, state, scoring. React Native UI renders state and captures input. Zustand bridges engine state to UI. AI players plug into the same interface as human players.

**Tech Stack:** Expo (SDK 52), Expo Router, TypeScript, Zustand, React Native Reanimated, Jest

**Progress:** All 28 tasks completed. 100 tests passing across 14 suites.

**Phases:**
- Phase 1 (Tasks 1-4): Project setup + Core types + Tile system ✅
- Phase 2 (Tasks 5-8): Game state machine — wall, deal, turns, discard/draw ✅
- Phase 3 (Tasks 9-11): Calling (chi/pong/kong) + Win detection ✅
- Phase 4 (Tasks 12-14): Faan scoring system ✅
- Phase 5 (Tasks 15-17): Navigation + Home screen + Settings ✅
- Phase 6 (Tasks 18-22): Game board UI — hand, discards, melds, action prompts ✅
- Phase 7 (Tasks 23-25): AI players (Easy, Medium, Hard) ✅
- Phase 8 (Tasks 26-28): Full game loop — rounds, wind rotation, scoring settlement ✅
- Phase 9 (Tasks 29+): Online multiplayer (Supabase) — future phase

---

## Phase 1: Project Setup + Core Types

### Task 1: Scaffold Expo Project ✅

**Files:**
- Create: `hk-mahjong/` (project root via `create-expo-app`)
- Modify: `package.json` (add deps)
- Modify: `tsconfig.json` (path aliases)
- Modify: `app.json`

**Step 1: Create Expo project**

```bash
cd /var/home/bong
npx create-expo-app@latest hk-mahjong --template blank-typescript
```

**Step 2: Install core dependencies**

```bash
cd /var/home/bong/hk-mahjong
npx expo install zustand expo-router react-native-reanimated react-native-screens react-native-safe-area-context expo-linking expo-constants expo-status-bar
```

**Step 3: Install dev dependencies**

```bash
npm install -D jest @types/jest ts-jest @testing-library/react-native @testing-library/jest-native
```

**Step 4: Configure path aliases in tsconfig.json**

Add to `compilerOptions`:
```json
{
  "baseUrl": ".",
  "paths": {
    "@engine/*": ["src/engine/*"],
    "@store/*": ["src/store/*"],
    "@components/*": ["src/components/*"],
    "@utils/*": ["src/utils/*"]
  }
}
```

**Step 5: Configure Expo Router**

Update `app.json` to set `scheme` and entry point. Create `app/` directory with `_layout.tsx`.

**Step 6: Create directory structure**

```
src/
  engine/        # Pure TS game logic
  store/         # Zustand stores
  components/    # React Native components
  utils/         # Helpers
  types/         # Shared types
  ai/            # AI player logic
app/             # Expo Router screens
__tests__/
  engine/
  ai/
```

**Step 7: Configure Jest**

Create `jest.config.js`:
```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  moduleNameMapper: {
    '^@engine/(.*)$': '<rootDir>/src/engine/$1',
    '^@store/(.*)$': '<rootDir>/src/store/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@ai/(.*)$': '<rootDir>/src/ai/$1',
  },
};
```

**Step 8: Verify setup**

```bash
npx expo start # should launch without errors — ctrl+c
npx jest --passWithNoTests # should pass
```

**Step 9: Commit**

```bash
git init && git add -A && git commit -m "chore: scaffold Expo project with deps and directory structure"
```

---

### Task 2: Define Tile Types and Constants ✅

**Files:**
- Create: `src/engine/tiles.ts`
- Test: `__tests__/engine/tiles.test.ts`

**Step 1: Write failing test for tile creation**

```typescript
// __tests__/engine/tiles.test.ts
import { createTileSet, Suit, TileKind, type Tile } from '@engine/tiles';

describe('Tile types', () => {
  test('full tile set has 144 tiles', () => {
    const tiles = createTileSet();
    expect(tiles).toHaveLength(144);
  });

  test('has 108 suited tiles (3 suits x 9 ranks x 4 copies)', () => {
    const tiles = createTileSet();
    const suited = tiles.filter(t => t.kind === TileKind.Suited);
    expect(suited).toHaveLength(108);
  });

  test('has 16 wind tiles', () => {
    const tiles = createTileSet();
    const winds = tiles.filter(t => t.kind === TileKind.Wind);
    expect(winds).toHaveLength(16);
  });

  test('has 12 dragon tiles', () => {
    const tiles = createTileSet();
    const dragons = tiles.filter(t => t.kind === TileKind.Dragon);
    expect(dragons).toHaveLength(12);
  });

  test('has 8 bonus tiles (4 flowers + 4 seasons)', () => {
    const tiles = createTileSet();
    const bonus = tiles.filter(t => t.kind === TileKind.Bonus);
    expect(bonus).toHaveLength(8);
  });

  test('each tile has a unique id', () => {
    const tiles = createTileSet();
    const ids = tiles.map(t => t.id);
    expect(new Set(ids).size).toBe(144);
  });
});
```

**Step 2: Run test — expect FAIL**

```bash
npx jest __tests__/engine/tiles.test.ts
```

**Step 3: Implement tiles.ts**

```typescript
// src/engine/tiles.ts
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
```

**Step 4: Run test — expect PASS**

```bash
npx jest __tests__/engine/tiles.test.ts
```

**Step 5: Commit**

```bash
git add src/engine/tiles.ts __tests__/engine/tiles.test.ts
git commit -m "feat: define tile types and createTileSet with 144 HK mahjong tiles"
```

---

### Task 3: Wall Building and Shuffling ✅

**Files:**
- Create: `src/engine/wall.ts`
- Test: `__tests__/engine/wall.test.ts`

**Step 1: Write failing test**

```typescript
// __tests__/engine/wall.test.ts
import { buildWall, type Wall } from '@engine/wall';
import { createTileSet } from '@engine/tiles';

describe('Wall', () => {
  test('wall contains all 144 tiles', () => {
    const wall = buildWall();
    const total = wall.live.length + wall.dead.length;
    expect(total).toBe(144);
  });

  test('dead wall has 14 tiles', () => {
    const wall = buildWall();
    expect(wall.dead).toHaveLength(14);
  });

  test('live wall has 130 tiles', () => {
    const wall = buildWall();
    expect(wall.live).toHaveLength(130);
  });

  test('wall is shuffled (not in creation order)', () => {
    const wall1 = buildWall(1);
    const wall2 = buildWall(2);
    const ids1 = wall1.live.map(t => t.id).join(',');
    const ids2 = wall2.live.map(t => t.id).join(',');
    expect(ids1).not.toBe(ids2);
  });

  test('same seed produces same wall', () => {
    const wall1 = buildWall(42);
    const wall2 = buildWall(42);
    expect(wall1.live.map(t => t.id)).toEqual(wall2.live.map(t => t.id));
  });
});
```

**Step 2: Run — expect FAIL**

**Step 3: Implement wall.ts**

```typescript
// src/engine/wall.ts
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
```

**Step 4: Run — expect PASS**

**Step 5: Commit**

```bash
git add src/engine/wall.ts __tests__/engine/wall.test.ts
git commit -m "feat: wall building with seeded shuffle, live/dead wall draws"
```

---

### Task 4: Dealing Tiles to Players ✅

**Files:**
- Create: `src/engine/deal.ts`
- Test: `__tests__/engine/deal.test.ts`

**Step 1: Write failing test**

```typescript
// __tests__/engine/deal.test.ts
import { dealTiles, type DealtHands } from '@engine/deal';
import { buildWall } from '@engine/wall';
import { TileKind } from '@engine/tiles';

describe('Dealing', () => {
  test('East gets 14 tiles, others get 13', () => {
    const result = dealTiles(buildWall(42));
    expect(result.hands[0]).toHaveLength(14); // East
    expect(result.hands[1]).toHaveLength(13); // South
    expect(result.hands[2]).toHaveLength(13); // West
    expect(result.hands[3]).toHaveLength(13); // North
  });

  test('bonus tiles are separated into bonus arrays', () => {
    const result = dealTiles(buildWall(42));
    for (let i = 0; i < 4; i++) {
      // No bonus tiles in hand
      const bonusInHand = result.hands[i].filter(t => t.kind === TileKind.Bonus);
      expect(bonusInHand).toHaveLength(0);
    }
  });

  test('total tiles dealt + remaining wall = 144', () => {
    const result = dealTiles(buildWall(42));
    const dealt = result.hands.flat().length + result.bonusTiles.flat().length;
    const remaining = result.wall.live.length + result.wall.dead.length;
    expect(dealt + remaining).toBe(144);
  });
});
```

**Step 2: Run — expect FAIL**

**Step 3: Implement deal.ts**

```typescript
// src/engine/deal.ts
import { type Tile, TileKind } from './tiles';
import { type Wall, drawFromLive, drawFromDead } from './wall';

export type DealtHands = {
  hands: [Tile[], Tile[], Tile[], Tile[]];
  bonusTiles: [Tile[], Tile[], Tile[], Tile[]];
  wall: Wall;
};

export function dealTiles(initialWall: Wall): DealtHands {
  let wall = initialWall;
  const hands: [Tile[], Tile[], Tile[], Tile[]] = [[], [], [], []];
  const bonusTiles: [Tile[], Tile[], Tile[], Tile[]] = [[], [], [], []];

  // Deal 4 tiles at a time, 3 rounds = 12 each
  for (let round = 0; round < 3; round++) {
    for (let player = 0; player < 4; player++) {
      for (let i = 0; i < 4; i++) {
        const draw = drawFromLive(wall);
        if (!draw) throw new Error('Wall exhausted during deal');
        hands[player].push(draw.tile);
        wall = draw.wall;
      }
    }
  }

  // East gets 2 more, others get 1 more
  // East's 13th and 14th
  for (let i = 0; i < 2; i++) {
    const draw = drawFromLive(wall);
    if (!draw) throw new Error('Wall exhausted during deal');
    hands[0].push(draw.tile);
    wall = draw.wall;
  }
  // South, West, North get 1 each
  for (let player = 1; player < 4; player++) {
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
```

**Step 4: Run — expect PASS**

**Step 5: Commit**

```bash
git add src/engine/deal.ts __tests__/engine/deal.test.ts
git commit -m "feat: deal tiles to 4 players, replace bonus tiles from dead wall"
```

---

## Phase 2: Game State Machine

### Task 5: Game State Types ✅

**Files:**
- Create: `src/engine/gameState.ts`

**Step 1: Define core game state types**

```typescript
// src/engine/gameState.ts
import { type Tile, Wind } from './tiles';
import { type Wall } from './wall';

export enum GamePhase {
  Drawing = 'drawing',       // Active player must draw
  Discarding = 'discarding', // Active player must discard
  CallWindow = 'call_window', // Other players can call the discard
  Finished = 'finished',
}

export enum MeldType {
  Chow = 'chow',
  Pong = 'pong',
  Kong = 'kong',
  ConcealedKong = 'concealed_kong',
}

export type Meld = {
  type: MeldType;
  tiles: Tile[];
  fromPlayer?: number; // who discarded the claimed tile (undefined for concealed kong)
};

export type PlayerState = {
  hand: Tile[];         // concealed tiles
  melds: Meld[];        // exposed/concealed melds
  bonusTiles: Tile[];   // flowers/seasons
  discards: Tile[];     // tiles this player discarded
};

export type GameState = {
  phase: GamePhase;
  wall: Wall;
  players: [PlayerState, PlayerState, PlayerState, PlayerState];
  activePlayer: number;             // 0-3 (seat index, 0=East)
  prevailingWind: Wind;             // current round wind
  seatWinds: [Wind, Wind, Wind, Wind]; // wind assigned to each seat
  dealerIndex: number;              // which seat is dealer
  turnNumber: number;
  lastDiscard: { tile: Tile; player: number } | null;
  currentDraw: Tile | null;         // tile just drawn (before discard decision)
  winner: number | null;
  winningTile: Tile | null;
  selfDrawn: boolean;
};

export type GameAction =
  | { type: 'draw' }
  | { type: 'discard'; tileId: string }
  | { type: 'chow'; tiles: [string, string] }  // 2 tile IDs from hand
  | { type: 'pong' }
  | { type: 'kong' }                            // kong from discard
  | { type: 'concealed_kong'; tileId: string }  // declare concealed kong
  | { type: 'add_kong'; tileId: string }         // add to existing pong
  | { type: 'win' }
  | { type: 'pass' };
```

**Step 2: Commit**

```bash
git add src/engine/gameState.ts
git commit -m "feat: define game state, player state, and action types"
```

---

### Task 6: Game Initialization ✅

**Files:**
- Create: `src/engine/game.ts`
- Test: `__tests__/engine/game.test.ts`

**Step 1: Write failing test**

```typescript
// __tests__/engine/game.test.ts
import { initGame } from '@engine/game';
import { GamePhase } from '@engine/gameState';
import { Wind } from '@engine/tiles';

describe('initGame', () => {
  test('creates a game with 4 players', () => {
    const state = initGame({ seed: 42 });
    expect(state.players).toHaveLength(4);
  });

  test('East (player 0) has 14 tiles, others have 13', () => {
    const state = initGame({ seed: 42 });
    expect(state.players[0].hand).toHaveLength(14);
    expect(state.players[1].hand).toHaveLength(13);
    expect(state.players[2].hand).toHaveLength(13);
    expect(state.players[3].hand).toHaveLength(13);
  });

  test('starts in Discarding phase (East discards first)', () => {
    const state = initGame({ seed: 42 });
    expect(state.phase).toBe(GamePhase.Discarding);
    expect(state.activePlayer).toBe(0);
  });

  test('prevailing wind starts as East', () => {
    const state = initGame({ seed: 42 });
    expect(state.prevailingWind).toBe(Wind.East);
  });
});
```

**Step 2: Run — expect FAIL**

**Step 3: Implement initGame in game.ts**

```typescript
// src/engine/game.ts
import { type GameState, GamePhase, type PlayerState } from './gameState';
import { Wind } from './tiles';
import { buildWall } from './wall';
import { dealTiles } from './deal';

export type GameOptions = {
  seed?: number;
  minFaan?: number; // default 3
};

export function initGame(options: GameOptions = {}): GameState {
  const wall = buildWall(options.seed);
  const { hands, bonusTiles, wall: remainingWall } = dealTiles(wall);

  const players = hands.map((hand, i) => ({
    hand,
    melds: [],
    bonusTiles: bonusTiles[i],
    discards: [],
  })) as [PlayerState, PlayerState, PlayerState, PlayerState];

  return {
    phase: GamePhase.Discarding, // East has 14 tiles, must discard
    wall: remainingWall,
    players,
    activePlayer: 0,
    prevailingWind: Wind.East,
    seatWinds: [Wind.East, Wind.South, Wind.West, Wind.North],
    dealerIndex: 0,
    turnNumber: 0,
    lastDiscard: null,
    currentDraw: null,
    winner: null,
    winningTile: null,
    selfDrawn: false,
  };
}
```

**Step 4: Run — expect PASS**

**Step 5: Commit**

```bash
git add src/engine/game.ts __tests__/engine/game.test.ts
git commit -m "feat: initGame creates starting game state with dealt hands"
```

---

### Task 7: Discard and Draw Actions ✅

**Files:**
- Modify: `src/engine/game.ts`
- Test: `__tests__/engine/game.test.ts` (add tests)

**Step 1: Write failing tests for discard + draw**

```typescript
// append to __tests__/engine/game.test.ts
import { applyAction } from '@engine/game';

describe('applyAction — discard', () => {
  test('discarding moves tile from hand to discard pile', () => {
    const state = initGame({ seed: 42 });
    const tileToDiscard = state.players[0].hand[0];
    const next = applyAction(state, { type: 'discard', tileId: tileToDiscard.id });
    expect(next.players[0].hand).toHaveLength(13);
    expect(next.players[0].discards).toHaveLength(1);
    expect(next.players[0].discards[0].id).toBe(tileToDiscard.id);
  });

  test('after discard, enters CallWindow phase', () => {
    const state = initGame({ seed: 42 });
    const tileToDiscard = state.players[0].hand[0];
    const next = applyAction(state, { type: 'discard', tileId: tileToDiscard.id });
    expect(next.phase).toBe(GamePhase.CallWindow);
    expect(next.lastDiscard?.tile.id).toBe(tileToDiscard.id);
  });
});

describe('applyAction — draw', () => {
  test('draw takes tile from live wall', () => {
    let state = initGame({ seed: 42 });
    // East discards
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    // All pass
    state = applyAction(state, { type: 'pass' });
    // South draws — should be in Drawing phase
    expect(state.phase).toBe(GamePhase.Drawing);
    const wallBefore = state.wall.live.length;
    state = applyAction(state, { type: 'draw' });
    expect(state.players[1].hand).toHaveLength(14);
    expect(state.wall.live.length).toBe(wallBefore - 1);
    expect(state.phase).toBe(GamePhase.Discarding);
  });
});
```

**Step 2: Run — expect FAIL**

**Step 3: Implement applyAction for draw/discard/pass**

Add to `src/engine/game.ts`:

```typescript
import { drawFromLive } from './wall';

export function applyAction(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'discard': return handleDiscard(state, action.tileId);
    case 'draw': return handleDraw(state);
    case 'pass': return handlePass(state);
    case 'pong': return handlePong(state);
    case 'chow': return handleChow(state, action.tiles);
    case 'kong': return handleKong(state);
    case 'concealed_kong': return handleConcealedKong(state, action.tileId);
    case 'add_kong': return handleAddKong(state, action.tileId);
    case 'win': return handleWin(state);
    default: return state;
  }
}

function handleDiscard(state: GameState, tileId: string): GameState {
  const player = state.players[state.activePlayer];
  const tileIdx = player.hand.findIndex(t => t.id === tileId);
  if (tileIdx === -1) throw new Error('Tile not in hand');

  const tile = player.hand[tileIdx];
  const newHand = [...player.hand];
  newHand.splice(tileIdx, 1);

  const newPlayers = [...state.players] as GameState['players'];
  newPlayers[state.activePlayer] = {
    ...player,
    hand: newHand,
    discards: [...player.discards, tile],
  };

  return {
    ...state,
    players: newPlayers,
    phase: GamePhase.CallWindow,
    lastDiscard: { tile, player: state.activePlayer },
    currentDraw: null,
  };
}

function handlePass(state: GameState): GameState {
  if (state.phase !== GamePhase.CallWindow) return state;
  // Move to next player's draw phase
  const nextPlayer = (state.lastDiscard!.player + 1) % 4;
  return {
    ...state,
    phase: GamePhase.Drawing,
    activePlayer: nextPlayer,
  };
}

function handleDraw(state: GameState): GameState {
  if (state.phase !== GamePhase.Drawing) throw new Error('Not in drawing phase');
  const result = drawFromLive(state.wall);
  if (!result) {
    return { ...state, phase: GamePhase.Finished }; // wall exhausted = draw game
  }

  const newPlayers = [...state.players] as GameState['players'];
  newPlayers[state.activePlayer] = {
    ...state.players[state.activePlayer],
    hand: [...state.players[state.activePlayer].hand, result.tile],
  };

  return {
    ...state,
    wall: result.wall,
    players: newPlayers,
    phase: GamePhase.Discarding,
    currentDraw: result.tile,
    turnNumber: state.turnNumber + 1,
  };
}

// Stubs — implemented in Task 9
function handlePong(state: GameState): GameState { return state; }
function handleChow(state: GameState, tiles: [string, string]): GameState { return state; }
function handleKong(state: GameState): GameState { return state; }
function handleConcealedKong(state: GameState, tileId: string): GameState { return state; }
function handleAddKong(state: GameState, tileId: string): GameState { return state; }
function handleWin(state: GameState): GameState { return state; }
```

**Step 4: Run — expect PASS**

**Step 5: Commit**

```bash
git add src/engine/game.ts __tests__/engine/game.test.ts
git commit -m "feat: discard, draw, and pass actions with turn cycling"
```

---

### Task 8: Turn Cycle Integration Test ✅

**Files:**
- Test: `__tests__/engine/turnCycle.test.ts`

**Step 1: Write integration test for a full turn cycle**

```typescript
// __tests__/engine/turnCycle.test.ts
import { initGame, applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';

describe('Turn cycle', () => {
  test('full turn: East discards → pass → South draws → South discards → pass → West draws', () => {
    let state = initGame({ seed: 42 });

    // East discards first tile
    expect(state.activePlayer).toBe(0);
    expect(state.phase).toBe(GamePhase.Discarding);
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(state.phase).toBe(GamePhase.CallWindow);

    // All pass
    state = applyAction(state, { type: 'pass' });
    expect(state.phase).toBe(GamePhase.Drawing);
    expect(state.activePlayer).toBe(1); // South

    // South draws
    state = applyAction(state, { type: 'draw' });
    expect(state.phase).toBe(GamePhase.Discarding);
    expect(state.players[1].hand).toHaveLength(14);

    // South discards
    state = applyAction(state, { type: 'discard', tileId: state.players[1].hand[0].id });
    expect(state.phase).toBe(GamePhase.CallWindow);

    // All pass
    state = applyAction(state, { type: 'pass' });
    expect(state.activePlayer).toBe(2); // West
    expect(state.phase).toBe(GamePhase.Drawing);
  });
});
```

**Step 2: Run — expect PASS (uses already-implemented code)**

**Step 3: Commit**

```bash
git add __tests__/engine/turnCycle.test.ts
git commit -m "test: integration test for full turn cycle"
```

---

## Phase 3: Calling + Win Detection

### Task 9: Pong, Chow, Kong Calling ✅

**Files:**
- Modify: `src/engine/game.ts` (replace stubs)
- Test: `__tests__/engine/calling.test.ts`

**Step 1: Write failing tests for calling**

```typescript
// __tests__/engine/calling.test.ts
import { initGame, applyAction } from '@engine/game';
import { GamePhase, MeldType } from '@engine/gameState';
import { type Tile, TileKind, Suit, tilesMatch } from '@engine/tiles';

// Helper: set up a game state where a specific player has specific tiles
// We'll need a helper to inject tiles for testability
import { createTestState } from './helpers';

describe('Pong', () => {
  test('player can pong a discarded tile if they have 2 matching tiles', () => {
    // Create state where player 1 has two bamboo-1 and player 0 discards bamboo-1
    const state = createTestState({
      hands: [
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c2', 'c3', 'c4', 'c5'],
        ['b1', 'b1', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'we', 'we', 'ws', 'ws'],
      ],
    });

    // East discards b1
    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(afterDiscard.phase).toBe(GamePhase.CallWindow);

    // South pongs
    const afterPong = applyAction(afterDiscard, { type: 'pong' });
    expect(afterPong.players[1].melds).toHaveLength(1);
    expect(afterPong.players[1].melds[0].type).toBe(MeldType.Pong);
    expect(afterPong.players[1].melds[0].tiles).toHaveLength(3);
    expect(afterPong.phase).toBe(GamePhase.Discarding);
    expect(afterPong.activePlayer).toBe(1);
  });
});
```

Due to plan length, the calling tests and implementation will follow the same pattern:
- `handlePong`: find 2 matching tiles in caller's hand, remove them, create Pong meld with the discarded tile, set caller as active, phase → Discarding
- `handleChow`: validate caller is next in turn, find the 2 specified tiles forming a sequence with the discard, create Chow meld
- `handleKong`: find 3 matching tiles in caller's hand, create Kong meld, draw replacement from dead wall

**Step 2: Implement test helper**

```typescript
// __tests__/engine/helpers.ts
import { type GameState, GamePhase, type PlayerState } from '@engine/gameState';
import { type Tile, TileKind, Suit, Wind, Dragon, BonusType } from '@engine/tiles';
import { type Wall } from '@engine/wall';

// Parse short tile notation to create tiles
export function parseTile(notation: string, id: string): Tile {
  const suit = notation[0];
  const val = notation.slice(1);

  if (suit === 'b' || suit === 'c' || suit === 'd') {
    if (/^\d$/.test(val)) {
      const suitMap: Record<string, Suit> = { b: Suit.Bamboo, c: Suit.Characters, d: Suit.Dots };
      return { id, kind: TileKind.Suited, suit: suitMap[suit], rank: Number(val), copy: 0 };
    }
  }

  if (suit === 'w') {
    const windMap: Record<string, Wind> = { e: Wind.East, s: Wind.South, w: Wind.West, n: Wind.North };
    return { id, kind: TileKind.Wind, wind: windMap[val], copy: 0 };
  }

  if (suit === 'd') {
    const dragonMap: Record<string, Dragon> = { r: Dragon.Red, g: Dragon.Green, w: Dragon.White };
    return { id, kind: TileKind.Dragon, dragon: dragonMap[val], copy: 0 };
  }

  throw new Error(`Unknown tile: ${notation}`);
}

export function createTestState(opts: { hands: string[][] }): GameState {
  let nextId = 0;
  const players = opts.hands.map(hand => ({
    hand: hand.map(n => parseTile(n, String(nextId++))),
    melds: [],
    bonusTiles: [],
    discards: [],
  })) as [PlayerState, PlayerState, PlayerState, PlayerState];

  // Create a dummy wall with remaining tiles
  const wallTiles: Tile[] = [];
  for (let i = 0; i < 80; i++) {
    wallTiles.push(parseTile('d9', String(nextId++)));
  }

  return {
    phase: GamePhase.Discarding,
    wall: { live: wallTiles.slice(14), dead: wallTiles.slice(0, 14) },
    players,
    activePlayer: 0,
    prevailingWind: Wind.East,
    seatWinds: [Wind.East, Wind.South, Wind.West, Wind.North],
    dealerIndex: 0,
    turnNumber: 0,
    lastDiscard: null,
    currentDraw: null,
    winner: null,
    winningTile: null,
    selfDrawn: false,
  };
}
```

**Step 3: Implement calling handlers in game.ts** (replace stubs)

Full Pong/Chow/Kong implementations using `tilesMatch` for matching, removing tiles from hand, creating melds.

**Step 4: Run — expect PASS**

**Step 5: Commit**

```bash
git add src/engine/game.ts __tests__/engine/calling.test.ts __tests__/engine/helpers.ts
git commit -m "feat: pong, chow, kong calling with meld creation"
```

---

### Task 10: Win Detection — Hand Validation ✅

**Files:**
- Create: `src/engine/winDetection.ts`
- Test: `__tests__/engine/winDetection.test.ts`

**Step 1: Write failing tests**

```typescript
// __tests__/engine/winDetection.test.ts
import { isWinningHand } from '@engine/winDetection';

describe('Win detection', () => {
  test('4 melds + 1 pair = win', () => {
    // b1b2b3 + b4b5b6 + b7b8b9 + c1c1c1 + c2c2
    expect(isWinningHand(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2'])).toBe(true);
  });

  test('13 orphans = win', () => {
    expect(isWinningHand(['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw','b1'])).toBe(true);
  });

  test('seven pairs = win', () => {
    expect(isWinningHand(['b1','b1','b2','b2','b3','b3','c1','c1','c2','c2','c3','c3','d1','d1'])).toBe(true);
  });

  test('incomplete hand = not win', () => {
    expect(isWinningHand(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c2','c3','c4','c5'])).toBe(false);
  });
});
```

**Step 2: Implement win detection**

The win detection algorithm:
1. Check for Thirteen Orphans (special hand)
2. Check for Seven Pairs (special hand)
3. Standard: recursively try to extract melds (3-of-a-kind or sequence) and a pair from 14 tiles. If all tiles can be grouped into 4 melds + 1 pair, it's a win.

```typescript
// src/engine/winDetection.ts
// Uses tile notation strings for the core algorithm, converts from Tile objects at the interface

export function isWinningHand(tileNotations: string[]): boolean {
  if (tileNotations.length !== 14) return false;
  if (checkThirteenOrphans(tileNotations)) return true;
  if (checkSevenPairs(tileNotations)) return true;
  return checkStandardHand(tileNotations);
}

function checkThirteenOrphans(tiles: string[]): boolean {
  const required = ['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw'];
  const counts = new Map<string, number>();
  tiles.forEach(t => counts.set(t, (counts.get(t) || 0) + 1));
  const hasAll = required.every(r => (counts.get(r) || 0) >= 1);
  if (!hasAll) return false;
  // 14th tile must be one of the 13 (forming a pair)
  return required.some(r => (counts.get(r) || 0) >= 2);
}

function checkSevenPairs(tiles: string[]): boolean {
  const counts = new Map<string, number>();
  tiles.forEach(t => counts.set(t, (counts.get(t) || 0) + 1));
  const pairs = [...counts.values()].filter(c => c === 2);
  return pairs.length === 7;
}

function checkStandardHand(tiles: string[]): boolean {
  const sorted = [...tiles].sort();
  return tryMelds(sorted, 0, false);
}

function tryMelds(tiles: string[], meldsFound: number, hasPair: boolean): boolean {
  if (tiles.length === 0) return meldsFound === 4 && hasPair;

  // Try pair (if we don't have one yet)
  if (!hasPair && tiles.length >= 2 && tiles[0] === tiles[1]) {
    const remaining = tiles.slice(2);
    if (tryMelds(remaining, meldsFound, true)) return true;
  }

  // Try three-of-a-kind (pong)
  if (tiles.length >= 3 && tiles[0] === tiles[1] && tiles[1] === tiles[2]) {
    const remaining = tiles.slice(3);
    if (tryMelds(remaining, meldsFound + 1, hasPair)) return true;
  }

  // Try sequence (chow) — only for suited tiles
  if (tiles.length >= 3) {
    const first = tiles[0];
    const suit = first[0];
    const rank = Number(first.slice(1));
    if (['b','c','d'].includes(suit) && !isNaN(rank)) {
      const second = `${suit}${rank + 1}`;
      const third = `${suit}${rank + 2}`;
      const idx2 = tiles.indexOf(second, 1);
      const idx3 = tiles.indexOf(third, idx2 > 0 ? idx2 + 1 : 1);
      if (idx2 > 0 && idx3 > 0) {
        const remaining = [...tiles];
        remaining.splice(idx3, 1);
        remaining.splice(idx2, 1);
        remaining.splice(0, 1);
        if (tryMelds(remaining, meldsFound + 1, hasPair)) return true;
      }
    }
  }

  return false;
}
```

**Step 3: Run — expect PASS**

**Step 4: Commit**

```bash
git add src/engine/winDetection.ts __tests__/engine/winDetection.test.ts
git commit -m "feat: win detection for standard, thirteen orphans, and seven pairs"
```

---

### Task 11: Wire Win Action into Game Engine ✅

**Files:**
- Modify: `src/engine/game.ts`
- Test: `__tests__/engine/game.test.ts` (add win tests)

Implement `handleWin` — validates the hand using `isWinningHand`, sets `winner`, `winningTile`, `selfDrawn`, transitions to `Finished`. Self-draw wins when `currentDraw` is set; discard wins during `CallWindow`.

**Commit message:** `feat: win action with self-draw and discard win`

---

## Phase 4: Faan Scoring

### Task 12: Faan Calculator — Basic Scoring Elements ✅

**Files:**
- Create: `src/engine/scoring.ts`
- Test: `__tests__/engine/scoring.test.ts`

Implement `calculateFaan(hand, melds, bonusTiles, seatWind, prevailingWind, selfDrawn)` returning a list of `{ name: string, faan: number }` and total faan.

Scoring elements to implement:
- All Chows (1), All Pongs (3), Concealed Hand (1), Self-Drawn (1)
- Dragon Pong (1 each), Seat Wind Pong (1), Prevailing Wind Pong (1)
- Half Flush (3), Full Flush (6)
- Flower/Season of own wind (1 each), All Flowers/Seasons (2)
- No Flowers or Seasons (1)

**Commit message:** `feat: faan calculator for basic scoring elements`

---

### Task 13: Faan Calculator — Special Hands ✅

**Files:**
- Modify: `src/engine/scoring.ts`
- Test: `__tests__/engine/scoring.test.ts` (add tests)

Add limit hands:
- Small/Big Three Dragons (5/8)
- Small Three Winds (6), Big Four Winds (13)
- All Honors (13), All Terminals (13)
- Thirteen Orphans (13), Nine Gates (13), All Kongs (13)
- Seven Pairs (4)

**Commit message:** `feat: special hand and limit hand faan scoring`

---

### Task 14: Faan-to-Points Conversion and Payment ✅

**Files:**
- Create: `src/engine/payment.ts`
- Test: `__tests__/engine/payment.test.ts`

```typescript
// src/engine/payment.ts
export function faanToPoints(faan: number): number {
  if (faan <= 0) return 1;
  if (faan <= 3) return 8;
  if (faan <= 6) return 16;
  if (faan <= 9) return 32;
  if (faan <= 12) return 64;
  return 128; // limit
}

export type PaymentResult = {
  payments: [number, number, number, number]; // positive = gain, negative = loss
};

export function calculatePayment(
  winner: number,
  discarder: number | null, // null = self-drawn
  faan: number,
): PaymentResult {
  const points = faanToPoints(faan);
  const payments: [number, number, number, number] = [0, 0, 0, 0];

  if (discarder != null) {
    // Discard win: discarder pays double, others pay single
    for (let i = 0; i < 4; i++) {
      if (i === winner) continue;
      if (i === discarder) {
        payments[i] = -points * 2;
      } else {
        payments[i] = -points;
      }
    }
  } else {
    // Self-drawn: all others pay double
    for (let i = 0; i < 4; i++) {
      if (i === winner) continue;
      payments[i] = -points * 2;
    }
  }

  payments[winner] = -(payments[0] + payments[1] + payments[2] + payments[3]) + payments[winner] * 2;
  // Simpler: winner gets sum of what others lose
  let winnerGain = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== winner) winnerGain += Math.abs(payments[i]);
  }
  payments[winner] = winnerGain;

  return { payments };
}
```

**Commit message:** `feat: faan-to-points conversion and payment calculation`

---

## Phase 5: Navigation + Screens

### Task 15: Expo Router Layout + Home Screen ✅

**Files:**
- Create: `app/_layout.tsx`
- Create: `app/index.tsx` (Home screen)
- Create: `src/components/MenuButton.tsx`

Home screen with buttons: "Play vs AI", "Settings", centered on a dark green felt background.

**Commit message:** `feat: home screen with navigation buttons`

---

### Task 16: Settings Screen ✅

**Files:**
- Create: `app/settings.tsx`
- Create: `src/store/settingsStore.ts`

Zustand store for settings: difficulty (easy/medium/hard), minFaan (1-5), soundEnabled, autoPass. Settings screen with toggles/pickers.

**Commit message:** `feat: settings screen with Zustand store`

---

### Task 17: Game Store (Zustand) ✅

**Files:**
- Create: `src/store/gameStore.ts`
- Test: `__tests__/store/gameStore.test.ts`

Zustand store wrapping the game engine:
```typescript
type GameStore = {
  state: GameState | null;
  startGame: (options: GameOptions) => void;
  dispatch: (action: GameAction) => void;
};
```

**Commit message:** `feat: Zustand game store bridging engine to UI`

---

## Phase 6: Game Board UI

### Task 18: Tile Component ✅

**Files:**
- Create: `src/components/Tile.tsx`

Renders a single tile — shows face (suit symbol + rank) for player's tiles, shows back for opponents. Uses `View` + `Text` with styled backgrounds (ivory face, green back). Tap handler for selection.

**Commit message:** `feat: Tile component with face/back rendering`

---

### Task 19: Player Hand Component ✅

**Files:**
- Create: `src/components/PlayerHand.tsx`

Horizontal scrollable row of Tile components for the local player's hand. Selected tile lifts up slightly. Tap to select, tap again to discard.

**Commit message:** `feat: PlayerHand component with tap-to-select-and-discard`

---

### Task 20: Game Board Screen — Layout ✅

**Files:**
- Create: `app/game.tsx`
- Create: `src/components/GameBoard.tsx`
- Create: `src/components/OpponentHand.tsx`
- Create: `src/components/DiscardPool.tsx`
- Create: `src/components/MeldDisplay.tsx`
- Create: `src/components/GameInfo.tsx`

Top-down layout:
- Top: opponent (across) — row of tile backs
- Left/Right: opponents — vertical column of tile backs
- Center: DiscardPool (grid of discarded tiles) + GameInfo (wind, wall count, turn)
- Bottom: local player's hand + melds

**Commit message:** `feat: game board layout with opponent hands, discard pool, game info`

---

### Task 21: Action Prompt Overlay ✅

**Files:**
- Create: `src/components/ActionPrompt.tsx`

When in CallWindow phase and local player can act, shows overlay with buttons: Chi / Pong / Kong / Win / Pass. When in Discarding phase, shows "Your turn — tap a tile to discard".

**Commit message:** `feat: action prompt overlay for call/discard decisions`

---

### Task 22: Wire Game Screen to Store + Engine ✅

**Files:**
- Modify: `app/game.tsx`
- Modify: `src/store/gameStore.ts`

Connect GameBoard to Zustand store. On "Play vs AI" tap from home → navigate to `/game`, which calls `startGame()`. Local player is always seat 0 (East first). Render state from store. Dispatch actions on user input.

**Commit message:** `feat: connect game screen to Zustand store and engine`

---

## Phase 7: AI Players

### Task 23: AI Player Interface + Easy AI ✅

**Files:**
- Create: `src/ai/types.ts`
- Create: `src/ai/easyAI.ts`
- Create: `src/ai/shanten.ts`
- Test: `__tests__/ai/easyAI.test.ts`
- Test: `__tests__/ai/shanten.test.ts`

Shanten calculator (distance to tenpai). Easy AI: calculates shanten, picks a random discard from the bottom 50% of tile rankings ~30% of the time, otherwise optimal. No defensive play. Calls aggressively.

**Commit message:** `feat: shanten calculator and Easy AI opponent`

---

### Task 24: Medium + Hard AI ✅

**Files:**
- Create: `src/ai/mediumAI.ts`
- Create: `src/ai/hardAI.ts`
- Test: `__tests__/ai/mediumAI.test.ts`

Medium: accurate shanten, basic defense (avoids tiles opponents called for), considers faan value.
Hard: tracks all discards, models opponent hands, defensive safe-tile logic.

**Commit message:** `feat: Medium and Hard AI with defensive play`

---

### Task 25: AI Turn Loop Integration ✅

**Files:**
- Modify: `src/store/gameStore.ts`

After each state transition, check if the next active player is AI. If so, schedule AI action after a random delay (0.5-1.5s). AI evaluates call opportunities during CallWindow. Runs the appropriate AI based on settings.difficulty.

**Commit message:** `feat: AI turn loop with delayed actions integrated into game store`

---

## Phase 8: Full Game Loop

### Task 26: Round + Wind Rotation ✅

**Files:**
- Modify: `src/engine/game.ts`
- Create: `src/engine/round.ts`
- Test: `__tests__/engine/round.test.ts`

Track round state: current hand number, dealer rotation. After a hand finishes: if dealer won, dealer stays; otherwise rotate. After 4 hands in a round, advance prevailing wind. Full game = 4 wind rounds (16 hands minimum).

**Commit message:** `feat: round management with wind rotation and dealer tracking`

---

### Task 27: End-of-Hand Scoring Screen ✅

**Files:**
- Create: `src/components/ScoringOverlay.tsx`

Shows winning hand, faan breakdown (list of scoring elements), total faan, point payments. "Next Hand" button.

**Commit message:** `feat: end-of-hand scoring overlay with faan breakdown`

---

### Task 28: Game Over Screen ✅

**Files:**
- Create: `app/results.tsx`
- Create: `src/components/GameResults.tsx`

Shows final scores for all 4 players, winner highlight. "Play Again" and "Home" buttons.

**Commit message:** `feat: game over results screen with final scores`

---

## Phase 9: Online Multiplayer (Future)

> Tasks 29+ — Supabase auth, lobby, realtime game sync. To be planned after Phase 8 is complete and playable.

---

## Execution Order

Tasks 1-8 are the critical path — they produce a working engine with full turn cycles. Tasks 9-11 complete the rule set. Tasks 12-14 add scoring. Tasks 15-22 build the UI. Tasks 23-25 make it playable solo. Tasks 26-28 add the full game loop.

**Estimated tasks:** 28 (Phases 1-8)
