import { type GameState } from '../../src/engine/gameState';
import { type ClientGameState, type ClientPlayerState } from '../../src/protocol';

export function filterStateForPlayer(state: GameState, seatIndex: number): ClientGameState {
  const players = state.players.map((player, i): ClientPlayerState => ({
    hand: i === seatIndex ? player.hand : player.hand.length,
    melds: player.melds,
    bonusTiles: player.bonusTiles,
    discards: player.discards.map(d => ({ tile: d.tile, seq: d.seq })),
  })) as [ClientPlayerState, ClientPlayerState, ClientPlayerState, ClientPlayerState];

  return {
    phase: state.phase,
    players,
    activePlayer: state.activePlayer,
    prevailingWind: state.prevailingWind,
    seatWinds: state.seatWinds,
    dealerIndex: state.dealerIndex,
    turnNumber: state.turnNumber,
    lastDiscard: state.lastDiscard,
    currentDraw: seatIndex === state.activePlayer ? state.currentDraw : null,
    winner: state.winner,
    winningTile: state.winningTile,
    selfDrawn: state.selfDrawn,
    winContext: state.winContext ?? null,
    wallCount: state.wall.live.length,
  };
}
