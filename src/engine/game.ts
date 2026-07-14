import { type GameState, GamePhase, type PlayerState, type GameAction, MeldType } from './gameState';
import { type Tile, Wind, tilesMatch, tileToString } from './tiles';
import { buildWall, drawFromLive, drawFromDead } from './wall';
import { dealTiles } from './deal';
import { meetsWinRequirement } from './winCheck';

export type GameOptions = {
  seed?: number;
  minFaan?: number; // default 3
};

function shuffleWinds(): [Wind, Wind, Wind, Wind] {
  const winds = [Wind.East, Wind.South, Wind.West, Wind.North] as Wind[];
  for (let i = winds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [winds[i], winds[j]] = [winds[j], winds[i]];
  }
  return winds as [Wind, Wind, Wind, Wind];
}

export function initGame(options: GameOptions = {}): GameState {
  const wall = buildWall(options.seed);
  // Seeded games are fully deterministic: East stays at seat 0.
  // Unseeded games randomize which seat holds each wind.
  const seatWinds: [Wind, Wind, Wind, Wind] = options.seed != null
    ? [Wind.East, Wind.South, Wind.West, Wind.North]
    : shuffleWinds();
  const dealerIndex = seatWinds.indexOf(Wind.East);

  const { hands, bonusTiles, wall: remainingWall } = dealTiles(wall, dealerIndex);

  const players = hands.map((hand, i): PlayerState => ({
    hand,
    melds: [],
    bonusTiles: bonusTiles[i],
    discards: [],
  })) as unknown as [PlayerState, PlayerState, PlayerState, PlayerState];

  return {
    phase: GamePhase.Discarding, // East has 14 tiles, must discard
    wall: remainingWall,
    players,
    activePlayer: dealerIndex,
    prevailingWind: Wind.East,
    seatWinds,
    dealerIndex,
    turnNumber: 0,
    discardSeq: 0,
    lastDiscard: null,
    currentDraw: null,
    winner: null,
    winningTile: null,
    selfDrawn: false,
    minFaan: options.minFaan ?? 3,
    lastDrawFromDeadWall: false,
    winContext: null,
    pendingKong: null,
  };
}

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
    case 'win': return handleWin(state, action.player);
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

  const nextSeq = state.discardSeq + 1;
  const newPlayers = [...state.players] as GameState['players'];
  newPlayers[state.activePlayer] = {
    ...player,
    hand: newHand,
    discards: [...player.discards, { tile, seq: nextSeq }],
  };

  return {
    ...state,
    players: newPlayers,
    phase: GamePhase.CallWindow,
    lastDiscard: { tile, player: state.activePlayer },
    currentDraw: null,
    discardSeq: nextSeq,
  };
}

function handlePass(state: GameState): GameState {
  if (state.phase !== GamePhase.CallWindow) return state;

  // Rob-the-kong window: nobody robbed, so complete the pending kong
  if (state.pendingKong && state.lastDiscard?.isKongRob) {
    const { player: kongPlayer, pongMeldIndex } = state.pendingKong;
    const kongTile = state.lastDiscard.tile;
    const player = state.players[kongPlayer];

    const drawResult = drawFromDead(state.wall);
    if (!drawResult) throw new Error('Dead wall exhausted');

    const newMelds = [...player.melds];
    newMelds[pongMeldIndex] = {
      type: MeldType.Kong,
      tiles: [...player.melds[pongMeldIndex].tiles, kongTile],
      fromPlayer: player.melds[pongMeldIndex].fromPlayer,
    };

    const newPlayers = [...state.players] as GameState['players'];
    newPlayers[kongPlayer] = {
      ...player,
      hand: [...player.hand, drawResult.tile],
      melds: newMelds,
    };

    return {
      ...state,
      wall: drawResult.wall,
      players: newPlayers,
      phase: GamePhase.Discarding,
      activePlayer: kongPlayer,
      lastDiscard: null,
      pendingKong: null,
      currentDraw: drawResult.tile,
      lastDrawFromDeadWall: true,
    };
  }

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
    lastDrawFromDeadWall: false,
    turnNumber: state.turnNumber + 1,
  };
}

function findMatchingTiles(hand: Tile[], target: Tile, count: number): number[] {
  const indices: number[] = [];
  for (let i = 0; i < hand.length && indices.length < count; i++) {
    if (tilesMatch(hand[i], target)) {
      indices.push(i);
    }
  }
  return indices.length === count ? indices : [];
}

/** Remove the claimed discard from the discarder's discard list and return updated players array */
function removeLastDiscard(players: GameState['players'], discarder: number, discardedTile: Tile): GameState['players'] {
  const newPlayers = [...players] as GameState['players'];
  const discarderDiscards = [...players[discarder].discards];
  // Remove the discard entry matching this tile (search from end)
  let idx = -1;
  for (let i = discarderDiscards.length - 1; i >= 0; i--) {
    if (discarderDiscards[i].tile.id === discardedTile.id) {
      idx = i;
      break;
    }
  }
  if (idx !== -1) {
    discarderDiscards.splice(idx, 1);
    newPlayers[discarder] = { ...players[discarder], discards: discarderDiscards };
  }
  return newPlayers;
}

function removeByIndices(arr: Tile[], indices: number[]): Tile[] {
  const sorted = [...indices].sort((a, b) => b - a); // remove from end first
  const result = [...arr];
  for (const idx of sorted) {
    result.splice(idx, 1);
  }
  return result;
}

function handlePong(state: GameState): GameState {
  if (state.phase !== GamePhase.CallWindow || !state.lastDiscard) return state;
  if (state.lastDiscard.isKongRob) return state; // only win is allowed during a rob window
  const discardedTile = state.lastDiscard.tile;
  const discarder = state.lastDiscard.player;

  // Find a player (not the discarder) who has 2 matching tiles
  for (let p = 0; p < 4; p++) {
    if (p === discarder) continue;
    const indices = findMatchingTiles(state.players[p].hand, discardedTile, 2);
    if (indices.length === 2) {
      const usedTiles = indices.map(i => state.players[p].hand[i]);
      const newHand = removeByIndices(state.players[p].hand, indices);

      const newPlayers = removeLastDiscard(state.players, discarder, discardedTile);
      newPlayers[p] = {
        ...newPlayers[p],
        hand: newHand,
        melds: [...state.players[p].melds, {
          type: MeldType.Pong,
          tiles: [...usedTiles, discardedTile],
          fromPlayer: discarder,
        }],
      };

      return {
        ...state,
        players: newPlayers,
        phase: GamePhase.Discarding,
        activePlayer: p,
        lastDiscard: null,
      };
    }
  }
  return state;
}

function handleChow(state: GameState, tileIds: [string, string]): GameState {
  if (state.phase !== GamePhase.CallWindow || !state.lastDiscard) return state;
  if (state.lastDiscard.isKongRob) return state; // only win is allowed during a rob window
  const discardedTile = state.lastDiscard.tile;
  const discarder = state.lastDiscard.player;

  // Only next player in turn order can chow
  const caller = (discarder + 1) % 4;
  const hand = state.players[caller].hand;

  const idx1 = hand.findIndex(t => t.id === tileIds[0]);
  const idx2 = hand.findIndex(t => t.id === tileIds[1]);
  if (idx1 === -1 || idx2 === -1) throw new Error('Chow tiles not in hand');

  const tile1 = hand[idx1];
  const tile2 = hand[idx2];

  // Validate they form a sequence with the discarded tile
  const allThree = [discardedTile, tile1, tile2];
  if (!isValidSequence(allThree)) throw new Error('Not a valid sequence');

  const newHand = removeByIndices(hand, [idx1, idx2].sort((a, b) => b - a));

  const newPlayers = removeLastDiscard(state.players, discarder, discardedTile);
  newPlayers[caller] = {
    ...newPlayers[caller],
    hand: newHand,
    melds: [...state.players[caller].melds, {
      type: MeldType.Chow,
      tiles: allThree,
      fromPlayer: discarder,
    }],
  };

  return {
    ...state,
    players: newPlayers,
    phase: GamePhase.Discarding,
    activePlayer: caller,
    lastDiscard: null,
  };
}

function isValidSequence(tiles: Tile[]): boolean {
  // All must be suited, same suit
  if (!tiles.every(t => t.kind === 'suited')) return false;
  const suited = tiles as Array<Tile & { suit: string; rank: number }>;
  if (new Set(suited.map(t => t.suit)).size !== 1) return false;
  const ranks = suited.map(t => t.rank).sort((a, b) => a - b);
  return ranks[1] === ranks[0] + 1 && ranks[2] === ranks[1] + 1;
}

function handleKong(state: GameState): GameState {
  if (state.phase !== GamePhase.CallWindow || !state.lastDiscard) return state;
  if (state.lastDiscard.isKongRob) return state; // only win is allowed during a rob window
  const discardedTile = state.lastDiscard.tile;
  const discarder = state.lastDiscard.player;

  // Find a player (not the discarder) who has 3 matching tiles
  for (let p = 0; p < 4; p++) {
    if (p === discarder) continue;
    const indices = findMatchingTiles(state.players[p].hand, discardedTile, 3);
    if (indices.length === 3) {
      const usedTiles = indices.map(i => state.players[p].hand[i]);
      const newHand = removeByIndices(state.players[p].hand, indices);

      // Draw replacement from dead wall
      const drawResult = drawFromDead(state.wall);
      if (!drawResult) throw new Error('Dead wall exhausted');
      newHand.push(drawResult.tile);

      const newPlayers = removeLastDiscard(state.players, discarder, discardedTile);
      newPlayers[p] = {
        ...newPlayers[p],
        hand: newHand,
        melds: [...state.players[p].melds, {
          type: MeldType.Kong,
          tiles: [...usedTiles, discardedTile],
          fromPlayer: discarder,
        }],
      };

      return {
        ...state,
        wall: drawResult.wall,
        players: newPlayers,
        phase: GamePhase.Discarding,
        activePlayer: p,
        lastDiscard: null,
        currentDraw: drawResult.tile,
        lastDrawFromDeadWall: true,
      };
    }
  }
  return state;
}

function handleConcealedKong(state: GameState, tileId: string): GameState {
  if (state.phase !== GamePhase.Discarding) return state;
  const player = state.players[state.activePlayer];
  const targetTile = player.hand.find(t => t.id === tileId);
  if (!targetTile) throw new Error('Tile not in hand');

  const indices = findMatchingTiles(player.hand, targetTile, 4);
  if (indices.length !== 4) throw new Error('Need 4 matching tiles for concealed kong');

  const usedTiles = indices.map(i => player.hand[i]);
  const newHand = removeByIndices(player.hand, indices);

  // Draw replacement from dead wall
  const drawResult = drawFromDead(state.wall);
  if (!drawResult) throw new Error('Dead wall exhausted');
  newHand.push(drawResult.tile);

  const newPlayers = [...state.players] as GameState['players'];
  newPlayers[state.activePlayer] = {
    ...player,
    hand: newHand,
    melds: [...player.melds, {
      type: MeldType.ConcealedKong,
      tiles: usedTiles,
    }],
  };

  return {
    ...state,
    wall: drawResult.wall,
    players: newPlayers,
    phase: GamePhase.Discarding,
    currentDraw: drawResult.tile,
    lastDrawFromDeadWall: true,
  };
}

function handleAddKong(state: GameState, tileId: string): GameState {
  if (state.phase !== GamePhase.Discarding) return state;
  const player = state.players[state.activePlayer];
  const tileIdx = player.hand.findIndex(t => t.id === tileId);
  if (tileIdx === -1) throw new Error('Tile not in hand');

  const tile = player.hand[tileIdx];

  // Find existing pong with matching tiles
  const pongIdx = player.melds.findIndex(
    m => m.type === MeldType.Pong && tilesMatch(m.tiles[0], tile)
  );
  if (pongIdx === -1) throw new Error('No matching pong to add to');

  const newHand = [...player.hand];
  newHand.splice(tileIdx, 1);

  // Robbing the kong (搶槓): if any other player can win on the added tile,
  // open a call window instead of completing the kong.
  for (let offset = 1; offset < 4; offset++) {
    const p = (state.activePlayer + offset) % 4;
    const other = state.players[p];
    const robContext = { robbedKong: true, lastTile: state.wall.live.length === 0 };
    if (meetsWinRequirement([...other.hand, tile], other.melds, other.bonusTiles, state, p, false, robContext)) {
      const newPlayers = [...state.players] as GameState['players'];
      newPlayers[state.activePlayer] = { ...player, hand: newHand };
      return {
        ...state,
        players: newPlayers,
        phase: GamePhase.CallWindow,
        lastDiscard: { tile, player: state.activePlayer, isKongRob: true },
        pendingKong: { player: state.activePlayer, tileId, pongMeldIndex: pongIdx },
        currentDraw: null,
      };
    }
  }

  // Draw replacement from dead wall
  const drawResult = drawFromDead(state.wall);
  if (!drawResult) throw new Error('Dead wall exhausted');
  newHand.push(drawResult.tile);

  const newMelds = [...player.melds];
  newMelds[pongIdx] = {
    type: MeldType.Kong,
    tiles: [...player.melds[pongIdx].tiles, tile],
    fromPlayer: player.melds[pongIdx].fromPlayer,
  };

  const newPlayers = [...state.players] as GameState['players'];
  newPlayers[state.activePlayer] = {
    ...player,
    hand: newHand,
    melds: newMelds,
  };

  return {
    ...state,
    wall: drawResult.wall,
    players: newPlayers,
    phase: GamePhase.Discarding,
    currentDraw: drawResult.tile,
    lastDrawFromDeadWall: true,
  };
}

function handleWin(state: GameState, claimant?: number): GameState {
  // Self-draw win: active player has 14 tiles in Discarding phase
  if (state.phase === GamePhase.Discarding) {
    if (claimant != null && claimant !== state.activePlayer) return state;
    const player = state.players[state.activePlayer];
    const winContext = {
      kongReplacement: !!state.lastDrawFromDeadWall,
      lastTile: state.wall.live.length === 0,
      robbedKong: false,
    };
    if (meetsWinRequirement(player.hand, player.melds, player.bonusTiles, state, state.activePlayer, true, winContext)) {
      return {
        ...state,
        phase: GamePhase.Finished,
        winner: state.activePlayer,
        winningTile: state.currentDraw,
        selfDrawn: true,
        winContext,
      };
    }
    return state;
  }

  // Discard win: during CallWindow, a player claims the discard to complete their hand.
  // (Also covers robbing the kong: the "discard" is the tile being added to a pong.)
  if (state.phase === GamePhase.CallWindow && state.lastDiscard) {
    const discardedTile = state.lastDiscard.tile;
    const discarder = state.lastDiscard.player;
    const winContext = {
      kongReplacement: false,
      lastTile: state.wall.live.length === 0,
      robbedKong: !!state.lastDiscard.isKongRob,
    };

    // If a claimant is given, only that seat may win. Otherwise scan in
    // turn order from the discarder's right (HK rule: closest to discarder wins).
    const candidates = claimant != null
      ? [claimant]
      : [1, 2, 3].map(offset => (discarder + offset) % 4);

    for (const p of candidates) {
      if (p === discarder) continue;
      const handWithDiscard = [...state.players[p].hand, discardedTile];
      if (meetsWinRequirement(handWithDiscard, state.players[p].melds, state.players[p].bonusTiles, state, p, false, winContext)) {
        const newPlayers = removeLastDiscard(state.players, discarder, discardedTile);
        // Add the claimed tile to the winner's hand so the Finished state
        // holds the full 14-tile winning hand (scoring & display depend on it)
        newPlayers[p] = {
          ...newPlayers[p],
          hand: [...newPlayers[p].hand, discardedTile],
        };
        return {
          ...state,
          players: newPlayers,
          phase: GamePhase.Finished,
          winner: p,
          winningTile: discardedTile,
          selfDrawn: false,
          winContext,
          pendingKong: null,
        };
      }
    }
  }

  return state;
}
