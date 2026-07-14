import { View, Text, StyleSheet } from 'react-native';
import MenuButton from './MenuButton';
import { type RoomPlayer } from '../protocol';

type WaitingRoomProps = {
  roomCode: string;
  players: RoomPlayer[];
  isHost: boolean;
  onStart: () => void;
  onLeave: () => void;
};

const SEAT_LABELS = ['East', 'South', 'West', 'North'];

export default function WaitingRoom({ roomCode, players, isHost, onStart, onLeave }: WaitingRoomProps) {
  const humanCount = players.filter(p => p.displayName).length;
  const aiCount = 4 - humanCount;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Room Code</Text>
      <Text style={styles.code}>{roomCode}</Text>
      <Text style={styles.subtitle}>Share this code with friends</Text>

      <View style={styles.playerList}>
        {[0, 1, 2, 3].map((seat) => {
          const player = players.find(p => p.seat === seat);
          const isEmpty = !player?.displayName;
          return (
            <View key={seat} style={styles.playerRow}>
              <Text style={styles.seatLabel}>{SEAT_LABELS[seat]}</Text>
              <Text style={[styles.playerName, isEmpty && styles.ai]}>
                {isEmpty ? 'AI' : player.displayName}
              </Text>
              {player?.isHost && <Text style={styles.hostBadge}>HOST</Text>}
              {isEmpty && <Text style={styles.aiBadge}>AI</Text>}
            </View>
          );
        })}
      </View>

      {isHost && aiCount > 0 && (
        <Text style={styles.aiHint}>
          {aiCount} empty {aiCount === 1 ? 'seat' : 'seats'} will be filled by AI
        </Text>
      )}

      <View style={styles.buttons}>
        {isHost && (
          <MenuButton
            title="Start Game"
            onPress={onStart}
          />
        )}
        <MenuButton title="Leave" onPress={onLeave} style={styles.leaveButton} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a472a',
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 18,
    color: '#C4A962',
    fontWeight: 'bold',
  },
  code: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#C4A962',
    marginBottom: 16,
  },
  playerList: {
    width: '100%',
    maxWidth: 320,
    gap: 8,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  seatLabel: {
    color: '#C4A962',
    fontSize: 14,
    fontWeight: 'bold',
    width: 50,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 16,
    flex: 1,
  },
  ai: {
    color: '#888',
    fontStyle: 'italic',
  },
  aiBadge: {
    color: '#888',
    fontSize: 12,
    fontWeight: 'bold',
    backgroundColor: 'rgba(136,136,136,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  aiHint: {
    color: '#C4A962',
    fontSize: 13,
    fontStyle: 'italic',
  },
  hostBadge: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
    backgroundColor: 'rgba(255,215,0,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  buttons: {
    gap: 16,
    marginTop: 24,
  },
  leaveButton: {
    backgroundColor: '#2d5a3a',
    borderColor: '#4a7a5a',
  },
});
