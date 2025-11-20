# BMW Intern Task - Backend API

Backend API built with Node.js, Express.js, MySQL, and Prisma ORM.

## Tech Stack

- **Runtime**: Node.js (18+)
- **Framework**: Express.js
- **Database**: MySQL 8.0
- **ORM**: Prisma
- **Environment Variables**: dotenv
- **CORS**: cors
- **Logging**: morgan

## Prerequisites

- Node.js (v18 or higher)
- Docker and Docker Compose

## Quick Start

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Set Up Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="mysql://root:Root123!@localhost:3306/bmw_task"
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### Step 3: Start Backend with database setup, seeding(loading CSV into db) Database with Docker

Start the MySQL database:

```bash
docker-compose up --build
```

Server runs on `http://localhost:3001`

## Available Scripts

- `npm start` - Start server in production mode
- `npm run dev` - Start server in development mode (auto-reload)
- `npm run prisma:generate` - Generate Prisma Client from schema
- `npm run prisma:push` - Push schema changes to database
- `npm run prisma:studio` - Open Prisma Studio (database GUI at http://localhost:5555)
- `npm run prisma:migrate` - Create and run database migrations
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier
