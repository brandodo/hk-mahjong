import { View, StyleSheet } from 'react-native';
import { type GameState, GamePhase } from '../engine/gameState';
import PlayerHand from './PlayerHand';
import OpponentHand from './OpponentHand';
import DiscardPool from './DiscardPool';
import MeldDisplay from './MeldDisplay';
import GameInfo from './GameInfo';

type GameBoardProps = {
  state: GameState;
  onDiscard: (tileId: string) => void;
};

export default function GameBoard({ state, onDiscard }: GameBoardProps) {
  const localPlayer = state.players[0];
  const allDiscards = state.players.flatMap(p => p.discards);
  const canDiscard = state.phase === GamePhase.Discarding && state.activePlayer === 0;

  return (
    <View style={styles.container}>
      {/* Top opponent (player 2 — across) */}
      <View style={styles.topArea}>
        <MeldDisplay melds={state.players[2].melds} />
        <OpponentHand tileCount={state.players[2].hand.length} position="top" />
      </View>

      {/* Middle row: left opponent, center (discards + info), right opponent */}
      <View style={styles.middleRow}>
        <View style={styles.sideArea}>
          <MeldDisplay melds={state.players[3].melds} />
          <OpponentHand tileCount={state.players[3].hand.length} position="left" />
        </View>

        <View style={styles.centerArea}>
          <GameInfo
            prevailingWind={state.prevailingWind}
            seatWinds={state.seatWinds}
            activePlayer={state.activePlayer}
            wallCount={state.wall.live.length}
            turnNumber={state.turnNumber}
            phase={state.phase}
          />
          <DiscardPool discards={allDiscards} />
        </View>

        <View style={styles.sideArea}>
          <OpponentHand tileCount={state.players[1].hand.length} position="right" />
          <MeldDisplay melds={state.players[1].melds} />
        </View>
      </View>

      {/* Bottom: local player */}
      <View style={styles.bottomArea}>
        <MeldDisplay melds={localPlayer.melds} />
        <PlayerHand
          tiles={localPlayer.hand}
          onDiscard={onDiscard}
          canDiscard={canDiscard}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a472a',
    justifyContent: 'space-between',
    paddingTop: 40,
    paddingBottom: 8,
  },
  topArea: {
    alignItems: 'center',
    gap: 4,
  },
  middleRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  sideArea: {
    alignItems: 'center',
    gap: 4,
    width: 40,
  },
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bottomArea: {
    alignItems: 'center',
    gap: 4,
  },
});
