import { type WebSocket } from 'ws';
import { Client } from './Client';
import { RoomManager } from './RoomManager';
import { type ClientMessage, type ServerMessage } from '../../src/protocol';

// Track client instances by WebSocket
const clients = new Map<WebSocket, Client>();

export function handleConnection(ws: WebSocket, roomManager: RoomManager): void {
  ws.on('message', (data) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      sendError(ws, 'Invalid JSON');
      return;
    }

    // Rate limit check
    const client = clients.get(ws);
    if (client?.checkRateLimit()) {
      sendError(ws, 'Rate limit exceeded');
      return;
    }

    console.log(`[msg] received: ${msg.type}`, msg.type === 'game_action' ? msg.action.type : '');

    switch (msg.type) {
      case 'create_room':
        handleCreateRoom(ws, msg, roomManager);
        break;
      case 'join_room':
        handleJoinRoom(ws, msg, roomManager);
        break;
      case 'rejoin_room':
        handleRejoinRoom(ws, msg, roomManager);
        break;
      case 'start_game':
        handleStartGame(ws, roomManager);
        break;
      case 'game_action':
        handleGameAction(ws, msg, roomManager);
        break;
      case 'leave_room':
        handleLeaveRoom(ws, roomManager);
        break;
      default:
        sendError(ws, 'Unknown message type');
    }
  });

  ws.on('close', () => {
    handleDisconnect(ws, roomManager);
  });
}

function handleCreateRoom(ws: WebSocket, msg: Extract<ClientMessage, { type: 'create_room' }>, roomManager: RoomManager): void {
  const room = roomManager.createRoom();
  const { seat, clientId } = room.addPlayer(ws, msg.displayName);

  const client = new Client(ws, msg.displayName);
  (client as any).id = clientId; // match room's client ID
  client.roomCode = room.code;
  client.seat = seat;
  clients.set(ws, client);

  const response: ServerMessage = { type: 'room_created', roomCode: room.code, seat, playerId: clientId };
  ws.send(JSON.stringify(response));
}

function handleJoinRoom(ws: WebSocket, msg: Extract<ClientMessage, { type: 'join_room' }>, roomManager: RoomManager): void {
  const room = roomManager.getRoom(msg.roomCode);
  if (!room) {
    sendError(ws, 'Room not found');
    return;
  }

  try {
    const { seat, clientId } = room.addPlayer(ws, msg.displayName);
    const client = new Client(ws, msg.displayName);
    (client as any).id = clientId;
    client.roomCode = room.code;
    client.seat = seat;
    clients.set(ws, client);

    const response: ServerMessage = { type: 'room_created', roomCode: room.code, seat, playerId: clientId };
    ws.send(JSON.stringify(response));
  } catch (e: any) {
    sendError(ws, e.message);
  }
}

function handleRejoinRoom(ws: WebSocket, msg: Extract<ClientMessage, { type: 'rejoin_room' }>, roomManager: RoomManager): void {
  const room = roomManager.getRoom(msg.roomCode);
  if (!room) {
    sendError(ws, 'Room not found');
    return;
  }

  // Find the seat that was held by this player ID
  const seat = room.getRoomPlayers().findIndex(p => p.isAI);
  if (seat === -1) {
    sendError(ws, 'No seat available for reconnection');
    return;
  }

  if (room.reconnectPlayer(ws, msg.playerId, seat)) {
    const client = new Client(ws);
    (client as any).id = msg.playerId;
    client.roomCode = room.code;
    client.seat = seat;
    clients.set(ws, client);
  } else {
    sendError(ws, 'Reconnection failed');
  }
}

function handleStartGame(ws: WebSocket, roomManager: RoomManager): void {
  const client = clients.get(ws);
  if (!client?.roomCode) {
    sendError(ws, 'Not in a room');
    return;
  }

  const room = roomManager.getRoom(client.roomCode);
  if (!room) {
    sendError(ws, 'Room not found');
    return;
  }

  try {
    room.startGame(client.id);
  } catch (e: any) {
    sendError(ws, e.message);
  }
}

function handleGameAction(ws: WebSocket, msg: Extract<ClientMessage, { type: 'game_action' }>, roomManager: RoomManager): void {
  const client = clients.get(ws);
  if (!client?.roomCode) {
    sendError(ws, 'Not in a room');
    return;
  }

  const room = roomManager.getRoom(client.roomCode);
  if (!room) {
    sendError(ws, 'Room not found');
    return;
  }

  room.handleAction(client.id, msg.action);
}

function handleLeaveRoom(ws: WebSocket, roomManager: RoomManager): void {
  handleDisconnect(ws, roomManager);
}

function handleDisconnect(ws: WebSocket, roomManager: RoomManager): void {
  const client = clients.get(ws);
  if (!client?.roomCode) {
    clients.delete(ws);
    return;
  }

  const room = roomManager.getRoom(client.roomCode);
  if (room) {
    room.removePlayer(client.id);
    if (!room.hasHumanPlayers()) {
      roomManager.removeRoom(room.code);
    }
  }

  clients.delete(ws);
}

function sendError(ws: WebSocket, message: string): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify({ type: 'error', message }));
  }
}
