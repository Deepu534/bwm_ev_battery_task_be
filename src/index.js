require('dotenv').config();

const createApp = require('./app');
const { prisma } = require('./config/database');
const { seedData } = require('./scripts/seedData');

const PORT = process.env.PORT || 3000;

/**
 * Test database connection
 */
async function testDatabaseConnection() {
  try {
    await prisma.$connect();
    console.log('✓ Database connection established via Prisma');
    return true;
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
    return false;
  }
}

/**
 * Initialize database and seed data
 */
async function initializeDatabase() {
  try {
    // Seed data if table is empty
    await seedData();
    console.log('✓ Database initialization completed');
  } catch (error) {
    console.error('✗ Database initialization failed:', error.message);
    throw error;
  }
}

/**
 * Setup graceful shutdown
 */
function setupGracefulShutdown(server) {
  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Starting graceful shutdown...`);
    
    server.close(async () => {
      console.log('✓ HTTP server closed');
      
      try {
        await prisma.$disconnect();
        console.log('✓ Database connection closed');
        process.exit(0);
      } catch (error) {
        console.error('✗ Error during shutdown:', error);
        process.exit(1);
      }
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('✗ Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Promise Rejection:', err);
    shutdown('unhandledRejection');
});

  // Handle uncaught exceptions
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    shutdown('uncaughtException');
  });
}

/**
 * Bootstrap application
 */
async function bootstrap() {
  try {
    // Test database connection
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }

    // Initialize database (seed if needed)
    await initializeDatabase();

    // Create Express app
    const app = createApp();

// Start server
    const server = app.listen(PORT, () => {
      console.log(`✓ Server is running on port ${PORT}`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`✓ Health check: http://localhost:${PORT}/health`);
      console.log(`✓ API base: http://localhost:${PORT}/api/ev-metrics`);
    });

    // Setup graceful shutdown
    setupGracefulShutdown(server);

    return server;
  } catch (error) {
    console.error('✗ Failed to start application:', error);
    process.exit(1);
  }
}

// Start the application
if (require.main === module) {
  bootstrap();
}

module.exports = { bootstrap };


