const { prisma } = require('../config/database');
const { seedData } = require('./seedData');

/**
 * Initialize database: push schema and seed data if empty
 */
async function initDatabase() {
  try {
    console.log('Initializing database...');

    // Push schema to database
    const { execSync } = require('child_process');
    console.log('Pushing Prisma schema to database...');
    execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });

    // Wait a bit for schema to be ready
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Seed data if table is empty
    await seedData();

    console.log('Database initialization completed!');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log('Database initialization successful');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database initialization failed:', error);
      process.exit(1);
    });
}

module.exports = { initDatabase };

