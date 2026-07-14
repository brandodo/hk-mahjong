import { Pressable, Text, StyleSheet, type ViewStyle } from 'react-native';

type MenuButtonProps = {
  title: string;
  onPress: () => void;
  style?: ViewStyle;
};

export default function MenuButton({ title, onPress, style }: MenuButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
    >
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#6B3410',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 14,
    borderWidth: 2,
    borderTopColor: '#A06830',
    borderLeftColor: '#8B5520',
    borderBottomColor: '#3A1A08',
    borderRightColor: '#4A2510',
    minWidth: 260,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 12,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
    shadowOpacity: 0.3,
    elevation: 6,
  },
  text: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
});
