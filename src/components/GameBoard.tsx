import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { type GameState, GamePhase, type GameAction } from '../engine/gameState';
import { Wind, type Tile as TileType } from '../engine/tiles';
import PlayerHand from './PlayerHand';
import OpponentHand from './OpponentHand';
import DiscardPool from './DiscardPool';
import MeldDisplay from './MeldDisplay';
import GameInfo from './GameInfo';
import ActionPrompt from './ActionPrompt';

type GameBoardProps = {
  state: GameState;
  onDiscard: (tileId: string) => void;
  onAction: (action: GameAction) => void;
  highlightedTileIds?: Set<string>;
};

const WIND_KANJI: Record<Wind, string> = {
  [Wind.East]: '\u6771',
  [Wind.South]: '\u5357',
  [Wind.West]: '\u897F',
  [Wind.North]: '\u5317',
};

const WIND_SHORT: Record<Wind, string> = {
  [Wind.East]: 'E',
  [Wind.South]: 'S',
  [Wind.West]: 'W',
  [Wind.North]: 'N',
};

function WindBadge({ wind, active, rotation }: { wind: Wind; active: boolean; rotation?: string }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.25, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  return (
    <View style={[
      styles.windBadge,
      active && styles.windBadgeActive,
      rotation ? { transform: [{ rotate: rotation }] } : undefined,
    ]}>
      {active && <Animated.View style={[styles.windBadgeGlow, { opacity: pulse }]} />}
      <Text style={[styles.windKanji, active && styles.windTextActive]}>
        {WIND_KANJI[wind]}
      </Text>
      <Text style={[styles.windLabel, active && styles.windTextActive]}>
        {WIND_SHORT[wind]}
      </Text>
    </View>
  );
}

/**
 * Accepts both discard shapes defensively: engine `DiscardEntry` ({tile, seq})
 * and legacy raw `Tile[]` (older multiplayer protocol payloads).
 */
function normalizeDiscards(list: unknown[] | undefined): Array<{ tile: TileType; seq: number }> {
  if (!Array.isArray(list)) return [];
  return list
    .filter(Boolean)
    .map((entry, i) => {
      const e = entry as { tile?: TileType; seq?: number };
      if (typeof e === 'object' && e.tile) {
        return { tile: e.tile, seq: typeof e.seq === 'number' ? e.seq : i };
      }
      return { tile: entry as TileType, seq: i };
    });
}

export default function GameBoard({ state, onDiscard, onAction, highlightedTileIds }: GameBoardProps) {
  const localPlayer = state.players[0];
  const canDiscard = state.phase === GamePhase.Discarding && state.activePlayer === 0;

  // Per-player discards (seat-attributed), tolerant of both protocol shapes
  const playerDiscards = state.players.map(p => normalizeDiscards(p.discards as unknown[]));

  // Most recent discard: prefer state.lastDiscard's exact tile if it's still in the
  // pool, otherwise fall back to the highest seq across all players.
  const lastDiscardId = state.lastDiscard?.tile.id ?? null;
  let latestTileId: string | null = null;
  if (lastDiscardId && playerDiscards.some(list => list.some(d => d.tile.id === lastDiscardId))) {
    latestTileId = lastDiscardId;
  } else {
    let bestSeq = -1;
    for (const list of playerDiscards) {
      for (const d of list) {
        if (d.seq > bestSeq) {
          bestSeq = d.seq;
          latestTileId = d.tile.id;
        }
      }
    }
  }

  // Freshly drawn tile: shown separated at the right end of the hand
  const drawnTile =
    state.phase === GamePhase.Discarding &&
    state.activePlayer === 0 &&
    state.currentDraw &&
    localPlayer.hand.some(t => t.id === state.currentDraw!.id)
      ? state.currentDraw
      : null;

  const discardLabels = [
    'You',
    WIND_SHORT[state.seatWinds[1]],
    WIND_SHORT[state.seatWinds[2]],
    WIND_SHORT[state.seatWinds[3]],
  ];

  return (
    <View style={styles.container}>
      {/* Felt texture overlay */}
      <View style={styles.feltOverlay} />

      {/* Top opponent (player 2 - across) */}
      <View style={styles.topArea}>
        <MeldDisplay melds={state.players[2].melds} position="top" />
        <View style={styles.topHandRow}>
          <WindBadge wind={state.seatWinds[2]} active={state.activePlayer === 2} />
          <OpponentHand tileCount={state.players[2].hand.length} position="top" />
        </View>
      </View>

      {/* Middle row: left opponent, center (discards + info), right opponent */}
      <View style={styles.middleRow}>
        <View style={[styles.sideArea, styles.sideAreaLeft]}>
          <WindBadge wind={state.seatWinds[3]} active={state.activePlayer === 3} rotation="90deg" />
          <OpponentHand tileCount={state.players[3].hand.length} position="left" />
          <MeldDisplay melds={state.players[3].melds} position="left" />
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
          <View style={styles.discardArea}>
            <DiscardPool
              playerDiscards={playerDiscards}
              latestTileId={latestTileId}
              labels={discardLabels}
            />
          </View>
        </View>

        <View style={[styles.sideArea, styles.sideAreaRight]}>
          <WindBadge wind={state.seatWinds[1]} active={state.activePlayer === 1} rotation="-90deg" />
          <OpponentHand tileCount={state.players[1].hand.length} position="right" />
          <MeldDisplay melds={state.players[1].melds} position="right" />
        </View>
      </View>

      {/* Bottom: fixed height so it never shifts */}
      <View style={styles.bottomArea}>
        <View style={styles.actionPromptArea}>
          <ActionPrompt state={state} onAction={onAction} />
        </View>
        <MeldDisplay melds={localPlayer.melds} position="bottom" />
        <View style={styles.bottomHandWrapper}>
          <PlayerHand
            tiles={localPlayer.hand}
            onDiscard={onDiscard}
            canDiscard={canDiscard}
            highlightedTileIds={highlightedTileIds}
            drawnTile={drawnTile}
          />
          <View style={styles.bottomWindBadge}>
            <WindBadge wind={state.seatWinds[0]} active={state.activePlayer === 0} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B3D1F',
    justifyContent: 'space-between',
    paddingTop: 80,
    paddingBottom: 8,
  },
  feltOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    borderWidth: 6,
    borderColor: '#2A1810',
    borderRadius: 0,
  },
  topArea: {
    alignItems: 'center',
    gap: 4,
  },
  topHandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  middleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideArea: {
    position: 'absolute',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    zIndex: 1,
  },
  sideAreaLeft: {
    left: 4,
  },
  sideAreaRight: {
    right: 4,
  },
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  // Transparent shell: gives DiscardPool the remaining center space to measure.
  // The pool draws its own box, hugging its content up to this space.
  discardArea: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 320,
  },
  bottomArea: {
    height: 130,
    justifyContent: 'flex-end',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 215, 0, 0.08)',
    paddingTop: 4,
  },
  bottomHandWrapper: {
    position: 'relative',
  },
  bottomWindBadge: {
    position: 'absolute',
    right: 6,
    top: -38,
  },
  actionPromptArea: {
    position: 'absolute',
    top: -44,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  // Wind badges
  windBadge: {
    width: 28,
    height: 34,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  windBadgeActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.3)',
    borderColor: '#FFD700',
    borderWidth: 1.5,
  },
  windBadgeGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
    borderRadius: 5,
  },
  windKanji: {
    color: '#888',
    fontSize: 13,
    fontWeight: 'bold',
    lineHeight: 15,
  },
  windLabel: {
    color: '#666',
    fontSize: 9,
    fontWeight: '600',
    lineHeight: 11,
  },
  windTextActive: {
    color: '#FFD700',
  },
});
