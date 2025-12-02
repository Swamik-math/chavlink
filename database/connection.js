const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

// Try PostgreSQL first, fallback to SQLite for development
let sequelize;

// Force SQLite if USE_SQLITE is set, or if DATABASE_URL is not a valid PostgreSQL URL
const forceSQLite = process.env.USE_SQLITE === 'true';
const hasPostgresURL = process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres');

if (!forceSQLite && hasPostgresURL) {
  // Use PostgreSQL
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });
  console.log('📦 Using PostgreSQL database');
} else {
  // Use SQLite for development (default)
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '../database.sqlite'),
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  });
  console.log('📦 Using SQLite database (development mode)');
  console.log('   Database file: database.sqlite');
  if (!forceSQLite) {
    console.log('   To use PostgreSQL, set DATABASE_URL in .env file');
  }
}

module.exports = { sequelize };

