import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useMultiplayerStore } from '../src/store/multiplayerStore';
import WaitingRoom from '../src/components/WaitingRoom';
import MenuButton from '../src/components/MenuButton';

const DEFAULT_SERVER_URL = 'wss://solution-craig-sole-lights.trycloudflare.com';

export default function MultiplayerScreen() {
  const router = useRouter();
  const {
    connectionStatus,
    roomCode,
    seat,
    players,
    roomStatus,
    gameState,
    lastError,
    connect,
    disconnect,
    createRoom,
    joinRoom,
    startGame,
  } = useMultiplayerStore();

  const [displayName, setDisplayName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');

  // If game has started, navigate to multiplayer game screen
  if (gameState && roomStatus === 'playing') {
    router.replace('/multiplayer-game');
    return null;
  }

  // Show waiting room once in a room
  if (roomCode && seat !== null) {
    return (
      <WaitingRoom
        roomCode={roomCode}
        players={players}
        isHost={seat === 0}
        onStart={startGame}
        onLeave={() => {
          disconnect();
          setMode('menu');
        }}
      />
    );
  }

  // Connecting state
  if (connectionStatus === 'connecting') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.statusText}>Connecting...</Text>
      </View>
    );
  }

  const handleCreate = () => {
    if (!displayName.trim()) return;
    connect(DEFAULT_SERVER_URL);
    // Wait for connection, then create room
    const unsub = useMultiplayerStore.subscribe((state) => {
      if (state.connectionStatus === 'connected') {
        state.createRoom(displayName.trim());
        unsub();
      }
    });
  };

  const handleJoin = () => {
    if (!displayName.trim() || !joinCode.trim()) return;
    connect(DEFAULT_SERVER_URL);
    const unsub = useMultiplayerStore.subscribe((state) => {
      if (state.connectionStatus === 'connected') {
        state.joinRoom(joinCode.trim(), displayName.trim());
        unsub();
      }
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Play Online</Text>

      {lastError && <Text style={styles.error}>{lastError}</Text>}

      {mode === 'menu' && (
        <View style={styles.menuButtons}>
          <MenuButton title="Create Room" onPress={() => setMode('create')} />
          <MenuButton title="Join Room" onPress={() => setMode('join')} />
          <MenuButton
            title="Back"
            onPress={() => router.back()}
            style={styles.backButton}
          />
        </View>
      )}

      {mode === 'create' && (
        <View style={styles.form}>
          <Text style={styles.label}>Display Name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Enter your name"
            placeholderTextColor="#666"
            maxLength={20}
            autoFocus
          />
          <MenuButton title="Create Room" onPress={handleCreate} />
          <MenuButton
            title="Back"
            onPress={() => setMode('menu')}
            style={styles.backButton}
          />
        </View>
      )}

      {mode === 'join' && (
        <View style={styles.form}>
          <Text style={styles.label}>Display Name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Enter your name"
            placeholderTextColor="#666"
            maxLength={20}
            autoFocus
          />
          <Text style={styles.label}>Room Code</Text>
          <TextInput
            style={[styles.input, styles.codeInput]}
            value={joinCode}
            onChangeText={(t) => setJoinCode(t.toUpperCase())}
            placeholder="ABCDEF"
            placeholderTextColor="#666"
            maxLength={6}
            autoCapitalize="characters"
          />
          <MenuButton title="Join Room" onPress={handleJoin} />
          <MenuButton
            title="Back"
            onPress={() => setMode('menu')}
            style={styles.backButton}
          />
        </View>
      )}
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 24,
  },
  menuButtons: {
    gap: 20,
  },
  form: {
    width: '100%',
    maxWidth: 320,
    gap: 12,
    alignItems: 'center',
  },
  label: {
    color: '#C4A962',
    fontSize: 14,
    fontWeight: 'bold',
    alignSelf: 'flex-start',
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: '#C0B090',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  codeInput: {
    fontSize: 24,
    letterSpacing: 6,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: '#2d5a3a',
    borderColor: '#4a7a5a',
  },
  statusText: {
    color: '#FFD700',
    fontSize: 18,
    marginTop: 16,
  },
  error: {
    color: '#FF6B6B',
    fontSize: 14,
    backgroundColor: 'rgba(255,0,0,0.1)',
    padding: 8,
    borderRadius: 8,
  },
});
