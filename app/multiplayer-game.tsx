import { useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useMultiplayerStore } from '../src/store/multiplayerStore';
import { GamePhase, type GameAction, type GameState } from '../src/engine/gameState';
import GameBoard from '../src/components/GameBoard';
import { sortMeldTiles } from '../src/components/MeldDisplay';
import CallOverlay from '../src/components/CallOverlay';
import { getCallHighlightIds } from '../src/components/ActionPrompt';
import { calculateFaan } from '../src/engine/scoring';
import { faanToPoints } from '../src/engine/payment';
import Tile from '../src/components/Tile';
import { type ClientGameState } from '../src/protocol';

/**
 * Convert ClientGameState to a shape GameBoard can render.
 * Opponent hands become arrays of nulls (preserving length for OpponentHand tileCount).
 * The local player's hand is passed as-is.
 */
function toRenderState(clientState: ClientGameState, localSeat: number): GameState {
  // Discards may arrive in two protocol shapes:
  //  - new: Array<{tile, seq}> with real global sequence numbers — use as-is
  //  - old: Tile[] — reconstruct order round-robin (approximate after claims)
  const rawLists: unknown[][] = clientState.players.map(p => (p.discards as unknown[]) ?? []);
  const hasSeq = (e: unknown): e is { tile: any; seq: number } =>
    !!e && typeof e === 'object' && 'tile' in (e as object) && typeof (e as any).seq === 'number';
  const allSeqShaped = rawLists.every(list => list.every(hasSeq));

  const playerDiscards: Array<Array<{ tile: any; seq: number }>> = [[], [], [], []];
  if (allSeqShaped) {
    for (let p = 0; p < 4; p++) {
      playerDiscards[p] = rawLists[p].map(e => ({ tile: (e as any).tile, seq: (e as any).seq }));
    }
  } else {
    // Legacy shape: interleave per-player discards round-robin
    // (each player discards once per round in seat order 0,1,2,3,0,1,...)
    const maxDiscards = Math.max(...rawLists.map(list => list.length));
    let seq = 0;
    for (let round = 0; round < maxDiscards; round++) {
      for (let p = 0; p < 4; p++) {
        if (round < rawLists[p].length) {
          const entry = rawLists[p][round] as any;
          playerDiscards[p].push({ tile: hasSeq(entry) ? entry.tile : entry, seq: seq++ });
        }
      }
    }
  }

  const players = clientState.players.map((p, i) => ({
    hand: Array.isArray(p.hand) ? p.hand : new Array(p.hand).fill(null),
    melds: p.melds,
    bonusTiles: p.bonusTiles,
    discards: playerDiscards[i],
  })) as any;

  return {
    ...clientState,
    players,
    wall: { live: new Array(clientState.wallCount), dead: [] } as any,
  } as unknown as GameState;
}

/**
 * Rotate game state so that `seat` appears at index 0 (bottom of screen).
 * Players rotate: seat -> 0, (seat+1)%4 -> 1, etc.
 */
function rotateForSeat(state: GameState, seat: number): GameState {
  if (seat === 0) return state;

  const rotated = [0, 1, 2, 3].map(i => state.players[(i + seat) % 4]);
  return {
    ...state,
    players: rotated as GameState['players'],
    activePlayer: (state.activePlayer - seat + 4) % 4,
    dealerIndex: (state.dealerIndex - seat + 4) % 4,
    lastDiscard: state.lastDiscard
      ? { ...state.lastDiscard, player: (state.lastDiscard.player - seat + 4) % 4 }
      : null,
    winner: state.winner !== null ? (state.winner - seat + 4) % 4 : null,
    seatWinds: [0, 1, 2, 3].map(i => state.seatWinds[(i + seat) % 4]) as GameState['seatWinds'],
  };
}

export default function MultiplayerGameScreen() {
  const router = useRouter();
  const { gameState, seat, sendAction, disconnect, roomStatus, players } = useMultiplayerStore();

  // Auto-draw when it's our turn and phase is Drawing
  const hasSentDraw = useRef(false);
  useEffect(() => {
    if (
      gameState &&
      seat !== null &&
      gameState.phase === GamePhase.Drawing &&
      gameState.activePlayer === seat
    ) {
      if (!hasSentDraw.current) {
        hasSentDraw.current = true;
        sendAction({ type: 'draw' });
      }
    } else {
      hasSentDraw.current = false;
    }
  }, [gameState?.phase, gameState?.activePlayer, seat]);

  if (!gameState || seat === null) {
    router.replace('/multiplayer');
    return null;
  }

  const renderState = toRenderState(gameState, seat);
  const rotatedState = rotateForSeat(renderState, seat);

  if (gameState.phase === GamePhase.Finished) {
    const winnerIdx = gameState.winner;
    const SEAT_LABELS = ['East', 'South', 'West', 'North'];
    const winnerName = winnerIdx !== null
      ? (winnerIdx === seat ? 'You' : (players.find(p => p.seat === winnerIdx)?.displayName ?? SEAT_LABELS[winnerIdx]))
      : 'No one';

    let faanResult = null;
    let points = 0;
    const winnerPlayer = winnerIdx !== null ? gameState.players[winnerIdx] : null;

    if (winnerIdx !== null && winnerPlayer && Array.isArray(winnerPlayer.hand)) {
      faanResult = calculateFaan({
        concealedTiles: winnerPlayer.hand,
        melds: winnerPlayer.melds,
        bonusTiles: winnerPlayer.bonusTiles,
        seatWind: gameState.seatWinds[winnerIdx],
        prevailingWind: gameState.prevailingWind,
        selfDrawn: gameState.selfDrawn,
        winByKongReplacement: gameState.winContext?.kongReplacement ?? false,
        winByLastTile: gameState.winContext?.lastTile ?? false,
        robbedKong: gameState.winContext?.robbedKong ?? false,
      });
      points = faanToPoints(faanResult.total);
    }

    return (
      <ScrollView contentContainerStyle={styles.finished}>
        <Text style={styles.finishedTitle}>
          {winnerIdx === seat ? 'You Win!' : winnerIdx != null ? `${winnerName} Wins!` : 'Draw Game'}
        </Text>
        {gameState.selfDrawn && <Text style={styles.finishedSub}>Self-drawn win</Text>}

        {winnerPlayer && Array.isArray(winnerPlayer.hand) && (
          <View style={styles.winningHandSection}>
            <Text style={styles.sectionLabel}>Winning Hand</Text>
            <View style={styles.handRow}>
              {winnerPlayer.hand.map((tile) => (
                <Tile key={tile.id} tile={tile} faceUp size="medium" />
              ))}
            </View>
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

        <View style={styles.finishedButtons}>
          <Pressable style={styles.finishedButton} onPress={() => { disconnect(); router.replace('/'); }}>
            <Text style={styles.finishedButtonText}>Home</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const handleDiscard = (tileId: string) => {
    sendAction({ type: 'discard', tileId });
  };

  const handleAction = (action: GameAction) => {
    sendAction(action);
  };

  const highlightedTileIds = getCallHighlightIds(rotatedState);

  // Highlight the just-drawn tile
  if (gameState.currentDraw && gameState.phase === GamePhase.Discarding && gameState.activePlayer === seat) {
    highlightedTileIds.add(gameState.currentDraw.id);
  }

  return (
    <View style={styles.container}>
      <GameBoard
        state={rotatedState}
        onDiscard={handleDiscard}
        onAction={handleAction}
        highlightedTileIds={highlightedTileIds}
      />
      <CallOverlay state={rotatedState} onAction={handleAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  finished: {
    flexGrow: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#1a472a', gap: 16, paddingVertical: 60, paddingHorizontal: 16,
  },
  finishedTitle: { fontSize: 32, fontWeight: 'bold', color: '#FFD700' },
  finishedSub: { fontSize: 16, color: '#C4A962' },
  winningHandSection: {
    alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 16, borderRadius: 12, width: '100%',
  },
  sectionLabel: { fontSize: 16, fontWeight: 'bold', color: '#C4A962', marginBottom: 4 },
  handRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3 },
  meldsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  meldGroup: {
    flexDirection: 'row', gap: 2, backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 3, borderRadius: 4,
  },
  scoringSection: {
    backgroundColor: 'rgba(0,0,0,0.3)', padding: 16, borderRadius: 12,
    width: '100%', alignItems: 'center', gap: 6,
  },
  scoringRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 280 },
  scoringName: { color: '#EEEEEE', fontSize: 14 },
  scoringFaan: { color: '#FFD700', fontSize: 14, fontWeight: 'bold' },
  scoringDivider: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.2)',
    width: '100%', maxWidth: 280, marginVertical: 4,
  },
  scoringTotal: { color: '#FFD700', fontSize: 18, fontWeight: 'bold' },
  pointsText: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  finishedButtons: { flexDirection: 'row', gap: 16, marginTop: 24 },
  finishedButton: {
    backgroundColor: '#8B4513', paddingVertical: 12, paddingHorizontal: 32,
    borderRadius: 8, borderWidth: 1, borderColor: '#D4A574',
  },
  finishedButtonText: { color: '#FFD700', fontSize: 18, fontWeight: 'bold' },
});
