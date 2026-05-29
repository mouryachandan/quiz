require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const db = require('./db');
const roomManager = require('./roomManager');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 4000;
const ORIGIN = process.env.ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: ORIGIN }));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/room/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const state = await roomManager.getRoomState(roomId);
    if (!state.room) {
      return res.status(404).json({ error: 'Room not found' });
    }
    res.json(state);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Unable to read room state' });
  }
});

const io = new Server(server, {
  cors: {
    origin: ORIGIN,
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('createRoom', async ({ name }) => {
    try {
      const room = await roomManager.createRoom(name);
      await roomManager.addParticipant(room.roomId, name, socket.id);
      socket.join(room.roomId);
      socket.emit('roomCreated', { roomId: room.roomId, hostName: room.hostName });
      await roomManager.broadcastConnectedUsers(io, room.roomId);
    } catch (error) {
      console.error('createRoom error', error);
      socket.emit('errorMessage', 'Unable to create a room');
    }
  });

  socket.on('joinRoom', async ({ roomId, name }) => {
    try {
      const room = await roomManager.getRoom(roomId);
      if (!room) {
        return socket.emit('errorMessage', 'Room not found');
      }
      if (room.status !== 'waiting') {
        return socket.emit('errorMessage', 'Quiz already started; cannot join now');
      }

      await roomManager.addParticipant(roomId, name, socket.id);
      socket.join(roomId);
      socket.emit('joinSuccess', { roomId, hostName: room.host_name });
      await roomManager.broadcastConnectedUsers(io, roomId);
    } catch (error) {
      console.error('joinRoom error', error);
      socket.emit('errorMessage', 'Unable to join the room');
    }
  });

  socket.on('startQuiz', async ({ roomId }) => {
    try {
      const room = await roomManager.getRoom(roomId);
      if (!room) {
        return socket.emit('errorMessage', 'Room not found');
      }
      await roomManager.startQuiz(roomId, io);
    } catch (error) {
      console.error('startQuiz error', error);
      socket.emit('errorMessage', 'Unable to start the quiz');
    }
  });

  socket.on('submitAnswer', async ({ roomId, answerIndex }) => {
    try {
      await roomManager.submitAnswer(roomId, socket.id, answerIndex);
    } catch (error) {
      console.error('submitAnswer error', error);
      socket.emit('errorMessage', 'Unable to submit your answer');
    }
  });

  socket.on('disconnect', async () => {
    try {
      const roomId = await roomManager.removeParticipant(socket.id);
      if (roomId) {
        await roomManager.broadcastConnectedUsers(io, roomId);
      }
      console.log('Socket disconnected:', socket.id);
    } catch (error) {
      console.error('disconnect error', error);
    }
  });
});

async function start() {
  try {
    await db.initDatabase();
    server.listen(PORT, () => {
      console.log(`Quiz backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server', error);
    process.exit(1);
  }
}

start();
