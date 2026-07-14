import { useRouter, useLocalSearchParams } from 'expo-router';
import { Wind } from '../src/engine/tiles';
import { useGameStore } from '../src/store/gameStore';
import GameResults from '../src/components/GameResults';

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ scores?: string; seatWinds?: string }>();
  const round = useGameStore((s) => s.round);
  const reset = useGameStore((s) => s.reset);

  // Prefer navigation params; fall back to the store's round state
  const scores: [number, number, number, number] = params.scores
    ? JSON.parse(Array.isArray(params.scores) ? params.scores[0] : params.scores)
    : round?.scores ?? [0, 0, 0, 0];

  // Seats identified by their starting winds (seat 0 = East = you)
  const seatWinds: [Wind, Wind, Wind, Wind] = params.seatWinds
    ? JSON.parse(Array.isArray(params.seatWinds) ? params.seatWinds[0] : params.seatWinds)
    : [Wind.East, Wind.South, Wind.West, Wind.North];

  return (
    <GameResults
      scores={scores}
      seatWinds={seatWinds}
      onPlayAgain={() => {
        // /game resets and starts a fresh full game on mount
        router.replace('/game');
      }}
      onHome={() => {
        reset();
        router.replace('/');
      }}
    />
  );
}
