const express = require('express');
const cors = require('cors');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { WebSocketServer, WebSocket } = require('ws');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in server/.env');
  process.exit(1);
}
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));

// WebSocket endpoint /ws?token=... pushes "new / update / delete" events to every logged in browser
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/ws') throw new Error('bad path');
    jwt.verify(url.searchParams.get('token') || '', process.env.JWT_SECRET);
  } catch {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    return socket.destroy();
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});
app.set('broadcast', (event) => {
  const message = JSON.stringify(event);
  for (const client of wss.clients) if (client.readyState === WebSocket.OPEN) client.send(message);
});

const dist = require('path').join(__dirname, '../client/dist');
app.use(express.static(dist));
app.get(/^\/(?!api|uploads|ws).*/, (req, res) => res.sendFile(require('path').join(dist, 'index.html')));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  const bad = ['ValidationError', 'CastError', 'MulterError'].includes(err.name);
  const status = bad ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

mongoose.connect(process.env.MONGO_URI).then(() => {
  const port = process.env.PORT || 4000;
  server.listen(port, () => console.log('Server running on port ' + port));
}).catch((err) => {
  console.error('MongoDB connection failed:', err.message);
  process.exit(1);
});
