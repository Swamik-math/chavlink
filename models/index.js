const User = require('./User');
const Request = require('./Request');
const Match = require('./Match');
const Message = require('./Message');
const Rating = require('./Rating');
const Notification = require('./Notification');

// User relationships
User.hasMany(Request, { foreignKey: 'requesterId', as: 'requests' });
User.hasMany(Match, { foreignKey: 'volunteerId', as: 'matches' });
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });
User.hasMany(Rating, { foreignKey: 'raterId', as: 'givenRatings' });
User.hasMany(Rating, { foreignKey: 'ratedUserId', as: 'receivedRatings' });
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });

// Request relationships
Request.belongsTo(User, { foreignKey: 'requesterId', as: 'requester' });
Request.belongsTo(User, { foreignKey: 'matchedVolunteerId', as: 'matchedVolunteer' });
Request.hasMany(Match, { foreignKey: 'requestId', as: 'matches' });
Request.hasMany(Message, { foreignKey: 'requestId', as: 'messages' });
Request.hasMany(Rating, { foreignKey: 'requestId', as: 'ratings' });
Request.hasMany(Notification, { foreignKey: 'relatedRequestId', as: 'relatedNotifications' });

// Match relationships
Match.belongsTo(Request, { foreignKey: 'requestId', as: 'request' });
Match.belongsTo(User, { foreignKey: 'volunteerId', as: 'volunteer' });

// Message relationships
Message.belongsTo(Request, { foreignKey: 'requestId', as: 'request' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

// Rating relationships
Rating.belongsTo(Request, { foreignKey: 'requestId', as: 'request' });
Rating.belongsTo(User, { foreignKey: 'raterId', as: 'rater' });
Rating.belongsTo(User, { foreignKey: 'ratedUserId', as: 'ratedUser' });

// Notification relationships
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Notification.belongsTo(Request, { foreignKey: 'relatedRequestId', as: 'relatedRequest' });
Notification.belongsTo(User, { foreignKey: 'relatedUserId', as: 'relatedUser' });

module.exports = {
  User,
  Request,
  Match,
  Message,
  Rating,
  Notification
};

