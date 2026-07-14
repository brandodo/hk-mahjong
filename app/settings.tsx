import { View, Text, ScrollView, StyleSheet, Switch, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSettingsStore, type Difficulty } from '../src/store/settingsStore';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const FAAN_OPTIONS = [0, 1, 2, 3, 4, 5];

export default function SettingsScreen() {
  const router = useRouter();
  const {
    difficulty, minFaan, soundEnabled, autoPass,
    setDifficulty, setMinFaan, toggleSound, toggleAutoPass,
  } = useSettingsStore();

  return (
    <View style={styles.container}>
      <View style={styles.border} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.card}>
          <View style={styles.section}>
            <Text style={styles.label}>AI Difficulty</Text>
            <View style={styles.row}>
              {DIFFICULTIES.map((d) => (
                <Pressable
                  key={d}
                  style={({ pressed }) => [
                    styles.chip,
                    difficulty === d && styles.chipActive,
                    pressed && styles.chipPressed,
                  ]}
                  onPress={() => setDifficulty(d)}
                >
                  <Text style={[styles.chipText, difficulty === d && styles.chipTextActive]}>
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text style={styles.label}>Minimum Faan</Text>
            <Text style={styles.hint}>Minimum scoring threshold to win a hand</Text>
            <View style={styles.row}>
              {FAAN_OPTIONS.map((n) => (
                <Pressable
                  key={n}
                  style={({ pressed }) => [
                    styles.chip,
                    minFaan === n && styles.chipActive,
                    pressed && styles.chipPressed,
                  ]}
                  onPress={() => setMinFaan(n)}
                >
                  <Text style={[styles.chipText, minFaan === n && styles.chipTextActive]}>
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.label}>Sound</Text>
                <Text style={styles.hint}>Enable game sound effects</Text>
              </View>
              <Switch
                value={soundEnabled}
                onValueChange={toggleSound}
                trackColor={{ false: '#333', true: '#6B3410' }}
                thumbColor={soundEnabled ? '#FFD700' : '#888'}
              />
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.label}>Auto-Pass</Text>
                <Text style={styles.hint}>Automatically pass when no calls available</Text>
              </View>
              <Switch
                value={autoPass}
                onValueChange={toggleAutoPass}
                trackColor={{ false: '#333', true: '#6B3410' }}
                thumbColor={autoPass ? '#FFD700' : '#888'}
              />
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B2618',
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 4,
    borderColor: '#2A1810',
    zIndex: 1,
    pointerEvents: 'none',
  },
  content: {
    padding: 24,
    paddingTop: 64,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 24,
    letterSpacing: 1,
    textShadowColor: 'rgba(212, 175, 55, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  card: {
    backgroundColor: '#0D2818',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
  },
  section: {
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 16,
  },
  label: {
    fontSize: 16,
    color: '#E8DCC8',
    fontWeight: '600',
    marginBottom: 2,
  },
  hint: {
    fontSize: 12,
    color: '#777',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  chipActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderColor: '#D4AF37',
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipText: {
    color: '#888',
    fontSize: 15,
  },
  chipTextActive: {
    color: '#FFD700',
    fontWeight: 'bold',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    marginTop: 24,
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 36,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#D4AF37',
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  backText: {
    color: '#D4AF37',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
