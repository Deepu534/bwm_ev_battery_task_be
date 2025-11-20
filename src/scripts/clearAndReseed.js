const { prisma } = require('../config/database');
const { seedData } = require('./seedData');

async function clearAndReseed() {
  try {
    console.log('Clearing all records from EvMetrics table...');
    const deleteResult = await prisma.evMetrics.deleteMany({});
    console.log(`Deleted ${deleteResult.count} records.`);
    
    console.log('Starting to reseed data...');
    await seedData();
    
    console.log('Clear and reseed completed successfully!');
  } catch (error) {
    console.error('Error during clear and reseed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  clearAndReseed()
    .then(() => {
      console.log('Process completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Process failed:', error);
      process.exit(1);
    });
}

module.exports = { clearAndReseed };

