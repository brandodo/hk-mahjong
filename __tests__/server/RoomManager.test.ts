import { RoomManager } from '../../server/src/RoomManager';

describe('RoomManager', () => {
  let manager: RoomManager;

  beforeEach(() => {
    manager = new RoomManager();
  });

  afterEach(() => {
    manager.destroy();
  });

  it('creates a room with a unique code', () => {
    const room = manager.createRoom();
    expect(room.code).toHaveLength(6);
    expect(manager.getRoom(room.code)).toBe(room);
  });

  it('generates unique codes', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 100; i++) {
      codes.add(manager.createRoom().code);
    }
    expect(codes.size).toBe(100);
  });

  it('returns null for unknown room code', () => {
    expect(manager.getRoom('XXXXXX')).toBeNull();
  });

  it('removes a room', () => {
    const room = manager.createRoom();
    manager.removeRoom(room.code);
    expect(manager.getRoom(room.code)).toBeNull();
  });
});
