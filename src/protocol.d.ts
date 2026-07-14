import { type GameAction, type GamePhase } from './engine/gameState';
import { type Tile, type Wind } from './engine/tiles';
import { type Meld } from './engine/gameState';
export type RoomStatus = 'waiting' | 'playing' | 'finished';
export type RoomPlayer = {
    seat: number;
    displayName: string;
    connected: boolean;
    isHost: boolean;
    isAI: boolean;
};
export type ClientPlayerState = {
    hand: Tile[] | number;
    melds: Meld[];
    bonusTiles: Tile[];
    discards: Tile[];
};
export type ClientGameState = {
    phase: GamePhase;
    players: [ClientPlayerState, ClientPlayerState, ClientPlayerState, ClientPlayerState];
    activePlayer: number;
    prevailingWind: Wind;
    seatWinds: [Wind, Wind, Wind, Wind];
    dealerIndex: number;
    turnNumber: number;
    lastDiscard: {
        tile: Tile;
        player: number;
    } | null;
    currentDraw: Tile | null;
    winner: number | null;
    winningTile: Tile | null;
    selfDrawn: boolean;
    wallCount: number;
};
export type ClientMessage = {
    type: 'create_room';
    displayName: string;
    token?: string;
} | {
    type: 'join_room';
    roomCode: string;
    displayName: string;
    token?: string;
} | {
    type: 'rejoin_room';
    roomCode: string;
    playerId: string;
} | {
    type: 'start_game';
} | {
    type: 'game_action';
    action: GameAction;
} | {
    type: 'leave_room';
};
export type ServerMessage = {
    type: 'room_created';
    roomCode: string;
    seat: number;
    playerId: string;
} | {
    type: 'room_update';
    players: RoomPlayer[];
    status: RoomStatus;
} | {
    type: 'game_state';
    state: ClientGameState;
} | {
    type: 'action_rejected';
    reason: string;
} | {
    type: 'player_disconnected';
    seat: number;
    displayName: string;
} | {
    type: 'player_reconnected';
    seat: number;
    displayName: string;
} | {
    type: 'error';
    message: string;
};
