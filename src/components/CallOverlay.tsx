import { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { GamePhase, type GameState, type GameAction, MeldType } from '../engine/gameState';
import { type Tile as TileType, tilesMatch, TileKind, Wind } from '../engine/tiles';
import { getCallsForSeat } from '../engine/callOptions';
import Tile from './Tile';

const CALL_TIMER_SECONDS = 8;

type CallOption = {
  label: string;
  action: GameAction;
  color: string;
  meldTiles: TileType[];
};

type CallOverlayProps = {
  state: GameState;
  onAction: (action: GameAction) => void;
};

/** Defensive check: engine may add `isKongRob` to lastDiscard (robbing an added kong). */
function isKongRob(state: GameState): boolean {
  return (state.lastDiscard as { isKongRob?: boolean } | null)?.isKongRob === true;
}

function getCallOptions(state: GameState): CallOption[] {
  if (state.phase !== GamePhase.CallWindow || !state.lastDiscard || state.lastDiscard.player === 0) {
    return [];
  }

  // Engine is the single source of truth for eligibility (handles rob-the-kong
  // windows, min-faan gating with win-context bonuses, chow turn order, etc.)
  const calls = getCallsForSeat(state, 0);

  const options: CallOption[] = [];
  const discard = state.lastDiscard.tile;
  const hand = state.players[0].hand;
  const matching = hand.filter(t => tilesMatch(t, discard));

  if (calls.canPong) {
    options.push({
      label: 'Pong',
      action: { type: 'pong' },
      color: '#E65100',
      meldTiles: [matching[0], matching[1], discard],
    });
  }

  if (calls.canKong) {
    options.push({
      label: 'Kong',
      action: { type: 'kong' },
      color: '#7B1FA2',
      meldTiles: [matching[0], matching[1], matching[2], discard],
    });
  }

  for (const [id1, id2] of calls.chowOptions) {
    const tile1 = hand.find(t => t.id === id1);
    const tile2 = hand.find(t => t.id === id2);
    if (!tile1 || !tile2) continue;
    const meldTiles = [tile1, discard, tile2].sort((a, b) => {
      if (a.kind === TileKind.Suited && b.kind === TileKind.Suited) {
        return a.rank - b.rank;
      }
      return 0;
    });
    options.push({
      label: 'Chow',
      action: { type: 'chow', tiles: [id1, id2] },
      color: '#1565C0',
      meldTiles,
    });
  }

  if (calls.canWin) {
    options.push({
      label: 'Win!',
      action: { type: 'win' },
      color: '#C62828',
      meldTiles: [...hand, discard],
    });
  }

  return options;
}

const WIND_NAMES: Record<Wind, string> = {
  [Wind.East]: 'East',
  [Wind.South]: 'South',
  [Wind.West]: 'West',
  [Wind.North]: 'North',
};

export default function CallOverlay({ state, onAction }: CallOverlayProps) {
  const isCallWindow = state.phase === GamePhase.CallWindow && !!state.lastDiscard && state.lastDiscard.player !== 0;
  const options = isCallWindow ? getCallOptions(state) : [];
  // Only ever show the overlay when the player actually has a choice to make.
  // With no call options we render nothing; the store/server timers advance the game.
  const showOverlay = isCallWindow && options.length > 0;

  const [timeLeft, setTimeLeft] = useState(CALL_TIMER_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastDiscardIdRef = useRef<string | null>(null);

  // Keep the win action (if any) in a ref so timer expiry never throws away a win.
  const winActionRef = useRef<GameAction | null>(null);
  winActionRef.current = options.find(o => o.action.type === 'win')?.action ?? null;

  const currentDiscardId = state.lastDiscard?.tile.id ?? null;

  // Reset timer when a new call window (with choices) opens
  useEffect(() => {
    if (showOverlay && currentDiscardId !== lastDiscardIdRef.current) {
      lastDiscardIdRef.current = currentDiscardId;
      setTimeLeft(CALL_TIMER_SECONDS);
    }
    if (!showOverlay) {
      lastDiscardIdRef.current = null;
    }
  }, [showOverlay, currentDiscardId]);

  // Run countdown only while choices are shown
  useEffect(() => {
    if (!showOverlay) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          // Auto-claim a win on expiry; otherwise pass.
          onAction(winActionRef.current ?? { type: 'pass' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [showOverlay, currentDiscardId]);

  if (!showOverlay) return null;

  const discarderSeat = state.lastDiscard!.player;
  const discarderName = WIND_NAMES[state.seatWinds[discarderSeat]];
  const kongRob = isKongRob(state);

  // Caller: show call options with meld previews
  return (
    <View style={styles.overlay}>
      <View style={styles.callCard}>
        {/* Timer */}
        <View style={styles.timerSection}>
          <View style={styles.timerBarBg}>
            <View style={[
              styles.timerBarFill,
              { width: `${(timeLeft / CALL_TIMER_SECONDS) * 100}%` },
              timeLeft <= 3 && styles.timerBarUrgent,
            ]} />
          </View>
          <Text style={[styles.timerText, timeLeft <= 3 && styles.timerTextUrgent]}>{timeLeft}s</Text>
        </View>

        {/* Discarded tile label */}
        <Text style={styles.callTitle}>
          {kongRob ? 'Rob the Kong!' : `${discarderName} discarded`}
        </Text>

        {/* Meld previews */}
        <View style={styles.optionsList}>
          {options.map((opt, i) => (
            <View key={i} style={styles.meldPreviewSection}>
              <Text style={styles.meldLabel}>{opt.label}</Text>
              <View style={styles.meldPreview}>
                {opt.label === 'Win!' ? (
                  <Text style={styles.winPreviewText}>Winning hand!</Text>
                ) : (
                  opt.meldTiles.map((tile) => (
                    <Tile
                      key={tile.id}
                      tile={tile}
                      faceUp
                      size="medium"
                      highlighted={tile.id === state.lastDiscard!.tile.id}
                    />
                  ))
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Action buttons row */}
        <View style={styles.buttonsRow}>
          {options.map((opt, i) => (
            <Pressable
              key={i}
              style={({ pressed }) => [
                styles.callButton,
                { backgroundColor: opt.color },
                pressed && styles.callButtonPressed,
              ]}
              onPress={() => onAction(opt.action)}
            >
              <Text style={styles.callButtonText}>{opt.label}</Text>
            </Pressable>
          ))}
          <Pressable
            style={({ pressed }) => [
              styles.callButton,
              styles.passButton,
              pressed && styles.callButtonPressed,
            ]}
            onPress={() => onAction({ type: 'pass' })}
          >
            <Text style={styles.callButtonText}>Pass</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  // --- Caller state ---
  callCard: {
    backgroundColor: '#0D2818',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 16,
    borderWidth: 2,
    borderColor: '#D4AF37',
    minWidth: 280,
    maxWidth: 380,
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  callTitle: {
    color: '#D4AF37',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  timerSection: {
    width: '100%',
    alignItems: 'center',
    gap: 4,
  },
  timerBarBg: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  timerBarFill: {
    height: '100%',
    backgroundColor: '#00E5FF',
    borderRadius: 3,
  },
  timerBarUrgent: {
    backgroundColor: '#FF5252',
  },
  timerText: {
    color: '#00E5FF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  timerTextUrgent: {
    color: '#FF5252',
  },
  optionsList: {
    width: '100%',
    gap: 10,
  },
  meldPreviewSection: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  meldLabel: {
    color: '#D4AF37',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  meldPreview: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  winPreviewText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    fontStyle: 'italic',
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  callButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    minWidth: 80,
    alignItems: 'center',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    borderLeftColor: 'rgba(255, 255, 255, 0.1)',
    borderBottomColor: 'rgba(0, 0, 0, 0.3)',
    borderRightColor: 'rgba(0, 0, 0, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 4,
  },
  callButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  passButton: {
    backgroundColor: '#455A64',
  },
});
