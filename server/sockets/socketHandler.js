const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../middleware/authMiddleware');

let ioInstance = null;

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id).select('_id role name isActive');
      if (!user || !user.isActive) {
        return next(new Error('Invalid or inactive user'));
      }
      socket.user = user;
      next();
    } catch {
      next(new Error('Socket authentication failed'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    const role = socket.user.role;

    socket.join(`user:${userId}`);
    socket.join(`role:${role}`);

    socket.on('disconnect', () => {
      // Room cleanup is handled automatically by Socket.IO
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

const emitToRole = (role, event, payload) => {
  if (!ioInstance || !role) return;
  ioInstance.to(`role:${role}`).emit(event, payload);
};

module.exports = { initSocket, getIO, emitToUser, emitToRole };
