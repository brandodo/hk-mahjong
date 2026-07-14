import { type WebSocket } from 'ws';
import { Client } from './Client';
import { type GameState, type GameAction, GamePhase } from '../../src/engine/gameState';
import { initGame, applyAction } from '../../src/engine/game';
import { getCallsForSeat, hasAnyCall } from '../../src/engine/callOptions';
import { filterStateForPlayer } from './stateFilter';
import { type RoomPlayer, type RoomStatus } from '../../src/protocol';
import { mediumAI } from '../../src/ai/mediumAI';

type RoomSlot = {
  client: Client | null; // null = AI-controlled
  displayName: string;
  isAI: boolean;
};

type PendingCall = {
  discardId: string;               // tile id of the discard this window is for
  eligible: Set<number>;           // seats that have at least one call option
  responses: Map<number, GameAction>; // seat -> claim or pass
};

const CALL_WINDOW_MS = 8000;

export class Room {
  readonly code: string;
  status: RoomStatus = 'waiting';
  players: (RoomSlot | null)[] = [null, null, null, null];
  gameState: GameState | null = null;
  private hostClientId: string | null = null;
  private callTimer: ReturnType<typeof setTimeout> | null = null;
  private aiTimers: ReturnType<typeof setTimeout>[] = [];
  private pendingCall: PendingCall | null = null;

  constructor(code: string) {
    this.code = code;
  }

  addPlayer(ws: WebSocket, displayName: string): { seat: number; clientId: string } {
    const seat = this.players.findIndex(p => p === null);
    if (seat === -1) throw new Error('Room is full');

    const client = new Client(ws, displayName);
    client.roomCode = this.code;
    client.seat = seat;

    this.players[seat] = { client, displayName, isAI: false };
    if (seat === 0) this.hostClientId = client.id;

    this.broadcastRoomUpdate();
    return { seat, clientId: client.id };
  }

  removePlayer(clientId: string): void {
    const seat = this.findSeatByClientId(clientId);
    if (seat === -1) return;

    if (this.status === 'playing' && this.gameState) {
      // Replace with AI
      const slot = this.players[seat]!;
      slot.client = null;
      slot.isAI = true;
      this.broadcastMessage({ type: 'player_disconnected', seat, displayName: slot.displayName });
      // If a call window is waiting on this seat, answer for it with the AI
      if (this.pendingCall && this.pendingCall.eligible.has(seat) && !this.pendingCall.responses.has(seat)) {
        this.recordCallResponse(seat, this.decideAICall(seat));
      } else {
        this.scheduleAIIfNeeded();
      }
    } else {
      this.players[seat] = null;
      this.broadcastRoomUpdate();
    }
  }

  reconnectPlayer(ws: WebSocket, clientId: string, seat: number): boolean {
    const slot = this.players[seat];
    if (!slot || !slot.isAI) return false;

    const client = new Client(ws, slot.displayName);
    // Preserve the original client ID for future reconnects
    (client as any).id = clientId;
    client.roomCode = this.code;
    client.seat = seat;

    slot.client = client;
    slot.isAI = false;

    this.broadcastMessage({ type: 'player_reconnected', seat, displayName: slot.displayName });
    if (this.gameState) {
      client.send({ type: 'game_state', state: filterStateForPlayer(this.gameState, seat) });
    }
    return true;
  }

  startGame(clientId: string): void {
    if (this.hostClientId !== clientId) throw new Error('Only host can start');
    if (this.status !== 'waiting') throw new Error('Game already started');

    // Fill empty seats with AI
    const aiNames = ['AI East', 'AI South', 'AI West', 'AI North'];
    for (let i = 0; i < 4; i++) {
      if (this.players[i] === null) {
        this.players[i] = { client: null, displayName: aiNames[i], isAI: true };
      }
    }

    this.gameState = initGame({});
    this.status = 'playing';
    this.broadcastRoomUpdate();
    this.postAction();
  }

  handleAction(clientId: string, action: GameAction): void {
    if (!this.gameState || this.status !== 'playing') return;

    const seat = this.findSeatByClientId(clientId);
    if (seat === -1) return;

    // Stamp the sender's seat onto win claims so the engine awards the right player
    if (action.type === 'win') {
      action = { ...action, player: seat };
    }

    // Validate it's this player's turn (or a valid call window action)
    if (!this.isValidActionForPlayer(seat, action)) {
      const slot = this.players[seat];
      slot?.client?.send({ type: 'action_rejected', reason: 'Not your turn or invalid action' });
      return;
    }

    // Call windows resolve per-player: collect responses instead of applying directly.
    // One player's pass must never close the window while others are still deciding.
    if (this.gameState.phase === GamePhase.CallWindow) {
      this.handleCallResponse(seat, action);
      return;
    }

    this.clearTimers();

    try {
      this.gameState = applyAction(this.gameState, action);
    } catch (e: any) {
      const slot = this.players[seat];
      slot?.client?.send({ type: 'action_rejected', reason: e.message });
      return;
    }

    this.postAction();
  }

  getClientIds(): string[] {
    return this.players
      .filter((p): p is RoomSlot => p !== null && p.client !== null)
      .map(p => p.client!.id);
  }

  getRoomPlayers(): RoomPlayer[] {
    return this.players.map((slot, i) => ({
      seat: i,
      displayName: slot?.displayName ?? '',
      connected: slot?.client !== null && !slot?.isAI,
      isHost: i === 0,
      isAI: slot?.isAI ?? false,
    }));
  }

  hasHumanPlayers(): boolean {
    return this.players.some(p => p !== null && p.client !== null && !p.isAI);
  }

  /** Clear all timers; call when discarding the room or after a test */
  destroy(): void {
    this.clearTimers();
    this.pendingCall = null;
  }

  // --- Private helpers ---

  private findSeatByClientId(clientId: string): number {
    return this.players.findIndex(p => p?.client?.id === clientId);
  }

  private isValidActionForPlayer(seat: number, action: GameAction): boolean {
    const state = this.gameState!;

    if (state.phase === GamePhase.CallWindow) {
      // During call window, any player (except the discarder) can act
      if (state.lastDiscard && state.lastDiscard.player === seat) return false;
      return ['pong', 'kong', 'chow', 'win', 'pass'].includes(action.type);
    }

    if (state.phase === GamePhase.Drawing && state.activePlayer === seat) {
      return action.type === 'draw';
    }

    if (state.phase === GamePhase.Discarding && state.activePlayer === seat) {
      return ['discard', 'concealed_kong', 'add_kong', 'win'].includes(action.type);
    }

    return false;
  }

  /** Shared post-state-change flow: auto-draw, broadcast, and schedule what's next */
  private postAction(): void {
    if (!this.gameState) return;

    this.autoDrawIfNeeded();
    this.broadcastGameState();

    if (this.gameState.phase === GamePhase.Finished) {
      this.status = 'finished';
      this.broadcastRoomUpdate();
      return;
    }

    if (this.gameState.phase === GamePhase.CallWindow) {
      this.openCallWindow();
    } else {
      this.scheduleAIIfNeeded();
    }
  }

  /**
   * Open a call window: work out which seats have call options, collect AI
   * responses immediately, and wait for eligible humans (or the timer).
   */
  private openCallWindow(): void {
    const state = this.gameState;
    if (!state || state.phase !== GamePhase.CallWindow || !state.lastDiscard) return;

    const eligible = new Set<number>();
    const responses = new Map<number, GameAction>();

    for (let seat = 0; seat < 4; seat++) {
      if (seat === state.lastDiscard.player) continue;
      const calls = getCallsForSeat(state, seat);
      if (!hasAnyCall(calls)) continue; // seat auto-resolves as pass
      eligible.add(seat);

      const slot = this.players[seat];
      if (!slot || slot.isAI || !slot.client) {
        responses.set(seat, this.decideAICall(seat));
      }
    }

    this.pendingCall = { discardId: state.lastDiscard.tile.id, eligible, responses };

    if (this.tryResolveCallWindow()) return;

    // Wait for the remaining human responses; unresponsive seats count as pass
    this.callTimer = setTimeout(() => this.resolveCallWindow(), CALL_WINDOW_MS);
  }

  /** Compute an AI seat's call-window response, validated against its real options */
  private decideAICall(seat: number): GameAction {
    const state = this.gameState!;
    let action = mediumAI.decideAction(state, seat);
    if (action.type === 'win') action = { ...action, player: seat };
    return this.isCallActionValid(seat, action) ? action : { type: 'pass' };
  }

  private isCallActionValid(seat: number, action: GameAction): boolean {
    if (action.type === 'pass') return true;
    const calls = getCallsForSeat(this.gameState!, seat);
    switch (action.type) {
      case 'pong': return calls.canPong;
      case 'kong': return calls.canKong;
      case 'win': return calls.canWin;
      case 'chow': return calls.chowOptions.length > 0;
      default: return false;
    }
  }

  /** Record a human seat's response during a call window */
  private handleCallResponse(seat: number, action: GameAction): void {
    if (!this.pendingCall) {
      // Window not opened yet (e.g. state injected externally) — open it now
      this.openCallWindow();
      if (!this.pendingCall) return; // resolved immediately (no eligible humans)
    }

    // Seats with no options are auto-resolved; ignore their input
    if (!this.pendingCall.eligible.has(seat)) return;

    if (!this.isCallActionValid(seat, action)) {
      this.players[seat]?.client?.send({ type: 'action_rejected', reason: 'Invalid call' });
      return;
    }

    this.recordCallResponse(seat, action);
  }

  private recordCallResponse(seat: number, action: GameAction): void {
    if (!this.pendingCall) return;
    this.pendingCall.responses.set(seat, action);
    this.tryResolveCallWindow();
  }

  /** Resolve if every eligible seat has responded. Returns true if resolved. */
  private tryResolveCallWindow(): boolean {
    const pending = this.pendingCall;
    if (!pending) return false;
    for (const seat of pending.eligible) {
      if (!pending.responses.has(seat)) return false;
    }
    this.resolveCallWindow();
    return true;
  }

  /**
   * Apply the single best collected claim: win > kong > pong > chow, with win
   * ties broken by turn order from the discarder. Missing responses count as pass.
   */
  private resolveCallWindow(): void {
    const pending = this.pendingCall;
    this.pendingCall = null;
    if (this.callTimer) {
      clearTimeout(this.callTimer);
      this.callTimer = null;
    }
    if (!pending || !this.gameState || this.gameState.phase !== GamePhase.CallWindow || !this.gameState.lastDiscard) {
      return;
    }

    const discarder = this.gameState.lastDiscard.player;
    const priority = (a: GameAction): number => {
      switch (a.type) {
        case 'win': return 4;
        case 'kong': return 3;
        case 'pong': return 2;
        case 'chow': return 1;
        default: return 0;
      }
    };

    let best: GameAction = { type: 'pass' };
    let bestPriority = 0;
    // Iterate in turn order from the discarder's right so equal-priority
    // claims (only possible for win) go to the seat closest to the discarder
    for (let offset = 1; offset < 4; offset++) {
      const seat = (discarder + offset) % 4;
      const response = pending.responses.get(seat);
      if (!response) continue;
      const p = priority(response);
      if (p > bestPriority) {
        bestPriority = p;
        best = response;
      }
    }

    this.applyResolvedAction(best);
  }

  private applyResolvedAction(action: GameAction): void {
    if (!this.gameState || this.status !== 'playing') return;

    this.clearTimers();

    const before = this.gameState;
    try {
      this.gameState = applyAction(this.gameState, action);
    } catch {
      this.gameState = before;
    }

    // Safety net: if the engine rejected the claim (state unchanged, window
    // still open), fall back to pass so the game can't deadlock
    if (this.gameState === before && before.phase === GamePhase.CallWindow) {
      try {
        this.gameState = applyAction(before, { type: 'pass' });
      } catch {
        return;
      }
    }

    this.postAction();
  }

  private broadcastGameState(): void {
    if (!this.gameState) return;
    for (let i = 0; i < 4; i++) {
      const slot = this.players[i];
      if (slot?.client) {
        slot.client.send({
          type: 'game_state',
          state: filterStateForPlayer(this.gameState, i),
        });
      }
    }
  }

  private broadcastRoomUpdate(): void {
    this.broadcastMessage({
      type: 'room_update',
      players: this.getRoomPlayers(),
      status: this.status,
    });
  }

  private broadcastMessage(message: any): void {
    for (const slot of this.players) {
      slot?.client?.send(message);
    }
  }

  private scheduleAIIfNeeded(): void {
    if (!this.gameState || this.gameState.phase === GamePhase.Finished) return;

    const state = this.gameState;

    // Call windows are handled by openCallWindow/resolveCallWindow
    if (state.phase === GamePhase.CallWindow) return;

    // Drawing or Discarding: if active player is AI, schedule action
    const activeSlot = this.players[state.activePlayer];
    if (activeSlot?.isAI) {
      const timer = setTimeout(() => {
        if (!this.gameState || this.status !== 'playing') return;
        const current = this.gameState;
        if (current.phase === GamePhase.CallWindow || current.phase === GamePhase.Finished) return;
        const action = mediumAI.decideAction(current, current.activePlayer);
        this.handleAIAction(action);
      }, 200 + Math.random() * 300);
      this.aiTimers.push(timer);
    }
  }

  private handleAIAction(action: GameAction): void {
    if (!this.gameState || this.status !== 'playing') return;

    this.clearTimers();

    try {
      this.gameState = applyAction(this.gameState, action);
    } catch {
      return;
    }

    this.postAction();
  }

  /** Auto-draw for human players so they skip straight to Discarding phase */
  private autoDrawIfNeeded(): void {
    if (!this.gameState || this.gameState.phase !== GamePhase.Drawing) return;
    const activeSlot = this.players[this.gameState.activePlayer];
    if (activeSlot?.isAI) return; // AI handles its own draw
    try {
      this.gameState = applyAction(this.gameState, { type: 'draw' });
    } catch {
      // draw failed (e.g. wall empty) — leave state as-is
    }
  }

  private clearTimers(): void {
    if (this.callTimer) {
      clearTimeout(this.callTimer);
      this.callTimer = null;
    }
    for (const t of this.aiTimers) clearTimeout(t);
    this.aiTimers = [];
  }
}
