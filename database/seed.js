const { User, Request, Match } = require('../models');
const { sequelize } = require('./connection');

const seedDatabase = async () => {
  try {
    await sequelize.sync({ force: false });

    // Create admin user
    const admin = await User.findOrCreate({
      where: { email: 'admin@chavlink.com' },
      defaults: {
        email: 'admin@chavlink.com',
        password: 'admin123',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin',
        isVerified: true
      }
    });

    console.log('Database seeded successfully!');
    console.log('Admin credentials:');
    console.log('Email: admin@chavlink.com');
    console.log('Password: admin123');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await sequelize.close();
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;

