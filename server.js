const WebSocket = require('ws');
const port = process.env.PORT || 3000;
const wss = new WebSocket.Server({ port });

const MAX_PER_ROOM = 10;
let nextId = 1;
const rooms = []; // Each entry is a Set of connected WebSocket clients

function assignRoom(ws) {
  for (let i = 0; i < rooms.length; i++) {
    if (rooms[i].size < MAX_PER_ROOM) {
      rooms[i].add(ws);
      ws.roomIndex = i + 1;
      return rooms[i];
    }
  }
  const newRoom = new Set([ws]);
  rooms.push(newRoom);
  ws.roomIndex = rooms.length;
  return newRoom;
}

wss.on('connection', (ws) => {
  ws.id = nextId++;
  ws.room = assignRoom(ws);

  // Tell the player their ID, which Server batch they are in (1, 2...), and live count
  ws.send(JSON.stringify({
    type: 'welcome',
    id: ws.id,
    server: ws.roomIndex,
    count: ws.room.size
  }));

  // Update everyone else in the same 10-player server
  ws.room.forEach((client) => {
    if (client !== ws && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({
        type: 'count',
        server: ws.roomIndex,
        count: ws.room.size
      }));
    }
  });

  ws.on('message', (message) => {
    const text = message.toString();
    ws.room.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(text);
      }
    });
  });

  ws.on('close', () => {
    if (!ws.room) return;
    ws.room.delete(ws);
    ws.room.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'leave',
          id: ws.id,
          server: ws.roomIndex,
          count: ws.room.size
        }));
      }
    });
  });
});

console.log(`FLIP.LANE 10-player batch relay running on port ${port}`);
