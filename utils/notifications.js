const { Notification } = require('../models');
const { getIO } = require('../socket/socketHandler');

/**
 * Create and send a notification
 */
const createNotification = async (notificationData) => {
  try {
    const notification = await Notification.create(notificationData);
    
    // Emit real-time notification via Socket.IO
    const io = getIO();
    if (io) {
      io.to(`user_${notificationData.userId}`).emit('new_notification', notification);
    }
    
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

/**
 * Create notification for new match
 */
const notifyNewMatch = async (volunteerId, requestId, requestTitle) => {
  return await createNotification({
    userId: volunteerId,
    type: 'new_match',
    title: 'New Help Request Available',
    message: `A new help request matches your profile: "${requestTitle}"`,
    relatedRequestId: requestId
  });
};

/**
 * Create notification for request accepted
 */
const notifyRequestAccepted = async (requesterId, volunteerId, requestId, requestTitle) => {
  return await createNotification({
    userId: requesterId,
    type: 'request_accepted',
    title: 'Your Request Was Accepted',
    message: `A volunteer has accepted your request: "${requestTitle}"`,
    relatedRequestId: requestId,
    relatedUserId: volunteerId
  });
};

/**
 * Create notification for new message
 */
const notifyNewMessage = async (receiverId, senderId, requestId, messagePreview) => {
  return await createNotification({
    userId: receiverId,
    type: 'new_message',
    title: 'New Message',
    message: messagePreview || 'You have a new message',
    relatedRequestId: requestId,
    relatedUserId: senderId
  });
};

/**
 * Create notification for rating received
 */
const notifyRatingReceived = async (userId, requestId, rating) => {
  return await createNotification({
    userId,
    type: 'rating_received',
    title: 'You Received a Rating',
    message: `You received a ${rating}/5 rating for your help`,
    relatedRequestId: requestId
  });
};

module.exports = {
  createNotification,
  notifyNewMatch,
  notifyRequestAccepted,
  notifyNewMessage,
  notifyRatingReceived
};

