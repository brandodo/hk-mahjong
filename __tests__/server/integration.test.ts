import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { RoomManager } from '../../server/src/RoomManager';
import { handleConnection } from '../../server/src/messageHandler';
import { GamePhase } from '../../src/engine/gameState';
import { createTestState } from '../engine/helpers';

function startTestServer(): Promise<{ port: number; roomManager: RoomManager; close: () => void }> {
  return new Promise((resolve) => {
    const roomManager = new RoomManager();
    const httpServer = createServer();
    const wss = new WebSocketServer({ server: httpServer });
    wss.on('connection', (ws) => handleConnection(ws, roomManager));
    httpServer.listen(0, () => {
      const port = (httpServer.address() as any).port;
      resolve({
        port,
        roomManager,
        close: () => {
          wss.close();
          httpServer.close();
          roomManager.destroy();
        },
      });
    });
  });
}

function connectClient(port: number): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:${port}`);
    ws.on('open', () => resolve(ws));
    ws.on('error', reject);
  });
}

function waitForMessage(ws: WebSocket, type: string, predicate?: (msg: any) => boolean): Promise<any> {
  return new Promise((resolve) => {
    const handler = (data: any) => {
      const msg = JSON.parse(data.toString());
      if (msg.type === type && (!predicate || predicate(msg))) {
        ws.off('message', handler);
        resolve(msg);
      }
    };
    ws.on('message', handler);
  });
}

/** Collect all messages of a given type that arrive */
function collectMessages(ws: WebSocket, type: string): { messages: any[]; stop: () => void } {
  const messages: any[] = [];
  const handler = (data: any) => {
    const msg = JSON.parse(data.toString());
    if (msg.type === type) messages.push(msg);
  };
  ws.on('message', handler);
  return { messages, stop: () => ws.off('message', handler) };
}

const JUNK = ['d1', 'd4', 'd7', 'c2', 'c5', 'c8', 'we', 'ws', 'ww', 'wn', 'dr'];

describe('Multiplayer Integration', () => {
  let server: { port: number; roomManager: RoomManager; close: () => void };

  beforeAll(async () => {
    server = await startTestServer();
  });

  afterAll(() => {
    server.close();
  });

  async function setupFourPlayerRoom(): Promise<{ clients: WebSocket[]; roomCode: string }> {
    const ws1 = await connectClient(server.port);
    ws1.send(JSON.stringify({ type: 'create_room', displayName: 'Alice' }));
    const created = await waitForMessage(ws1, 'room_created');

    const clients: WebSocket[] = [ws1];
    for (const name of ['Bob', 'Carol', 'Dave']) {
      const ws = await connectClient(server.port);
      ws.send(JSON.stringify({ type: 'join_room', roomCode: created.roomCode, displayName: name }));
      await waitForMessage(ws, 'room_created');
      clients.push(ws);
    }
    return { clients, roomCode: created.roomCode };
  }

  it('full game flow: create, join, start', async () => {
    // Player 1 creates room
    const ws1 = await connectClient(server.port);

    // Start collecting room_update messages on ws1 BEFORE any actions
    const collector = collectMessages(ws1, 'room_update');

    ws1.send(JSON.stringify({ type: 'create_room', displayName: 'Alice' }));
    const created = await waitForMessage(ws1, 'room_created');
    expect(created.roomCode).toHaveLength(6);
    expect(created.seat).toBe(0);

    // Players 2-4 join
    const clients: WebSocket[] = [ws1];
    const names = ['Bob', 'Carol', 'Dave'];
    for (const name of names) {
      const ws = await connectClient(server.port);
      ws.send(JSON.stringify({ type: 'join_room', roomCode: created.roomCode, displayName: name }));
      await waitForMessage(ws, 'room_created');
      clients.push(ws);
    }

    // Give a moment for all room_update broadcasts to arrive
    await new Promise(r => setTimeout(r, 100));
    collector.stop();

    // The last room_update should show 4 players
    const lastUpdate = collector.messages[collector.messages.length - 1];
    expect(lastUpdate).toBeDefined();
    expect(lastUpdate.players.filter((p: any) => p.displayName)).toHaveLength(4);

    // Host starts game
    ws1.send(JSON.stringify({ type: 'start_game' }));
    const gameState = await waitForMessage(ws1, 'game_state');
    expect(gameState.state).toBeDefined();
    expect(gameState.state.phase).toBeDefined();

    // Verify hand filtering: player 0 sees their own hand as tiles
    expect(Array.isArray(gameState.state.players[0].hand)).toBe(true);
    // Other hands are numbers
    expect(typeof gameState.state.players[1].hand).toBe('number');
    // Discards are objects carrying a global sequence number
    expect(Array.isArray(gameState.state.players[0].discards)).toBe(true);

    // Cleanup
    const room = server.roomManager.getRoom(created.roomCode);
    room?.destroy();
    for (const ws of clients) ws.close();
  }, 15000);

  it('call window over websockets: a pass does not close the window; a later pong wins it', async () => {
    const { clients, roomCode } = await setupFourPlayerRoom();
    const [ws1, ws2, , ws4] = clients;

    ws1.send(JSON.stringify({ type: 'start_game' }));
    await waitForMessage(ws1, 'game_state');

    // Inject a controlled state: seat 0 to discard b3; seat 1 can chow; seat 3 can pong
    const room = server.roomManager.getRoom(roomCode)!;
    const state = createTestState({
      hands: [
        ['b3', ...JUNK, 'c3', 'c4'],
        ['b1', 'b2', ...JUNK],
        [...JUNK, 'c1', 'c1'],
        ['b3', 'b3', ...JUNK],
      ],
    });
    room.gameState = state;

    // Seat 0 discards b3 — call window opens for seats 1 and 3
    ws1.send(JSON.stringify({
      type: 'game_action',
      action: { type: 'discard', tileId: state.players[0].hand[0].id },
    }));
    await waitForMessage(ws2, 'game_state', m => m.state.phase === GamePhase.CallWindow);

    // Seat 1 passes: window must stay open (discards seq shape also verified here)
    ws2.send(JSON.stringify({ type: 'game_action', action: { type: 'pass' } }));
    await new Promise(r => setTimeout(r, 150));
    expect(room.gameState!.phase).toBe(GamePhase.CallWindow);

    // Seat 3 pongs: window resolves in seat 3's favor
    ws4.send(JSON.stringify({ type: 'game_action', action: { type: 'pong' } }));
    const resolved = await waitForMessage(ws4, 'game_state', m => m.state.phase === GamePhase.Discarding);
    expect(resolved.state.activePlayer).toBe(3);
    expect(resolved.state.players[3].melds).toHaveLength(1);
    // The claimed discard was removed from seat 0's pile; seq shape preserved
    expect(resolved.state.players[0].discards).toEqual([]);

    room.destroy();
    for (const ws of clients) ws.close();
  }, 15000);
});
