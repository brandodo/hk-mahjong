import { type Tile, Wind } from './tiles';
import { type GameState, type PlayerState } from './gameState';
import { isWinningHandFromTiles } from './winDetection';
import { calculateFaan } from './scoring';

export type WinCheckContext = {
  kongReplacement?: boolean; // 嶺上開花
  lastTile?: boolean;        // 海底撈月
  robbedKong?: boolean;      // 搶槓
};

/** Check if a hand is a valid winning hand AND meets the minimum faan requirement */
export function meetsWinRequirement(
  concealedTiles: Tile[],
  melds: PlayerState['melds'],
  bonusTiles: Tile[],
  state: GameState,
  playerIndex: number,
  selfDrawn: boolean,
  winContext?: WinCheckContext,
): boolean {
  if (!isWinningHandFromTiles(concealedTiles, melds)) return false;
  if (state.minFaan <= 0) return true;

  const faanResult = calculateFaan({
    concealedTiles,
    melds,
    bonusTiles,
    seatWind: state.seatWinds[playerIndex],
    prevailingWind: state.prevailingWind,
    selfDrawn,
    winByKongReplacement: winContext?.kongReplacement ?? false,
    winByLastTile: winContext?.lastTile ?? false,
    robbedKong: winContext?.robbedKong ?? false,
  });
  return faanResult.total >= state.minFaan;
}
