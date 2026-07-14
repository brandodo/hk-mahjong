import { useEffect } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useGameStore } from '../src/store/gameStore';
import { useSettingsStore } from '../src/store/settingsStore';
import { GamePhase, type GameAction } from '../src/engine/gameState';
import { Wind, type Tile as TileType } from '../src/engine/tiles';
import GameBoard from '../src/components/GameBoard';
import { sortMeldTiles } from '../src/components/MeldDisplay';
import CallOverlay from '../src/components/CallOverlay';
import { getCallHighlightIds } from '../src/components/ActionPrompt';
import Tile from '../src/components/Tile';

const WIND_LABELS: Record<Wind, string> = {
  [Wind.East]: 'East',
  [Wind.South]: 'South',
  [Wind.West]: 'West',
  [Wind.North]: 'North',
};

export default function GameScreen() {
  const router = useRouter();
  const { state, round, lastHandResult, startGame, dispatch, dispatchCallResponse, nextHand, reset } = useGameStore();
  const difficulty = useSettingsStore((s) => s.difficulty);
  const minFaan = useSettingsStore((s) => s.minFaan);

  useEffect(() => {
    // Always start a fresh full game when entering game screen
    reset();
    startGame({ difficulty, minFaan });
  }, []);

  // Full game over: go to the results screen with final scores
  useEffect(() => {
    if (round?.gameOver) {
      router.replace({
        pathname: '/results',
        params: {
          scores: JSON.stringify(round.scores),
          // Seats are identified by their starting winds (seat 0 = East = you)
          seatWinds: JSON.stringify([Wind.East, Wind.South, Wind.West, Wind.North]),
        },
      });
    }
  }, [round?.gameOver]);

  if (!state || !round) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Dealing tiles...</Text>
      </View>
    );
  }

  // Label seats by their CURRENT seat wind, with "(You)" on seat 0
  const seatLabel = (i: number) => `${WIND_LABELS[state.seatWinds[i]]}${i === 0 ? ' (You)' : ''}`;

  if (state.phase === GamePhase.Finished) {
    const winnerIdx = state.winner;
    const winnerName = winnerIdx != null ? seatLabel(winnerIdx) : 'No one';

    const faanResult = lastHandResult?.faan ?? null;
    const points = lastHandResult?.points ?? 0;
    const winnerPlayer = winnerIdx != null ? state.players[winnerIdx] : null;

    // Defensive: the engine includes the winning tile in the winner's hand,
    // but append it if a stale state ever omits it
    let winnerTiles: TileType[] = [];
    if (winnerPlayer) {
      const hasWinningTile = state.winningTile != null && winnerPlayer.hand.some(t => t.id === state.winningTile!.id);
      winnerTiles = state.winningTile != null && !hasWinningTile
        ? [...winnerPlayer.hand, state.winningTile]
        : winnerPlayer.hand;
    }

    const paymentLine = lastHandResult && lastHandResult.winner != null
      ? lastHandResult.payments
          .map((p, i) => `${i === 0 ? 'You' : WIND_LABELS[state.seatWinds[i]]} ${p >= 0 ? '+' : '−'}${Math.abs(p)}`)
          .join('  /  ')
      : null;

    return (
      <ScrollView contentContainerStyle={styles.finished}>
        <Text style={styles.roundIndicator}>
          {WIND_LABELS[round.prevailingWind]} round, hand {round.handNumber + 1}
        </Text>
        <Text style={styles.finishedTitle}>
          {winnerIdx === 0 ? 'You Win!' : winnerIdx != null ? `${winnerName} Wins!` : 'Draw Game'}
        </Text>
        {state.selfDrawn && <Text style={styles.finishedSub}>Self-drawn win</Text>}

        {winnerPlayer && (
          <View style={styles.winningHandSection}>
            <Text style={styles.sectionLabel}>Winning Hand</Text>

            {/* Concealed tiles (incl. winning tile) */}
            <View style={styles.handRow}>
              {winnerTiles.map((tile) => (
                <Tile key={tile.id} tile={tile} faceUp size="medium" />
              ))}
            </View>

            {/* Melds */}
            {winnerPlayer.melds.length > 0 && (
              <View style={styles.meldsRow}>
                {winnerPlayer.melds.map((meld, idx) => (
                  <View key={idx} style={styles.meldGroup}>
                    {sortMeldTiles(meld).map((tile) => (
                      <Tile key={tile.id} tile={tile} faceUp size="medium" />
                    ))}
                  </View>
                ))}
              </View>
            )}

            {/* Bonus tiles */}
            {winnerPlayer.bonusTiles.length > 0 && (
              <View style={styles.handRow}>
                {winnerPlayer.bonusTiles.map((tile) => (
                  <Tile key={tile.id} tile={tile} faceUp size="small" />
                ))}
              </View>
            )}
          </View>
        )}

        {faanResult && (
          <View style={styles.scoringSection}>
            <Text style={styles.sectionLabel}>Scoring</Text>
            {faanResult.elements.map((el, i) => (
              <View key={i} style={styles.scoringRow}>
                <Text style={styles.scoringName}>{el.name}</Text>
                <Text style={styles.scoringFaan}>{el.faan} faan</Text>
              </View>
            ))}
            <View style={styles.scoringDivider} />
            <View style={styles.scoringRow}>
              <Text style={styles.scoringTotal}>Total</Text>
              <Text style={styles.scoringTotal}>{faanResult.total} faan</Text>
            </View>
            <Text style={styles.pointsText}>{points} points</Text>
          </View>
        )}

        {paymentLine && (
          <View style={styles.paymentSection}>
            <Text style={styles.sectionLabel}>Payments</Text>
            <Text style={styles.paymentText}>{paymentLine}</Text>
          </View>
        )}

        <View style={styles.scoresSection}>
          <Text style={styles.sectionLabel}>Scores</Text>
          {round.scores.map((score, i) => (
            <View key={i} style={styles.scoringRow}>
              <Text style={styles.scoreName}>
                {seatLabel(i)}
                {i === round.dealerIndex ? '  • Dealer' : ''}
              </Text>
              <Text style={[styles.scoreValue, score > 0 ? styles.scorePositive : score < 0 ? styles.scoreNegative : null]}>
                {score > 0 ? '+' : ''}{score}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.finishedButtons}>
          <Pressable style={styles.finishedButton} onPress={() => nextHand()}>
            <Text style={styles.finishedButtonText}>Next Hand</Text>
          </Pressable>
          <Pressable style={[styles.finishedButton, styles.homeButton]} onPress={() => { reset(); router.replace('/'); }}>
            <Text style={styles.finishedButtonText}>Quit</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const handleDiscard = (tileId: string) => {
    dispatch({ type: 'discard', tileId });
  };

  const handleAction = (action: GameAction) => {
    dispatch(action);
  };

  const handleCallAction = (action: GameAction) => {
    dispatchCallResponse(action);
  };

  const highlightedTileIds = getCallHighlightIds(state);

  // Highlight the just-drawn tile so the player can see what they drew
  if (state.currentDraw && state.phase === GamePhase.Discarding && state.activePlayer === 0) {
    highlightedTileIds.add(state.currentDraw.id);
  }

  return (
    <View style={styles.container}>
      <GameBoard state={state} onDiscard={handleDiscard} onAction={handleAction} highlightedTileIds={highlightedTileIds} />
      <CallOverlay state={state} onAction={handleCallAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0B3D1F',
    gap: 16,
  },
  loadingText: {
    color: '#D4AF37',
    fontSize: 18,
    letterSpacing: 1,
  },
  finished: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0B2618',
    gap: 16,
    paddingVertical: 60,
    paddingHorizontal: 16,
  },
  finishedTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    textShadowColor: 'rgba(212, 175, 55, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  finishedSub: {
    fontSize: 16,
    color: '#D4AF37',
    letterSpacing: 0.5,
  },
  roundIndicator: {
    fontSize: 15,
    color: '#9BB8A5',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  paymentSection: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: 16,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  paymentText: {
    color: '#E8DCC8',
    fontSize: 15,
    textAlign: 'center',
  },
  scoresSection: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: 16,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  scoreName: {
    color: '#E8DCC8',
    fontSize: 15,
  },
  scoreValue: {
    color: '#E8DCC8',
    fontSize: 15,
    fontWeight: 'bold',
  },
  scorePositive: {
    color: '#4ade80',
  },
  scoreNegative: {
    color: '#f87171',
  },
  winningHandSection: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: 16,
    borderRadius: 14,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D4AF37',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  handRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 3,
  },
  meldsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  meldGroup: {
    flexDirection: 'row',
    gap: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    padding: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  scoringSection: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: 16,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  scoringRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 280,
  },
  scoringName: {
    color: '#E8DCC8',
    fontSize: 14,
  },
  scoringFaan: {
    color: '#D4AF37',
    fontSize: 14,
    fontWeight: 'bold',
  },
  scoringDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: '100%',
    maxWidth: 280,
    marginVertical: 4,
  },
  scoringTotal: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
  },
  pointsText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 4,
    textShadowColor: 'rgba(255, 255, 255, 0.15)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  finishedButtons: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 24,
  },
  finishedButton: {
    backgroundColor: '#6B3410',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    borderWidth: 2,
    borderTopColor: '#A06830',
    borderLeftColor: '#8B5520',
    borderBottomColor: '#3A1A08',
    borderRightColor: '#4A2510',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  homeButton: {
    backgroundColor: '#1A3A28',
    borderTopColor: '#2A5A3A',
    borderLeftColor: '#245030',
    borderBottomColor: '#0A1A10',
    borderRightColor: '#0E2018',
  },
  finishedButtonText: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
