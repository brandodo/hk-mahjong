import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

type SectionProps = { title: string; children: React.ReactNode };

function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletDot}>{'\u2022'}</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

function SubHeader({ children }: { children: React.ReactNode }) {
  return <Text style={styles.subHeader}>{children}</Text>;
}

export default function TutorialScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.border} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>How to Play</Text>
        <Text style={styles.subtitle}>Hong Kong Mahjong Rules</Text>

        <Section title="Overview">
          <P>
            Mahjong is a tile-based game for 4 players. The goal is to be the
            first to complete a winning hand of 14 tiles by drawing and
            discarding tiles each turn.
          </P>
        </Section>

        <Section title="The Tiles">
          <SubHeader>Suited Tiles (3 suits, ranks 1-9, 4 copies each)</SubHeader>
          <Bullet>Characters (萬) — red numerals</Bullet>
          <Bullet>Bamboo (索) — green sticks</Bullet>
          <Bullet>Dots (筒) — blue circles</Bullet>

          <SubHeader>Honor Tiles (4 copies each)</SubHeader>
          <Bullet>Winds — East (東), South (南), West (西), North (北)</Bullet>
          <Bullet>Dragons — Red (中), Green (發), White (白)</Bullet>

          <SubHeader>Bonus Tiles (1 copy each)</SubHeader>
          <Bullet>4 Flowers and 4 Seasons — scored separately, replaced from dead wall</Bullet>
        </Section>

        <Section title="Game Flow">
          <P>
            Each player starts with 13 tiles (dealer gets 14). On your turn:
          </P>
          <Bullet>A tile is automatically drawn from the wall</Bullet>
          <Bullet>Select a tile from your hand, then tap it again to discard it</Bullet>
          <Bullet>After a discard, other players may claim the tile</Bullet>
          <P>
            Play continues counter-clockwise until someone wins or the wall is
            exhausted (draw game).
          </P>
        </Section>

        <Section title="Winning Hand">
          <P>
            A standard winning hand consists of 14 tiles arranged as:
          </P>
          <Bullet>4 sets (melds) + 1 pair</Bullet>
          <P>
            Each set is either:
          </P>
          <Bullet>Chow — 3 consecutive tiles of the same suit (e.g. 2-3-4 of Bamboo)</Bullet>
          <Bullet>Pong — 3 identical tiles (e.g. three Red Dragons)</Bullet>
          <Bullet>Kong — 4 identical tiles (counts as one set, draw a replacement)</Bullet>
        </Section>

        <Section title="Calling Tiles">
          <P>
            When another player discards a tile, you may claim it:
          </P>
          <Bullet>
            Chow — claim the discard to complete a sequence (only from the player to your left)
          </Bullet>
          <Bullet>
            Pong — claim the discard to complete a triplet (from any player)
          </Bullet>
          <Bullet>
            Kong — claim the discard to complete a quad (from any player)
          </Bullet>
          <Bullet>
            Win — claim the discard to complete your winning hand (from any player)
          </Bullet>
          <P>
            Priority: Win {'>'} Kong/Pong {'>'} Chow. If you don't want to
            claim, tap Pass or let the timer expire.
          </P>
        </Section>

        <Section title="Kong (Special Rules)">
          <Bullet>
            Exposed Kong — claim a discard when you hold 3 matching tiles
          </Bullet>
          <Bullet>
            Concealed Kong — declare during your turn when you hold 4 matching tiles
          </Bullet>
          <Bullet>
            Add Kong — add a drawn tile to an existing Pong
          </Bullet>
          <P>
            After any Kong, draw a replacement tile from the dead wall.
          </P>
        </Section>

        <Section title="Scoring (Faan)">
          <P>
            Hong Kong Mahjong uses a faan (番) scoring system. Your hand must
            meet the minimum faan requirement (default: 3 faan) to win.
          </P>

          <SubHeader>Common Scoring Elements</SubHeader>
          <Bullet>All Chows (平和) — 1 faan</Bullet>
          <Bullet>All Pongs (對對和) — 3 faan</Bullet>
          <Bullet>Mixed One Suit (混一色) — 3 faan</Bullet>
          <Bullet>Pure One Suit (清一色) — 7 faan</Bullet>
          <Bullet>All Honors (字一色) — 10 faan</Bullet>
          <Bullet>Self-Drawn Win (自摸) — 1 faan</Bullet>
          <Bullet>Seat/Prevailing Wind Pong — 1 faan each</Bullet>
          <Bullet>Dragon Pong — 1 faan each</Bullet>
          <Bullet>Bonus Tiles (Flowers/Seasons) — 1 faan each</Bullet>

          <SubHeader>Payment</SubHeader>
          <P>
            Points increase exponentially with faan. The loser(s) pay the winner.
            If the winner self-draws, all 3 other players pay. If the winner
            claims a discard, the discarder pays for all.
          </P>
        </Section>

        <Section title="Winds & Rounds">
          <P>
            Each game consists of rounds named after the four winds. Each player
            is assigned a seat wind that determines turn order and scoring bonuses.
          </P>
          <Bullet>
            The East wind player is the dealer and starts first
          </Bullet>
          <Bullet>
            Having a Pong of your seat wind or the prevailing (round) wind earns bonus faan
          </Bullet>
        </Section>

        <Section title="Tips for Beginners">
          <Bullet>Focus on building one or two suits to aim for Mixed/Pure One Suit</Bullet>
          <Bullet>Pay attention to what others discard — avoid giving them tiles they need</Bullet>
          <Bullet>Don't forget the minimum faan requirement before declaring a win</Bullet>
          <Bullet>Concealed hands score higher — avoid calling melds unless it helps you win faster</Bullet>
          <Bullet>Bonus tiles are free faan — they help you reach the minimum</Bullet>
        </Section>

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
    paddingBottom: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    letterSpacing: 1,
    textShadowColor: 'rgba(212, 175, 55, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#8B9A7E',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 24,
    marginTop: 4,
  },
  section: {
    backgroundColor: '#0D2818',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.12)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#D4AF37',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  subHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: '#B8A878',
    marginTop: 12,
    marginBottom: 6,
  },
  body: {
    fontSize: 14,
    color: '#C8C0B0',
    lineHeight: 21,
    marginBottom: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    paddingLeft: 4,
    marginBottom: 4,
  },
  bulletDot: {
    color: '#D4AF37',
    fontSize: 14,
    lineHeight: 21,
    width: 16,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: '#C8C0B0',
    lineHeight: 21,
  },
  backButton: {
    marginTop: 8,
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
