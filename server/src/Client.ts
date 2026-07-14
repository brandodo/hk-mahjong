import { type WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { type ServerMessage } from '../../src/protocol';

export class Client {
  readonly id: string;
  readonly ws: WebSocket;
  displayName: string;
  roomCode: string | null = null;
  seat: number | null = null;
  firebaseUid: string | null = null;
  private messageCount = 0;
  private messageWindowStart = Date.now();

  constructor(ws: WebSocket, displayName: string = 'Guest') {
    this.id = uuidv4();
    this.ws = ws;
    this.displayName = displayName;
  }

  send(message: ServerMessage): void {
    if (this.ws.readyState === this.ws.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  /** Returns true if rate limit exceeded */
  checkRateLimit(): boolean {
    const now = Date.now();
    if (now - this.messageWindowStart > 1000) {
      this.messageCount = 0;
      this.messageWindowStart = now;
    }
    this.messageCount++;
    return this.messageCount > 10;
  }
}
