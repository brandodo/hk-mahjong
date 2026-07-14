import { filterStateForPlayer } from '../../server/src/stateFilter';
import { initGame, applyAction } from '../../src/engine/game';

describe('filterStateForPlayer', () => {
  const state = initGame({});

  it('includes full hand for the target player', () => {
    const filtered = filterStateForPlayer(state, 0);
    expect(Array.isArray(filtered.players[0].hand)).toBe(true);
    expect((filtered.players[0].hand as any[]).length).toBe(state.players[0].hand.length);
  });

  it('replaces other players hands with tile counts', () => {
    const filtered = filterStateForPlayer(state, 0);
    expect(typeof filtered.players[1].hand).toBe('number');
    expect(typeof filtered.players[2].hand).toBe('number');
    expect(typeof filtered.players[3].hand).toBe('number');
    expect(filtered.players[1].hand).toBe(state.players[1].hand.length);
  });

  it('includes melds, discards, and bonus tiles for all players', () => {
    const filtered = filterStateForPlayer(state, 0);
    for (let i = 0; i < 4; i++) {
      expect(filtered.players[i].melds).toEqual(state.players[i].melds);
      expect(filtered.players[i].discards).toEqual(
        state.players[i].discards.map(d => ({ tile: d.tile, seq: d.seq }))
      );
      expect(filtered.players[i].bonusTiles).toEqual(state.players[i].bonusTiles);
    }
  });

  it('discards carry their global sequence number', () => {
    const seeded = initGame({ seed: 7 });
    const dealer = seeded.activePlayer;
    const after = applyAction(seeded, { type: 'discard', tileId: seeded.players[dealer].hand[0].id });

    const filtered = filterStateForPlayer(after, 0);
    const discards = filtered.players[dealer].discards;
    expect(discards).toHaveLength(1);
    expect(discards[0].tile).toEqual(after.players[dealer].discards[0].tile);
    expect(discards[0].seq).toBe(1);
  });

  it('includes wallCount but not the wall itself', () => {
    const filtered = filterStateForPlayer(state, 0);
    expect(filtered.wallCount).toBe(state.wall.live.length);
    expect((filtered as any).wall).toBeUndefined();
  });

  it('filters correctly for different seat indices', () => {
    const filtered2 = filterStateForPlayer(state, 2);
    expect(Array.isArray(filtered2.players[2].hand)).toBe(true);
    expect(typeof filtered2.players[0].hand).toBe('number');
  });
});
