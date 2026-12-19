const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../middleware/authMiddleware');
const { parseAllowedOrigins } = require('../utils/sanitize');

let ioInstance = null;

const initSocket = (httpServer) => {
  const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL);
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== 'string') {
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
