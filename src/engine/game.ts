import { type GameState, GamePhase, type PlayerState, type GameAction } from './gameState';
import { Wind } from './tiles';
import { buildWall } from './wall';
import { dealTiles } from './deal';
import { drawFromLive } from './wall';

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

// Stubs — implemented in Task 9
function handlePong(state: GameState): GameState { return state; }
function handleChow(state: GameState, _tiles: [string, string]): GameState { return state; }
function handleKong(state: GameState): GameState { return state; }
function handleConcealedKong(state: GameState, _tileId: string): GameState { return state; }
function handleAddKong(state: GameState, _tileId: string): GameState { return state; }
function handleWin(state: GameState): GameState { return state; }
