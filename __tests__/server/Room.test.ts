import { Room } from '../../server/src/Room';
import { GamePhase } from '../../src/engine/gameState';
import { createTestState } from '../engine/helpers';

// Mock WebSocket
function mockWs(): any {
  return { readyState: 1, OPEN: 1, send: jest.fn() };
}

const JUNK = ['d1', 'd4', 'd7', 'c2', 'c5', 'c8', 'we', 'ws', 'ww', 'wn', 'dr'];

/** Room with 4 human players and an injected in-progress game state */
function roomWithHumans(hands: string[][]): {
  room: Room;
  clientIds: string[];
  state: ReturnType<typeof createTestState>;
} {
  const room = new Room('TEST01');
  const clientIds = ['A', 'B', 'C', 'D'].map(name => room.addPlayer(mockWs(), name).clientId);
  const state = createTestState({ hands });
  room.gameState = state;
  room.status = 'playing';
  return { room, clientIds, state };
}

describe('Room', () => {
  it('creates with a host in seat 0', () => {
    const room = new Room('ABC123');
    const ws = mockWs();
    const result = room.addPlayer(ws, 'Alice');
    expect(result.seat).toBe(0);
    expect(room.players[0]?.displayName).toBe('Alice');
    expect(room.status).toBe('waiting');
  });

  it('assigns sequential seats', () => {
    const room = new Room('ABC123');
    room.addPlayer(mockWs(), 'Alice');
    const r2 = room.addPlayer(mockWs(), 'Bob');
    const r3 = room.addPlayer(mockWs(), 'Carol');
    expect(r2.seat).toBe(1);
    expect(r3.seat).toBe(2);
  });

  it('rejects more than 4 players', () => {
    const room = new Room('ABC123');
    room.addPlayer(mockWs(), 'A');
    room.addPlayer(mockWs(), 'B');
    room.addPlayer(mockWs(), 'C');
    room.addPlayer(mockWs(), 'D');
    expect(() => room.addPlayer(mockWs(), 'E')).toThrow('Room is full');
  });

  it('only host can start game', () => {
    const room = new Room('ABC123');
    const host = room.addPlayer(mockWs(), 'Alice');
    room.addPlayer(mockWs(), 'Bob');
    room.addPlayer(mockWs(), 'Carol');
    room.addPlayer(mockWs(), 'Dave');
    expect(() => room.startGame('not-host-id')).toThrow();
    expect(() => room.startGame(host.clientId)).not.toThrow();
    expect(room.status).toBe('playing');
    room.destroy();
  });

  it('fills empty seats with AI when starting with fewer than 4 players', () => {
    const room = new Room('ABC123');
    const host = room.addPlayer(mockWs(), 'Alice');
    expect(() => room.startGame(host.clientId)).not.toThrow();
    expect(room.status).toBe('playing');
    expect(room.players.filter(p => p?.isAI)).toHaveLength(3);
    room.destroy();
  });
});

describe('Room — per-player call resolution', () => {
  it('a pass from one eligible caller does not close the window; a later pong still lands', () => {
    // Seat 0 discards b3. Seat 1 can chow (b1,b2); seat 3 can pong (b3,b3).
    const { room, clientIds, state } = roomWithHumans([
      ['b3', ...JUNK, 'c3', 'c4'],
      ['b1', 'b2', ...JUNK],
      [...JUNK, 'c1', 'c1'],
      ['b3', 'b3', ...JUNK],
    ]);

    room.handleAction(clientIds[0], { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    // Seat 1 passes — the window must stay open for seat 3
    room.handleAction(clientIds[1], { type: 'pass' });
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    // Seat 3 pongs — now the window resolves in seat 3's favor
    room.handleAction(clientIds[3], { type: 'pong' });
    expect(room.gameState!.phase).toBe(GamePhase.Discarding);
    expect(room.gameState!.activePlayer).toBe(3);
    expect(room.gameState!.players[3].melds).toHaveLength(1);

    room.destroy();
  });

  it('a lower-priority claim arriving first does not beat a later win claim', () => {
    // Seat 0 discards b1. Seat 1 can pong; seat 2 can win.
    const { room, clientIds, state } = roomWithHumans([
      ['b1', ...JUNK, 'c3', 'c4'],
      ['b1', 'b1', ...JUNK],
      ['b1', 'b1', 'b2', 'b3', 'b4', 'c1', 'c2', 'c3', 'd1', 'd2', 'd3', 'dr', 'dr'],
      [...JUNK, 'd2', 'd2'],
    ]);
    room.gameState = { ...state, minFaan: 0 };

    room.handleAction(clientIds[0], { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    // Pong claim arrives first — must not resolve while seat 2 is undecided
    room.handleAction(clientIds[1], { type: 'pong' });
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    // Win claim arrives second but has higher priority
    room.handleAction(clientIds[2], { type: 'win' });
    expect(room.gameState!.phase).toBe(GamePhase.Finished);
    expect(room.gameState!.winner).toBe(2);
    // The pong never happened
    expect(room.gameState!.players[1].melds).toHaveLength(0);

    room.destroy();
  });

  it('all eligible callers passing closes the window and play moves on', () => {
    const { room, clientIds, state } = roomWithHumans([
      ['b3', ...JUNK, 'c3', 'c4'],
      ['b1', 'b2', ...JUNK],
      [...JUNK, 'c1', 'c1'],
      ['b3', 'b3', ...JUNK],
    ]);

    room.handleAction(clientIds[0], { type: 'discard', tileId: state.players[0].hand[0].id });
    room.handleAction(clientIds[1], { type: 'pass' });
    room.handleAction(clientIds[3], { type: 'pass' });

    // Window resolved as pass: next player (seat 1) is auto-drawn into Discarding
    expect(room.gameState!.phase).toBe(GamePhase.Discarding);
    expect(room.gameState!.activePlayer).toBe(1);

    room.destroy();
  });

  it('ignores input from ineligible seats and rejects invalid claims', () => {
    const { room, clientIds, state } = roomWithHumans([
      ['b3', ...JUNK, 'c3', 'c4'],
      ['b1', 'b2', ...JUNK],
      [...JUNK, 'c1', 'c1'],
      ['b3', 'b3', ...JUNK],
    ]);

    room.handleAction(clientIds[0], { type: 'discard', tileId: state.players[0].hand[0].id });

    // Seat 2 has no options; its pass must not count towards resolution
    room.handleAction(clientIds[2], { type: 'pass' });
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    // Invalid claim from an eligible seat is rejected and the window stays open
    room.handleAction(clientIds[1], { type: 'pong' }); // seat 1 can only chow
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    room.destroy();
  });

  it('call window times out: unresponsive seats count as pass', () => {
    jest.useFakeTimers();
    try {
      const { room, clientIds, state } = roomWithHumans([
        ['b3', ...JUNK, 'c3', 'c4'],
        ['b1', 'b2', ...JUNK],
        [...JUNK, 'c1', 'c1'],
        ['b3', 'b3', ...JUNK],
      ]);

      room.handleAction(clientIds[0], { type: 'discard', tileId: state.players[0].hand[0].id });
      expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

      // Nobody responds; the 8s timer resolves the window as all-pass
      jest.advanceTimersByTime(8000);
      expect(room.gameState!.phase).toBe(GamePhase.Discarding);
      expect(room.gameState!.activePlayer).toBe(1);

      room.destroy();
    } finally {
      jest.useRealTimers();
    }
  });
});
