let ioInstance = null;

const setupSocketIO = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join user's personal room for notifications
    socket.on('join_user', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`User ${userId} joined their room`);
    });

    // Join request room for messaging
    socket.on('join_request', (requestId) => {
      socket.join(`request_${requestId}`);
      console.log(`Socket ${socket.id} joined request ${requestId}`);
    });

    // Leave request room
    socket.on('leave_request', (requestId) => {
      socket.leave(`request_${requestId}`);
    });

    // Handle new message
    socket.on('send_message', async (data) => {
      // Broadcast to all users in the request room
      io.to(`request_${data.requestId}`).emit('new_message', data);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  return io;
};

const getIO = () => {
  return ioInstance;
};

module.exports = { setupSocketIO, getIO };

