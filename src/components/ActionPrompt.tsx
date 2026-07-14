import { View, Text, Pressable, StyleSheet } from 'react-native';
import { GamePhase, type GameState } from '../engine/gameState';
import { type Tile as TileType, tilesMatch, tileToString, TileKind } from '../engine/tiles';
import { meetsWinRequirement } from '../engine/winCheck';
import Tile from './Tile';

type ActionPromptProps = {
  state: GameState;
  onAction: (action: any) => void;
};

type AvailableAction = {
  label: string;
  action: any;
  color: string;
  /** Tile face shown on the button (disambiguates multiple kong choices). */
  tile?: TileType;
};

/** Returns non-call-window actions (draw, discard-phase kong/win). Call window is handled by CallOverlay. */
function getAvailableActions(state: GameState): AvailableAction[] {
  const actions: AvailableAction[] = [];
  const localPlayer = state.players[0];

  if (state.phase === GamePhase.Discarding && state.activePlayer === 0) {
    // Check for concealed kong
    const counts = new Map<string, number>();
    localPlayer.hand.forEach(t => {
      const key = tileToString(t);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    for (const [key, count] of counts) {
      if (count === 4) {
        const tile = localPlayer.hand.find(t => tileToString(t) === key);
        if (tile) {
          actions.push({
            label: 'Kong',
            action: { type: 'concealed_kong', tileId: tile.id },
            color: '#7B1FA2',
            tile,
          });
        }
      }
    }

    // Check for add kong
    for (const meld of localPlayer.melds) {
      if (meld.type === 'pong') {
        const matchTile = localPlayer.hand.find(t => tilesMatch(t, meld.tiles[0]));
        if (matchTile) {
          actions.push({
            label: 'Add Kong',
            action: { type: 'add_kong', tileId: matchTile.id },
            color: '#7B1FA2',
            tile: matchTile,
          });
        }
      }
    }

    // Check for self-draw win
    if (meetsWinRequirement(localPlayer.hand, localPlayer.melds, localPlayer.bonusTiles, state, 0, true)) {
      actions.push({
        label: 'Win!',
        action: { type: 'win' },
        color: '#C62828',
      });
    }

    return actions;
  }

  // Drawing is now automatic for the human player

  return actions;
}

/** Returns the set of tile IDs in the player's hand that are relevant to available calls */
export function getCallHighlightIds(state: GameState): Set<string> {
  const ids = new Set<string>();
  if (state.phase !== GamePhase.CallWindow || !state.lastDiscard || state.lastDiscard.player === 0) {
    return ids;
  }

  const discard = state.lastDiscard.tile;
  const hand = state.players[0].hand;

  // Tiles matching the discard (for pong/kong)
  for (const t of hand) {
    if (tilesMatch(t, discard)) {
      ids.add(t.id);
    }
  }

  // Tiles forming chow sequences with the discard
  const nextPlayer = (state.lastDiscard.player + 1) % 4;
  if (nextPlayer === 0 && discard.kind === TileKind.Suited) {
    const discardStr = tileToString(discard);
    const suit = discardStr[0];
    const rank = Number(discardStr.slice(1));
    const handStrs = hand.map(t => tileToString(t));

    const sequences: [number, number][] = [
      [rank - 2, rank - 1],
      [rank - 1, rank + 1],
      [rank + 1, rank + 2],
    ];

    for (const [r1, r2] of sequences) {
      if (r1 >= 1 && r1 <= 9 && r2 >= 1 && r2 <= 9) {
        const s1 = `${suit}${r1}`;
        const s2 = `${suit}${r2}`;
        const idx1 = handStrs.indexOf(s1);
        const idx2 = handStrs.indexOf(s2);
        if (idx1 !== -1 && idx2 !== -1 && idx1 !== idx2) {
          ids.add(hand[idx1].id);
          ids.add(hand[idx2].id);
        }
      }
    }
  }

  return ids;
}

export default function ActionPrompt({ state, onAction }: ActionPromptProps) {
  const actions = getAvailableActions(state);

  if (actions.length === 0) {
    if (state.phase === GamePhase.Discarding && state.activePlayer === 0 && state.turnNumber <= 1) {
      return (
        <View style={styles.container}>
          <Text style={styles.hint}>Tap a tile to select, tap again to discard</Text>
        </View>
      );
    }
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.buttonRow}>
        {actions.map((a, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: a.color },
              pressed && styles.buttonPressed,
            ]}
            onPress={() => onAction(a.action)}
          >
            <View style={styles.buttonContent}>
              {a.tile && <Tile tile={a.tile} faceUp size="tiny" />}
              <Text style={styles.buttonText}>{a.label}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.15)',
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 10,
    minWidth: 64,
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
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  hint: {
    color: '#D4AF37',
    fontSize: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    overflow: 'hidden',
  },
});
