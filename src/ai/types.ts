import { type GameState, type GameAction } from '../engine/gameState';

export type AIPlayer = {
  /** Given the game state and the player index, decide on an action */
  decideAction(state: GameState, playerIndex: number): GameAction;
};
