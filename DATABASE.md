# Social Media Studio – Database Design

## 1. Database Overview

PostgreSQL is used as the primary relational database.

Prisma ORM manages database access, schema definitions, and migrations.

## 2. Database Models

### 2.1 Post

Stores original blog posts.

| Field | Description |
|---|---|
| id | UUID primary key |
| title | Blog post title |
| sourceUrl | Original blog URL (optional) |
| originalContent | Original Markdown content |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

### 2.2 Variant

Stores AI-generated platform-specific content.

| Field | Description |
|---|---|
| id | UUID primary key |
| postId | Foreign key referencing Post |
| platform | Platform identifier: discord, x, linkedin |
| content | Generated social media content |
| status | DRAFT, APPROVED, REJECTED, PUBLISHED |
| validationErrors | JSON validation details |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

### 2.3 ScheduleSlot

Stores scheduled publishing jobs.

| Field | Description |
|---|---|
| id | UUID primary key |
| variantId | Foreign key referencing Variant |
| scheduledAt | Scheduled publishing time |
| status | PENDING, PROCESSING, COMPLETED, FAILED, UNKNOWN |
| idempotencyKey | Unique publishing key |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

### 2.4 PublishAttempt

Stores individual publishing attempts and their results.

| Field | Description |
|---|---|
| id | UUID primary key |
| scheduleSlotId | Foreign key referencing ScheduleSlot |
| attemptNumber | Attempt sequence number |
| status | SUCCESS, FAILED, UNKNOWN |
| platformPostId | Published platform message ID (optional) |
| response | JSON platform response |
| errorMessage | Error details (optional) |
| createdAt | Attempt timestamp |

### 2.5 PlatformConfig

Stores platform-specific publishing constraints.

| Field | Description |
|---|---|
| id | UUID primary key |
| platform | Unique platform identifier |
| maxLength | Maximum content length |
| tone | Preferred content tone |
| maxHashtags | Maximum hashtag count |
| enabled | Whether the platform is enabled |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

## 3. Relationships

- One Post can have multiple Variants.
- One Variant can have multiple ScheduleSlots.
- One ScheduleSlot can have multiple PublishAttempts.
- PlatformConfig stores configuration for an individual platform.

Related records use cascading deletion through their foreign-key relationships.

## 4. Constraints and Data Integrity

- Every model uses a UUID primary key.
- Foreign keys maintain relational integrity.
- Each schedule slot has a unique idempotency key.
- The combination of variantId and scheduledAt is unique.
- Each schedule slot has unique attempt numbers.
- PlatformConfig.platform is unique.
- Prisma transactions are used for critical database operations.

## 5. Indexes

| Model | Indexed Fields |
|---|---|
| Post | createdAt |
| Variant | postId; platform and status |
| ScheduleSlot | scheduledAt and status; variantId |
| PublishAttempt | scheduleSlotId; scheduleSlotId and createdAt |
| PlatformConfig | platform (unique) |

## 6. Publishing Workflow

1. A Post is created and stored.
2. AI-generated Variants are associated with the Post.
3. Variants are validated and reviewed.
4. Approved Variants receive ScheduleSlots.
5. BullMQ processes scheduled jobs using Redis.
6. Publishing attempts are stored in PostgreSQL.
7. Schedule status is updated according to the publishing result.

## 7. Idempotency Strategy

Each ScheduleSlot receives a unique idempotency key derived from the variant ID and scheduled time.

The system uses:

- A unique database constraint on idempotencyKey.
- A unique constraint on variantId and scheduledAt.
- BullMQ job IDs based on schedule slot IDs.
- Successful publishing-attempt checks before retrying publication.

These mechanisms reduce duplicate publishing risks. They do not guarantee exactly-once delivery if a network failure occurs after the external platform accepts a message but before the database records success.

## 8. Database Technology

- PostgreSQL – Relational database
- Prisma ORM – Database access and migrations
- Redis – Queue storage and job coordination
- BullMQ – Background publishing jobs