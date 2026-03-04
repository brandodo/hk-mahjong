import { View, Text, StyleSheet, Switch, Pressable } from 'react-native';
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
      <Text style={styles.title}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.label}>AI Difficulty</Text>
        <View style={styles.row}>
          {DIFFICULTIES.map((d) => (
            <Pressable
              key={d}
              style={[styles.chip, difficulty === d && styles.chipActive]}
              onPress={() => setDifficulty(d)}
            >
              <Text style={[styles.chipText, difficulty === d && styles.chipTextActive]}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Minimum Faan</Text>
        <View style={styles.row}>
          {FAAN_OPTIONS.map((n) => (
            <Pressable
              key={n}
              style={[styles.chip, minFaan === n && styles.chipActive]}
              onPress={() => setMinFaan(n)}
            >
              <Text style={[styles.chipText, minFaan === n && styles.chipTextActive]}>
                {n}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.switchRow}>
          <Text style={styles.label}>Sound</Text>
          <Switch value={soundEnabled} onValueChange={toggleSound} />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.switchRow}>
          <Text style={styles.label}>Auto-Pass</Text>
          <Switch value={autoPass} onValueChange={toggleAutoPass} />
        </View>
      </View>

      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>Back</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a472a',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 18,
    color: '#E0D5C0',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#2d5a3a',
    borderWidth: 1,
    borderColor: '#4a7a5a',
  },
  chipActive: {
    backgroundColor: '#8B4513',
    borderColor: '#D4A574',
  },
  chipText: {
    color: '#A0A0A0',
    fontSize: 16,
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
    marginTop: 32,
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D4A574',
  },
  backText: {
    color: '#D4A574',
    fontSize: 16,
  },
});
