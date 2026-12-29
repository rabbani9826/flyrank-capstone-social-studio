# Social Media Studio

An AI-powered social media content management and publishing backend built with Node.js, Express, PostgreSQL, Prisma, Redis, BullMQ, and Groq.

## Project Overview

Social Media Studio helps users create social media posts, generate platform-specific content using AI, validate content, approve or reject variants, schedule publishing, and process publishing jobs in the background.

The project includes Discord integration for real publishing.

## Features

- Create and manage social media posts.
- Generate platform-specific content using Groq AI.
- Generate content variants for Discord, X, and LinkedIn.
- Validate content against platform-specific limits.
- Approve or reject content variants.
- Schedule approved variants for publishing.
- Reschedule eligible pending publishing jobs.
- Background job processing using BullMQ and Redis.
- Automatic retry handling for failed publishing attempts.
- PostgreSQL database with Prisma ORM.
- API testing with Vitest and Supertest.

## Technology Stack

| Category | Technology |
|---|---|
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| AI | Groq API |
| Queue | BullMQ |
| Queue Storage | Redis |
| Publishing Integration | Discord Webhook |
| Validation | Zod |
| Testing | Vitest, Supertest |
| Containerization | Docker, Docker Compose |

## Project Structure

```text
social-media-studio/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── scripts/
├── src/
│   ├── adapters/
│   ├── config/
│   ├── controllers/
│   ├── jobs/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
├── .gitignore
├── API.md
├── DATABASE.md
├── DESIGN.md
├── PUBLISHER.md
├── docker-compose.yml
├── package.json
└── README.md
```

## Prerequisites

- Node.js and npm
- PostgreSQL
- Redis
- Docker Desktop (recommended for local database and Redis setup)
- Groq API key
- Discord webhook URL

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/rabbani9826/flyrank-capstone-social-studio.git
cd flyrank-capstone-social-studio
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the following variables:

```env
DATABASE_URL="your_postgresql_connection_string"
GROQ_API_KEY="your_groq_api_key"
DISCORD_WEBHOOK_URL="your_discord_webhook_url"
REDIS_HOST="localhost"
REDIS_PORT="6379"
PORT="5000"
DISCORD_TEST_FAIL_FIRST_ATTEMPT="false"
```

Replace the placeholder values with your own credentials. Never commit your `.env` file or expose API keys and webhook URLs.

### 4. Start PostgreSQL and Redis

Using Docker Compose:

```bash
docker compose up -d
```

### 5. Generate Prisma Client and apply migrations

```bash
npx prisma generate
npx prisma migrate deploy
```

For local development when creating new migrations, use:

```bash
npx prisma migrate dev
```

### 6. Start the application

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

The API runs on:

```text
http://localhost:5000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/posts` | Create a post |
| GET | `/api/posts` | Retrieve posts |
| POST | `/api/posts/:id/generate` | Generate AI variants |
| PATCH | `/api/posts/variants/:id/validate` | Validate a variant |
| PATCH | `/api/posts/variants/:id/approve` | Approve a variant |
| PATCH | `/api/posts/variants/:id/reject` | Reject a variant |
| POST | `/api/posts/variants/:id/schedule` | Schedule publishing |
| PATCH | `/api/posts/schedules/:id/reschedule` | Reschedule a pending job |
| GET | `/api/posts/schedules` | Retrieve schedules |

See [API.md](API.md) for request details and examples.

## Background Publishing Workflow

1. A user creates a post.
2. Groq AI generates platform-specific content.
3. The content is validated.
4. The user approves a variant.
5. The approved variant is scheduled.
6. BullMQ adds the publishing job to Redis.
7. The background worker processes the job.
8. The Discord adapter publishes the content.
9. Publishing attempts and results are stored in PostgreSQL.

Failed jobs use automatic retry handling with exponential backoff.

**Publishing status:** Discord is the implemented live publishing integration. X and LinkedIn content generation is supported, but live publishing integrations are not yet implemented.

## Testing

Run the automated test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

The test suite covers health checks, post operations, variant validation, scheduling, and background publishing behavior.

## Documentation

- [API Documentation](API.md)
- [Database Documentation](DATABASE.md)
- [System Design](DESIGN.md)
- [Publisher Documentation](PUBLISHER.md)

## Security

- Environment secrets are stored in `.env`.
- `.env` is excluded from Git.
- API keys and webhook URLs must never be committed.
- Production credentials should be configured through the deployment platform's environment variables.

## Author

**Shaik Rabbani**

GitHub: [@rabbani9826](https://github.com/rabbani9826)

---

**Project:** FlyRank Backend AI Engineering Capstone — Social Media Studio
