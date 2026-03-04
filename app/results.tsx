import { useRouter, useLocalSearchParams } from 'expo-router';
import { Wind } from '../src/engine/tiles';
import GameResults from '../src/components/GameResults';

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ scores?: string; seatWinds?: string }>();

  const scores: [number, number, number, number] = params.scores
    ? JSON.parse(params.scores)
    : [0, 0, 0, 0];

  const seatWinds: [Wind, Wind, Wind, Wind] = params.seatWinds
    ? JSON.parse(params.seatWinds)
    : [Wind.East, Wind.South, Wind.West, Wind.North];

  return (
    <GameResults
      scores={scores}
      seatWinds={seatWinds}
      onPlayAgain={() => router.replace('/game')}
      onHome={() => router.replace('/')}
    />
  );
}
