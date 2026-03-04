import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { type GameState } from '../engine/gameState';
import { type FaanResult } from '../engine/scoring';
import { type PaymentResult } from '../engine/payment';
import { Wind } from '../engine/tiles';
import Tile from './Tile';

type ScoringOverlayProps = {
  gameState: GameState;
  faanResult: FaanResult;
  paymentResult: PaymentResult;
  onNextHand: () => void;
  gameOver?: boolean;
  onGameOver?: () => void;
};

const WIND_LABELS: Record<Wind, string> = {
  [Wind.East]: 'East',
  [Wind.South]: 'South',
  [Wind.West]: 'West',
  [Wind.North]: 'North',
};

export default function ScoringOverlay({
  gameState,
  faanResult,
  paymentResult,
  onNextHand,
  gameOver,
  onGameOver,
}: ScoringOverlayProps) {
  const winner = gameState.winner;
  const isDraw = winner === null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        <Text style={styles.title}>
          {isDraw ? 'Draw Game' : `${WIND_LABELS[gameState.seatWinds[winner]]} Wins!`}
        </Text>

        {!isDraw && (
          <>
            {/* Winning hand */}
            <Text style={styles.sectionTitle}>Winning Hand</Text>
            <ScrollView horizontal style={styles.handRow} showsHorizontalScrollIndicator={false}>
              {gameState.players[winner].hand.map(tile => (
                <Tile key={tile.id} tile={tile} faceUp size="small" />
              ))}
            </ScrollView>

            {/* Melds */}
            {gameState.players[winner].melds.length > 0 && (
              <ScrollView horizontal style={styles.handRow} showsHorizontalScrollIndicator={false}>
                {gameState.players[winner].melds.flatMap(meld =>
                  meld.tiles.map(tile => (
                    <Tile key={tile.id} tile={tile} faceUp size="small" />
                  ))
                )}
              </ScrollView>
            )}

            {/* Winning tile */}
            {gameState.winningTile && (
              <View style={styles.winTileRow}>
                <Text style={styles.label}>
                  {gameState.selfDrawn ? 'Self-drawn:' : 'Winning tile:'}
                </Text>
                <Tile tile={gameState.winningTile} faceUp size="small" />
              </View>
            )}

            {/* Faan breakdown */}
            <Text style={styles.sectionTitle}>Scoring</Text>
            <View style={styles.faanList}>
              {faanResult.elements.map((el, i) => (
                <View key={i} style={styles.faanRow}>
                  <Text style={styles.faanName}>{el.name}</Text>
                  <Text style={styles.faanValue}>{el.faan} faan</Text>
                </View>
              ))}
              <View style={[styles.faanRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{faanResult.total} faan</Text>
              </View>
            </View>
          </>
        )}

        {/* Payment summary */}
        <Text style={styles.sectionTitle}>
          {isDraw ? 'No Payments' : 'Payments'}
        </Text>
        {!isDraw && (
          <View style={styles.paymentList}>
            {paymentResult.payments.map((amount, i) => (
              <View key={i} style={styles.paymentRow}>
                <Text style={styles.paymentPlayer}>
                  {WIND_LABELS[gameState.seatWinds[i]]}
                  {i === 0 ? ' (You)' : ''}
                </Text>
                <Text style={[
                  styles.paymentAmount,
                  amount > 0 ? styles.gain : amount < 0 ? styles.loss : null,
                ]}>
                  {amount > 0 ? '+' : ''}{amount}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Action button */}
        <Pressable
          style={styles.button}
          onPress={gameOver ? onGameOver : onNextHand}
        >
          <Text style={styles.buttonText}>
            {gameOver ? 'View Results' : 'Next Hand'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  container: {
    backgroundColor: '#1a3a1a',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxHeight: '85%',
    borderWidth: 2,
    borderColor: '#c9a336',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#c9a336',
    textAlign: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8dcc8',
    marginTop: 12,
    marginBottom: 8,
  },
  handRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  winTileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  label: {
    color: '#aaa',
    fontSize: 13,
  },
  faanList: {
    backgroundColor: '#0d1f0d',
    borderRadius: 8,
    padding: 10,
  },
  faanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  faanName: {
    color: '#e8dcc8',
    fontSize: 14,
  },
  faanValue: {
    color: '#c9a336',
    fontSize: 14,
    fontWeight: '600',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    marginTop: 6,
    paddingTop: 6,
  },
  totalLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  totalValue: {
    color: '#c9a336',
    fontSize: 16,
    fontWeight: 'bold',
  },
  paymentList: {
    backgroundColor: '#0d1f0d',
    borderRadius: 8,
    padding: 10,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  paymentPlayer: {
    color: '#e8dcc8',
    fontSize: 14,
  },
  paymentAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e8dcc8',
  },
  gain: {
    color: '#4ade80',
  },
  loss: {
    color: '#f87171',
  },
  button: {
    backgroundColor: '#c9a336',
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#1a3a1a',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
