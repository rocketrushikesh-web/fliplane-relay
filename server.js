const WebSocket = require('ws');
const port = process.env.PORT || 3000;

const wss = new WebSocket.Server({ port });

console.log("FLIP LANE Relay started on port", port);

wss.on('connection', (ws) => {
  console.log("Player connected. Total players:", wss.clients.size);

  ws.on('message', (message) => {
    // Send the message to all other players
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message.toString());
      }
    });
  });

  ws.on('close', () => {
    console.log("Player disconnected. Total players:", wss.clients.size);
  });
});
