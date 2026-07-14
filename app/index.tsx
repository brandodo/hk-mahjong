import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import MenuButton from '../src/components/MenuButton';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Decorative border */}
      <View style={styles.border} />

      <View style={styles.titleSection}>
        <Text style={styles.titleChinese}>{'\u9999\u6E2F\u9EBB\u96C0'}</Text>
        <Text style={styles.title}>Hong Kong Mahjong</Text>
        <View style={styles.titleDivider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerDiamond}>{'\u25C6'}</Text>
          <View style={styles.dividerLine} />
        </View>
        <Text style={styles.subtitle}>Traditional 4-Player Game</Text>
      </View>

      <View style={styles.buttonGroup}>
        <MenuButton
          title="Play vs AI"
          onPress={() => router.push('/game')}
        />
        <MenuButton
          title="Play Online"
          onPress={() => router.push('/multiplayer')}
        />
        <MenuButton
          title="How to Play"
          onPress={() => router.push('/tutorial')}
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
    backgroundColor: '#0B2618',
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 4,
    borderColor: '#2A1810',
    borderRadius: 0,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  titleChinese: {
    fontSize: 28,
    color: '#D4AF37',
    marginBottom: 4,
    letterSpacing: 8,
    textShadowColor: 'rgba(212, 175, 55, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  titleDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 8,
  },
  dividerLine: {
    width: 60,
    height: 1,
    backgroundColor: '#D4AF37',
    opacity: 0.5,
  },
  dividerDiamond: {
    color: '#D4AF37',
    fontSize: 10,
    opacity: 0.7,
  },
  subtitle: {
    fontSize: 15,
    color: '#8B9A7E',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  buttonGroup: {
    gap: 16,
  },
});
