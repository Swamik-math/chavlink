const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database
const { sequelize } = require('./database/connection');

// Routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const requestRoutes = require('./routes/requests');
const matchRoutes = require('./routes/matches');
const messageRoutes = require('./routes/messages');
const ratingRoutes = require('./routes/ratings');
const adminRoutes = require('./routes/admin');
const notificationRoutes = require('./routes/notifications');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'CHaV-Link API is running' });
});

// Socket.IO for real-time messaging
const { setupSocketIO } = require('./socket/socketHandler');
setupSocketIO(io);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

// Initialize database and start server
const initializeDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ Database connection established successfully.');
    
    // Sync all models (create tables if they don't exist)
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
    console.log('✓ Database tables synchronized successfully.');
    
    return true;
  } catch (err) {
    console.error('⚠️  Database initialization error:', err.message);
    // Try to sync anyway - might work with SQLite
    try {
      await sequelize.sync({ force: false, alter: true });
      console.log('✓ Database tables created/updated.');
      return true;
    } catch (syncErr) {
      console.error('✗ Failed to sync database:', syncErr.message);
      return false;
    }
  }
};

initializeDatabase().then((dbReady) => {
  if (dbReady) {
    console.log('✓ Database ready');
  } else {
    console.log('⚠️  Starting server without database - some features may not work');
  }
  
  server.listen(PORT, () => {
    console.log(`\n🚀 Server running on port ${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   API: http://localhost:${PORT}/api`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch(err => {
  console.error('✗ Failed to start server:', err);
  process.exit(1);
});

module.exports = { app, server, io };

