import { type GameState, GamePhase, type PlayerState, type GameAction, MeldType } from './gameState';
import { type Tile, Wind, tilesMatch, tileToString } from './tiles';
import { buildWall, drawFromLive, drawFromDead } from './wall';
import { dealTiles } from './deal';
import { isWinningHandFromTiles } from './winDetection';

export type GameOptions = {
  seed?: number;
  minFaan?: number; // default 3
};

export function initGame(options: GameOptions = {}): GameState {
  const wall = buildWall(options.seed);
  const { hands, bonusTiles, wall: remainingWall } = dealTiles(wall);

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

function findMatchingTiles(hand: Tile[], target: Tile, count: number): number[] {
  const indices: number[] = [];
  for (let i = 0; i < hand.length && indices.length < count; i++) {
    if (tilesMatch(hand[i], target)) {
      indices.push(i);
    }
  }
  return indices.length === count ? indices : [];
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
  const discardedTile = state.lastDiscard.tile;
  const discarder = state.lastDiscard.player;

  // Find a player (not the discarder) who has 2 matching tiles
  for (let p = 0; p < 4; p++) {
    if (p === discarder) continue;
    const indices = findMatchingTiles(state.players[p].hand, discardedTile, 2);
    if (indices.length === 2) {
      const usedTiles = indices.map(i => state.players[p].hand[i]);
      const newHand = removeByIndices(state.players[p].hand, indices);

      const newPlayers = [...state.players] as GameState['players'];
      newPlayers[p] = {
        ...state.players[p],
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

  const newPlayers = [...state.players] as GameState['players'];
  newPlayers[caller] = {
    ...state.players[caller],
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

      const newPlayers = [...state.players] as GameState['players'];
      newPlayers[p] = {
        ...state.players[p],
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
  };
}

function handleWin(state: GameState): GameState {
  // Self-draw win: active player has 14 tiles in Discarding phase
  if (state.phase === GamePhase.Discarding) {
    const player = state.players[state.activePlayer];
    if (isWinningHandFromTiles(player.hand, player.melds)) {
      return {
        ...state,
        phase: GamePhase.Finished,
        winner: state.activePlayer,
        winningTile: state.currentDraw,
        selfDrawn: true,
      };
    }
    return state; // not a winning hand
  }

  // Discard win: during CallWindow, a player claims the discard to complete their hand
  if (state.phase === GamePhase.CallWindow && state.lastDiscard) {
    const discardedTile = state.lastDiscard.tile;
    const discarder = state.lastDiscard.player;

    // Check each player (not the discarder) if adding the discard completes their hand
    for (let p = 0; p < 4; p++) {
      if (p === discarder) continue;
      const handWithDiscard = [...state.players[p].hand, discardedTile];
      if (isWinningHandFromTiles(handWithDiscard, state.players[p].melds)) {
        return {
          ...state,
          phase: GamePhase.Finished,
          winner: p,
          winningTile: discardedTile,
          selfDrawn: false,
        };
      }
    }
  }

  return state;
}
