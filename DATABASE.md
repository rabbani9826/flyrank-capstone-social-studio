# Social Media Studio – Database Design

## 1. Database

PostgreSQL is used as the primary database, with Prisma ORM for database access and migrations.

## 2. Tables

### Posts
Stores original blog posts.

- id – Primary key
- title – Blog post title
- sourceUrl – Original blog URL (optional)
- originalContent – Original Markdown content
- createdAt – Creation timestamp
- updatedAt – Last update timestamp

### Variants
Stores platform-specific content.

- id – Primary key
- postId – Foreign key referencing Posts
- platform – telegram, mock_x or mock_linkedin
- content – Generated social media content
- status – draft, approved, rejected or published
- validationErrors – Validation error details
- createdAt – Creation timestamp
- updatedAt – Last update timestamp

### ScheduleSlots
Stores publishing schedules.

- id – Primary key
- variantId – Foreign key referencing Variants
- scheduledAt – Scheduled publishing time
- status – pending, processing, completed or failed
- idempotencyKey – Unique publishing key
- createdAt – Creation timestamp
- updatedAt – Last update timestamp

### PublishAttempts
Stores publishing attempts and results.

- id – Primary key
- scheduleSlotId – Foreign key referencing ScheduleSlots
- attemptNumber – Attempt sequence
- status – success or failed
- platformPostId – Published platform message ID
- response – Platform response
- errorMessage – Error details
- createdAt – Attempt timestamp

### PlatformConfigs
Stores platform-specific constraint profiles.

- id – Primary key
- platform – Platform identifier
- maxLength – Maximum content length
- tone – Required content tone
- maxHashtags – Maximum hashtag count
- enabled – Whether the platform is enabled
- createdAt – Creation timestamp
- updatedAt – Last update timestamp

## 3. Relationships

- One Post can have multiple Variants.
- One Variant can have multiple ScheduleSlots.
- One ScheduleSlot can have multiple PublishAttempts.
- Each platform has its own PlatformConfig.

## 4. Constraints

- Every table uses a primary key.
- Foreign keys maintain relationships.
- Idempotency keys must be unique.
- A variant and scheduled time combination must be unique.
- Platform names must be valid.
- Attempt numbers must be unique within a schedule slot.

## 5. Indexes

- Posts: createdAt
- Variants: postId, platform, status
- ScheduleSlots: scheduledAt, status, variantId
- PublishAttempts: scheduleSlotId, createdAt
- PlatformConfigs: platform (unique)

## 6. Data Integrity

PostgreSQL constraints prevent duplicate scheduling and publishing identities.

Database transactions protect critical state changes.

Only approved variants can be scheduled.

The scheduler uses persistent database records to recover interrupted publishing jobs.

## 7. Idempotency Strategy

Each schedule slot receives a unique idempotency key.

The same variant and scheduled slot must never create multiple successful publishing records.

Retries reuse the existing idempotency key.
