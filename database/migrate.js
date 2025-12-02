const { sequelize } = require('./connection');
const { User, Request, Match, Message, Rating, Notification } = require('../models');

const migrate = async () => {
  try {
    console.log('Starting database migration...');
    
    // Test connection
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    // Sync all models (create tables if they don't exist)
    await sequelize.sync({ alter: false });
    console.log('Database tables synchronized successfully.');

    console.log('Migration completed!');
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
};

if (require.main === module) {
  migrate();
}

module.exports = migrate;

