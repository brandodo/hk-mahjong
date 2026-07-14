import { create } from 'zustand';
import { type GameAction } from '../engine/gameState';
import {
  type ClientMessage,
  type ServerMessage,
  type ClientGameState,
  type RoomPlayer,
  type RoomStatus,
} from '../protocol';

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

type MultiplayerStore = {
  // Connection
  ws: WebSocket | null;
  connectionStatus: ConnectionStatus;
  serverUrl: string;

  // Room
  roomCode: string | null;
  seat: number | null;
  playerId: string | null;
  players: RoomPlayer[];
  roomStatus: RoomStatus | null;

  // Game
  gameState: ClientGameState | null;

  // Error
  lastError: string | null;

  // Actions
  connect: (serverUrl: string) => void;
  disconnect: () => void;
  createRoom: (displayName: string) => void;
  joinRoom: (roomCode: string, displayName: string) => void;
  sendAction: (action: GameAction) => void;
  startGame: () => void;
  reset: () => void;
};

export const useMultiplayerStore = create<MultiplayerStore>((set, get) => ({
  ws: null,
  connectionStatus: 'disconnected',
  serverUrl: '',
  roomCode: null,
  seat: null,
  playerId: null,
  players: [],
  roomStatus: null,
  gameState: null,
  lastError: null,

  connect: (serverUrl: string) => {
    const existing = get().ws;
    if (existing) existing.close();

    set({ connectionStatus: 'connecting', serverUrl, lastError: null });

    const ws = new WebSocket(serverUrl);

    ws.onopen = () => {
      set({ ws, connectionStatus: 'connected' });
    };

    ws.onclose = () => {
      set({ connectionStatus: 'disconnected', ws: null });
      // Auto-reconnect if we were in a game
      const { roomCode, playerId } = get();
      if (roomCode && playerId) {
        setTimeout(() => {
          const store = get();
          if (store.connectionStatus === 'disconnected' && store.roomCode) {
            store.connect(store.serverUrl);
          }
        }, 2000);
      }
    };

    ws.onerror = () => {
      set({ lastError: 'Connection failed' });
    };

    ws.onmessage = (event) => {
      const msg: ServerMessage = JSON.parse(event.data as string);
      handleServerMessage(msg);
    };
  },

  disconnect: () => {
    const { ws } = get();
    if (ws) {
      const msg: ClientMessage = { type: 'leave_room' };
      ws.send(JSON.stringify(msg));
      ws.close();
    }
    set({
      ws: null,
      connectionStatus: 'disconnected',
      roomCode: null,
      seat: null,
      playerId: null,
      players: [],
      roomStatus: null,
      gameState: null,
    });
  },

  createRoom: (displayName: string) => {
    const { ws } = get();
    if (!ws) return;
    const msg: ClientMessage = { type: 'create_room', displayName };
    ws.send(JSON.stringify(msg));
  },

  joinRoom: (roomCode: string, displayName: string) => {
    const { ws } = get();
    if (!ws) return;
    const msg: ClientMessage = { type: 'join_room', roomCode: roomCode.toUpperCase(), displayName };
    ws.send(JSON.stringify(msg));
  },

  sendAction: (action: GameAction) => {
    const { ws } = get();
    if (!ws) return;
    const msg: ClientMessage = { type: 'game_action', action };
    ws.send(JSON.stringify(msg));
  },

  startGame: () => {
    const { ws } = get();
    if (!ws) return;
    const msg: ClientMessage = { type: 'start_game' };
    ws.send(JSON.stringify(msg));
  },

  reset: () => {
    const { ws } = get();
    if (ws) ws.close();
    set({
      ws: null,
      connectionStatus: 'disconnected',
      serverUrl: '',
      roomCode: null,
      seat: null,
      playerId: null,
      players: [],
      roomStatus: null,
      gameState: null,
      lastError: null,
    });
  },
}));

function handleServerMessage(msg: ServerMessage): void {
  const set = useMultiplayerStore.setState;

  switch (msg.type) {
    case 'room_created':
      set({ roomCode: msg.roomCode, seat: msg.seat, playerId: msg.playerId });
      break;
    case 'room_update':
      set({ players: msg.players, roomStatus: msg.status });
      break;
    case 'game_state':
      set({ gameState: msg.state, roomStatus: 'playing' });
      break;
    case 'action_rejected':
      set({ lastError: msg.reason });
      break;
    case 'player_disconnected':
      set((state) => ({
        players: state.players.map(p =>
          p.seat === msg.seat ? { ...p, connected: false, isAI: true } : p
        ),
      }));
      break;
    case 'player_reconnected':
      set((state) => ({
        players: state.players.map(p =>
          p.seat === msg.seat ? { ...p, connected: true, isAI: false } : p
        ),
      }));
      break;
    case 'error':
      set({ lastError: msg.message });
      break;
  }
}
