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
