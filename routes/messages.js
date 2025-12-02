const express = require('express');
const { body, validationResult } = require('express-validator');
const { Message, Request, User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { getIO } = require('../socket/socketHandler');
const { notifyNewMessage } = require('../utils/notifications');

const router = express.Router();

// Get messages for a request
router.get('/request/:requestId', authenticate, async (req, res) => {
  try {
    // Verify user has access to this request
    const request = await Request.findByPk(req.params.requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const hasAccess = request.requesterId === req.user.id || 
                     request.matchedVolunteerId === req.user.id ||
                     req.user.role === 'admin';

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = await Message.findAll({
      where: { requestId: req.params.requestId },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName', 'profilePicture'] },
        { model: User, as: 'receiver', attributes: ['id', 'firstName', 'lastName'] }
      ],
      order: [['createdAt', 'ASC']]
    });

    // Mark messages as read
    await Message.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          requestId: req.params.requestId,
          receiverId: req.user.id,
          isRead: false
        }
      }
    );

    res.json({ messages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Send a message
router.post('/', authenticate, [
  body('requestId').notEmpty(),
  body('content').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { requestId, content } = req.body;

    // Verify user has access to this request
    const request = await Request.findByPk(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const hasAccess = request.requesterId === req.user.id || 
                     request.matchedVolunteerId === req.user.id ||
                     req.user.role === 'admin';

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Determine receiver (the other party)
    const receiverId = request.requesterId === req.user.id 
      ? request.matchedVolunteerId 
      : request.requesterId;

    if (!receiverId) {
      return res.status(400).json({ message: 'Request must be matched before messaging' });
    }

    const message = await Message.create({
      requestId,
      senderId: req.user.id,
      receiverId,
      content
    });

    // Populate with user data
    await message.reload({
      include: [
        { model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName', 'profilePicture'] },
        { model: User, as: 'receiver', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    // Emit via Socket.IO
    const io = getIO();
    if (io) {
      io.to(`request_${requestId}`).emit('new_message', message);
    }

    // Create notification
    await notifyNewMessage(receiverId, req.user.id, requestId, content.substring(0, 100));

    res.status(201).json({ message: 'Message sent successfully', data: message });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

