const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');

dotenv.config(); 

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

module.exports = {
  prisma
};
