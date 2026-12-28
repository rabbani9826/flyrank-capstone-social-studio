# Social Media Studio – Design Document

## 1. Problem Statement

Social Media Studio is a backend application that transforms one blog post into platform-specific social media content.

Users can generate content variants, review and approve them, schedule publishing, and track publishing history.

The system supports Telegram as a real publishing platform and MockX and MockLinkedIn as mock platforms.

## 2. Technology Stack

- Node.js and Express.js
- JavaScript (ES Modules)
- PostgreSQL
- Prisma ORM
- Groq API for AI content generation
- Telegram Bot API
- BullMQ and Redis
- Zod for validation
- Vitest for testing

## 3. Architecture

Post Ingestion → Content Generation → Constraint Validation → Review Workflow → Scheduler → SocialPublisher → Publish History.

The application uses a common SocialPublisher interface with TelegramPublisher, MockXPublisher, and MockLinkedInPublisher implementations.

## 4. Data Model

- Posts: Original blog content and source information.
- Variants: Platform-specific content and approval status.
- ScheduleSlots: Scheduled publishing jobs and idempotency keys.
- PublishAttempts: Publishing results, retries and errors.
- PlatformConfigs: Platform-specific constraint profiles.

## 5. API Surface

- POST /api/posts
- GET /api/posts
- GET /api/posts/:id
- POST /api/posts/:id/generate
- GET /api/variants/:id
- PATCH /api/variants/:id
- POST /api/variants/:id/approve
- POST /api/variants/:id/reject
- POST /api/variants/:id/schedule
- GET /api/schedules
- GET /api/publish-history
- GET /health

## 6. Reliability

Publishing uses a unique idempotency key for each variant and schedule slot.

BullMQ handles background publishing jobs. PostgreSQL stores scheduling and publishing records so that interrupted jobs can resume safely.

## 7. Security

- Store secrets in environment variables.
- Never commit .env files.
- Use .env.example with placeholders.
- Validate incoming API requests.
- Never expose Telegram bot tokens in API responses or logs.

## 8. Explicit Non-Goals

- Real Instagram, X, or LinkedIn publishing.
- Image generation.
- Social engagement analytics.
- Follower tracking.

## 9. Expected Outcome

A reliable social media publishing backend that supports platform-specific content generation, human approval, scheduled publishing, adapter switching, idempotency and publish history.
