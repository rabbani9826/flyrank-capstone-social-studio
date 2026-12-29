# Social Media Studio – API Documentation

## 1. Overview

Social Media Studio is a Node.js and Express backend for AI-powered social media content generation, review, scheduling, and automated publishing.

### Base URL

Local development:

```text
http://localhost:5000
```

API prefix:

```text
/api/posts
```

## 2. Post Management

### Create a Post

**POST** `/api/posts`

Creates a new post.

Request body:

```json
{
  "title": "Introduction to Cybersecurity",
  "originalContent": "Cybersecurity protects systems, networks, and data from digital attacks."
}
```

Optional field: `sourceUrl`

Success response: `201 Created`

### Get All Posts

**GET** `/api/posts`

Retrieves all posts, including their generated variants.

Success response: `200 OK`

## 3. AI Content Generation

### Generate Social Media Variants

**POST** `/api/posts/:id/generate`

Generates AI-powered content variants for:

- Discord
- X
- LinkedIn

The generated variants are initially saved with `DRAFT` status.

Success response: `201 Created`

## 4. Variant Validation and Review

### Validate a Variant

**PATCH** `/api/posts/variants/:id/validate`

Checks content length, hashtag limits, and platform configuration.

### Approve a Variant

**PATCH** `/api/posts/variants/:id/approve`

Approves a draft only after successful validation.

### Reject a Variant

**PATCH** `/api/posts/variants/:id/reject`

Changes a draft variant's status to `REJECTED`.

Only approved variants can be scheduled.

## 5. Scheduling

### Schedule an Approved Variant

**POST** `/api/posts/variants/:id/schedule`

Request body:

```json
{
  "scheduledAt": "2026-12-30T10:00:00+05:30"
}
```

Schedules an approved variant for publishing.

Success response: `201 Created`

### Reschedule a Pending Job

**PATCH** `/api/posts/schedules/:id/reschedule`

Request body:

```json
{
  "scheduledAt": "2026-12-30T11:00:00+05:30"
}
```

Only pending schedules without publishing attempts can be rescheduled.

### Get All Schedules

**GET** `/api/posts/schedules`

Retrieves schedules with associated variants, posts, and publishing attempts.

## 6. Automated Publishing

Publishing is handled by a BullMQ background worker using Redis.

The worker:

1. Retrieves scheduled jobs.
2. Checks variant approval.
3. Publishes through the Discord adapter.
4. Records publishing attempts in PostgreSQL.
5. Updates schedule status.
6. Retries failed jobs using exponential backoff.

Current queue configuration:

- Maximum attempts: 3
- Initial retry delay: 5 seconds
- Backoff strategy: Exponential

## 7. Health Check

### Check Backend Health

**GET** `/health`

Checks database connectivity and backend health.

Success response: `200 OK`

Example:

```json
{
  "success": true,
  "status": "healthy",
  "database": "connected",
  "service": "Social Media Studio Backend"
}
```

## 8. Error Handling

Common HTTP status codes:

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request or workflow state |
| 404 | Resource not found |
| 409 | Conflicting resource state |
| 500 | Internal server error |
| 503 | Health check unavailable |

## 9. Security

- Validate incoming requests using Zod.
- Store API credentials in environment variables.
- Never commit `.env` files.
- Never expose webhook credentials in API responses.
- Use Helmet and CORS middleware.

## 10. Reliability

- Only approved variants can be scheduled.
- Each schedule slot has a unique idempotency key.
- BullMQ processes publishing jobs asynchronously.
- Publishing attempts are recorded in PostgreSQL.
- Successful attempts are checked to help prevent duplicate publishing.
- Failed jobs are retried automatically.

## 11. Technology Stack

- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- Redis
- BullMQ
- Groq AI API
- Discord Webhooks
- Zod
- Vitest and Supertest