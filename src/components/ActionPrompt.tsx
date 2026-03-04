import { View, Text, Pressable, StyleSheet } from 'react-native';
import { GamePhase, type GameState } from '../engine/gameState';
import { type Tile, tilesMatch, tileToString, TileKind } from '../engine/tiles';
import { isWinningHandFromTiles } from '../engine/winDetection';

type ActionPromptProps = {
  state: GameState;
  onAction: (action: any) => void;
};

type AvailableAction = {
  label: string;
  action: any;
  color: string;
};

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
            color: '#9C27B0',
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
            color: '#9C27B0',
          });
        }
      }
    }

    // Check for self-draw win
    if (isWinningHandFromTiles(localPlayer.hand, localPlayer.melds)) {
      actions.push({
        label: 'Win!',
        action: { type: 'win' },
        color: '#F44336',
      });
    }

    return actions;
  }

  if (state.phase === GamePhase.CallWindow && state.lastDiscard && state.lastDiscard.player !== 0) {
    const discard = state.lastDiscard.tile;
    const hand = localPlayer.hand;

    // Check pong
    const matchCount = hand.filter(t => tilesMatch(t, discard)).length;
    if (matchCount >= 2) {
      actions.push({
        label: 'Pong',
        action: { type: 'pong' },
        color: '#FF9800',
      });
    }

    // Check kong
    if (matchCount >= 3) {
      actions.push({
        label: 'Kong',
        action: { type: 'kong' },
        color: '#9C27B0',
      });
    }

    // Check chow (only if we're next in turn)
    const nextPlayer = (state.lastDiscard.player + 1) % 4;
    if (nextPlayer === 0 && discard.kind === TileKind.Suited) {
      const discardStr = tileToString(discard);
      const suit = discardStr[0];
      const rank = Number(discardStr.slice(1));
      const handStrs = hand.map(t => tileToString(t));

      // Check all possible sequences containing the discard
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
            actions.push({
              label: 'Chow',
              action: { type: 'chow', tiles: [hand[idx1].id, hand[idx2].id] },
              color: '#2196F3',
            });
            break; // One chow option is enough for the prompt
          }
        }
      }
    }

    // Check discard win
    const handWithDiscard = [...hand, discard];
    if (isWinningHandFromTiles(handWithDiscard, localPlayer.melds)) {
      actions.push({
        label: 'Win!',
        action: { type: 'win' },
        color: '#F44336',
      });
    }

    // Always show pass
    actions.push({
      label: 'Pass',
      action: { type: 'pass' },
      color: '#607D8B',
    });
  }

  if (state.phase === GamePhase.Drawing && state.activePlayer === 0) {
    actions.push({
      label: 'Draw',
      action: { type: 'draw' },
      color: '#4CAF50',
    });
  }

  return actions;
}

export default function ActionPrompt({ state, onAction }: ActionPromptProps) {
  const actions = getAvailableActions(state);

  if (actions.length === 0) {
    if (state.phase === GamePhase.Discarding && state.activePlayer === 0) {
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
            style={[styles.button, { backgroundColor: a.color }]}
            onPress={() => onAction(a.action)}
          >
            <Text style={styles.buttonText}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 12,
    borderRadius: 12,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  hint: {
    color: '#C4A962',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 8,
  },
});
