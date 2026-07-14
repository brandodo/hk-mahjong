import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { RoomManager } from './RoomManager';
import { handleConnection } from './messageHandler';

const PORT = Number(process.env.PORT) || 3001;
const roomManager = new RoomManager();

const httpServer = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  console.log(`[ws] new connection (total: ${wss.clients.size})`);
  (ws as any).__alive = true;
  (ws as any).__missedPings = 0;
  ws.on('pong', () => {
    (ws as any).__alive = true;
    (ws as any).__missedPings = 0;
  });
  ws.on('close', (code, reason) => {
    console.log(`[ws] connection closed (code: ${code}, reason: ${reason})`);
  });
  handleConnection(ws, roomManager);
});

// Ping clients every 30 seconds, allow 3 missed pongs before terminating
const pingInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if ((ws as any).__alive === false) {
      (ws as any).__missedPings = ((ws as any).__missedPings || 0) + 1;
      if ((ws as any).__missedPings >= 3) {
        console.log(`[ws] terminating unresponsive client after 3 missed pings`);
        ws.terminate();
        return;
      }
    }
    (ws as any).__alive = false;
    ws.ping();
  });
}, 30_000);

wss.on('close', () => clearInterval(pingInterval));

httpServer.listen(PORT, () => {
  console.log(`HK Mahjong server listening on port ${PORT}`);
});
