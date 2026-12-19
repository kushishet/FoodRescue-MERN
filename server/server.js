require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const { getJwtSecret } = require('./middleware/authMiddleware');
const { initSocket } = require('./sockets/socketHandler');
const { startExpiryScheduler } = require('./services/expiryService');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Fail fast if JWT_SECRET is missing or blank
    getJwtSecret();
    await connectDB();

    const server = http.createServer(app);
    initSocket(server);
    const expiryTimer = startExpiryScheduler(30000);

    server.listen(PORT, () => {
      console.log(`FoodRescue server running on http://localhost:${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Shutting down gracefully...`);
      clearInterval(expiryTimer);
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message || err);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err?.message || err);
});

startServer();
