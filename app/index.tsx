import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import MenuButton from '../src/components/MenuButton';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hong Kong Mahjong</Text>
      <Text style={styles.subtitle}>Traditional 4-Player Game</Text>
      <View style={styles.buttonGroup}>
        <MenuButton
          title="Play vs AI"
          onPress={() => router.push('/game')}
        />
        <MenuButton
          title="Settings"
          onPress={() => router.push('/settings')}
        />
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
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#C4A962',
    marginBottom: 48,
  },
  buttonGroup: {
    gap: 20,
  },
});
