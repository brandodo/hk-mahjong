import { Room } from './Room';

export class RoomManager {
  private rooms = new Map<string, Room>();
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor() {
    // Clean up stale rooms every 60 seconds
    this.cleanupInterval = setInterval(() => this.cleanup(), 60_000);
  }

  createRoom(): Room {
    const code = this.generateCode();
    const room = new Room(code);
    this.rooms.set(code, room);
    return room;
  }

  getRoom(code: string): Room | null {
    return this.rooms.get(code.toUpperCase()) ?? null;
  }

  removeRoom(code: string): void {
    this.rooms.delete(code);
  }

  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1 to avoid confusion
    let code: string;
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }

  private cleanup(): void {
    for (const [code, room] of this.rooms) {
      if (room.status === 'finished' || !room.hasHumanPlayers()) {
        this.rooms.delete(code);
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
  }
}
