const { sequelize } = require('./database/connection');
const models = require('./models');

(async () => {
  try {
    process.env.USE_SQLITE = 'true';
    delete process.env.DATABASE_URL;
    
    await sequelize.authenticate();
    console.log('✓ Connected to database');
    
    await sequelize.sync({ force: true });
    console.log('✓ Tables created successfully!');
    
    await sequelize.close();
    process.exit(0);
  } catch(e) {
    console.error('✗ Error:', e.message);
    console.error(e.stack);
    process.exit(1);
  }
})();

