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

export type DiscardEntry = {
  tile: Tile;
  seq: number;          // global discard sequence number
};

export type PlayerState = {
  hand: Tile[];         // concealed tiles
  melds: Meld[];        // exposed/concealed melds
  bonusTiles: Tile[];   // flowers/seasons
  discards: DiscardEntry[];  // tiles this player discarded, in order
};

export type WinContext = {
  kongReplacement: boolean; // 嶺上開花 — self-draw win on a kong replacement tile
  lastTile: boolean;        // 海底撈月 — win on the last live-wall tile / last discard
  robbedKong: boolean;      // 搶槓 — win by robbing an added kong
};

export type PendingKong = {
  player: number;        // seat declaring the add-kong
  tileId: string;        // the tile being added (removed from hand while window is open)
  pongMeldIndex: number; // index of the pong meld being upgraded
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
  discardSeq: number;                          // global discard counter
  lastDiscard: { tile: Tile; player: number; isKongRob?: boolean } | null;
  currentDraw: Tile | null;         // tile just drawn (before discard decision)
  winner: number | null;
  winningTile: Tile | null;
  selfDrawn: boolean;
  minFaan: number;
  lastDrawFromDeadWall?: boolean;   // true if the last draw was a kong replacement from the dead wall
  winContext?: WinContext | null;   // populated when the game finishes with a winner
  pendingKong?: PendingKong | null; // set while a rob-the-kong call window is open
};

export type GameAction =
  | { type: 'draw' }
  | { type: 'discard'; tileId: string }
  | { type: 'chow'; tiles: [string, string] }  // 2 tile IDs from hand
  | { type: 'pong' }
  | { type: 'kong' }                            // kong from discard
  | { type: 'concealed_kong'; tileId: string }  // declare concealed kong
  | { type: 'add_kong'; tileId: string }         // add to existing pong
  | { type: 'win'; player?: number }             // player = claiming seat (optional for backward compat)
  | { type: 'pass' };
