import { type GameState, GamePhase } from './gameState';
import { TileKind, tilesMatch, tileToString } from './tiles';
import { meetsWinRequirement } from './winCheck';

export type CallOptions = {
  canPong: boolean;
  canKong: boolean;
  canWin: boolean;
  chowOptions: [string, string][]; // pairs of tile IDs from the seat's hand
};

function noCalls(): CallOptions {
  return { canPong: false, canKong: false, canWin: false, chowOptions: [] };
}

/**
 * Compute what a seat can call on the current lastDiscard.
 * Returns all-false when the game is not in a CallWindow or the seat is the discarder.
 * During a rob-the-kong window only `canWin` can be true.
 */
export function getCallsForSeat(state: GameState, seat: number): CallOptions {
  if (state.phase !== GamePhase.CallWindow || !state.lastDiscard) return noCalls();

  const { tile: discard, player: discarder, isKongRob } = state.lastDiscard;
  if (seat === discarder) return noCalls();

  const player = state.players[seat];
  const hand = player.hand;

  const winContext = {
    robbedKong: !!isKongRob,
    lastTile: state.wall.live.length === 0,
  };
  const canWin = meetsWinRequirement(
    [...hand, discard], player.melds, player.bonusTiles, state, seat, false, winContext,
  );

  // During a rob window, pong/kong/chow are not allowed
  if (isKongRob) {
    return { canPong: false, canKong: false, canWin, chowOptions: [] };
  }

  const matchCount = hand.filter(t => tilesMatch(t, discard)).length;
  const canPong = matchCount >= 2;
  const canKong = matchCount >= 3;

  // Chow: only the seat to the discarder's right, and only on suited tiles
  const chowOptions: [string, string][] = [];
  if (seat === (discarder + 1) % 4 && discard.kind === TileKind.Suited) {
    const discardStr = tileToString(discard);
    const suit = discardStr[0];
    const rank = Number(discardStr.slice(1));
    const handStrs = hand.map(t => ({ str: tileToString(t), tile: t }));

    const sequences: [number, number][] = [
      [rank - 2, rank - 1],
      [rank - 1, rank + 1],
      [rank + 1, rank + 2],
    ];

    for (const [r1, r2] of sequences) {
      if (r1 >= 1 && r1 <= 9 && r2 >= 1 && r2 <= 9) {
        const s1 = `${suit}${r1}`;
        const s2 = `${suit}${r2}`;
        const t1 = handStrs.find(h => h.str === s1);
        const t2 = handStrs.find(h => h.str === s2 && h.tile.id !== t1?.tile.id);
        if (t1 && t2) {
          chowOptions.push([t1.tile.id, t2.tile.id]);
        }
      }
    }
  }

  return { canPong, canKong, canWin, chowOptions };
}

/** Whether the seat has any call available at all */
export function hasAnyCall(options: CallOptions): boolean {
  return options.canPong || options.canKong || options.canWin || options.chowOptions.length > 0;
}
