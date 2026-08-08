import { Server } from 'socket.io';

let io = null;

export const initSocket = (httpServer) => {
  const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  io = new Server(httpServer, {
    cors: {
      origin: [CLIENT_URL, 'http://localhost:5173'],
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join role room (e.g. 'role:coordinator', 'role:admin')
    socket.on('join_role', (role) => {
      if (role) {
        const roomName = `role:${role}`;
        socket.join(roomName);
        console.log(`[Socket.IO] Socket ${socket.id} joined room ${roomName}`);
      }
    });

    // Join camp room (e.g. 'camp:campId123')
    socket.on('join_camp', (campId) => {
      if (campId) {
        const roomName = `camp:${campId}`;
        socket.join(roomName);
        console.log(`[Socket.IO] Socket ${socket.id} joined room ${roomName}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    console.warn('[Socket.IO Warning] getIO called before initSocket');
  }
  return io;
};
