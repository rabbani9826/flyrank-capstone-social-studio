# Social Media Studio – API Design

## 1. Base URL

Local development: http://localhost:5000

API prefix: /api

## 2. Post Management

### POST /api/posts
Create a new blog post.

Request:
- title
- sourceUrl (optional)
- originalContent

Response: Created post with ID.

### GET /api/posts
Retrieve all stored blog posts.

### GET /api/posts/:id
Retrieve a specific blog post.

## 3. Content Generation

### POST /api/posts/:id/generate
Generate platform-specific variants from the stored post.

Platforms:
- telegram
- mock_x
- mock_linkedin

Response: Generated variants and validation results.

### GET /api/variants/:id
Retrieve a specific variant.

### PATCH /api/variants/:id
Edit variant content. Only draft variants can be edited.

## 4. Review Workflow

### POST /api/variants/:id/approve
Approve a validated draft.

### POST /api/variants/:id/reject
Reject a draft variant.

Only approved variants can be scheduled.

## 5. Scheduling

### POST /api/variants/:id/schedule
Schedule an approved variant.

Request:
- scheduledAt

Response: Created schedule slot.

### GET /api/schedules
Retrieve scheduled publishing jobs.

## 6. Publishing History

### GET /api/publish-history
Retrieve publishing attempts, results, errors and platform message IDs.

## 7. Health Check

### GET /health
Check backend service health.

## 8. Error Handling

- 400: Invalid request
- 401: Unauthorized
- 404: Resource not found
- 409: Duplicate scheduling or conflicting state
- 422: Validation or workflow rule violation
- 500: Internal server error

## 9. Security

- Validate incoming requests.
- Store secrets in environment variables.
- Never expose platform credentials.
- Prevent unauthorized approval and publishing actions.

## 10. Reliability

- Only approved variants can be scheduled.
- Every schedule slot has a unique idempotency key.
- Publishing happens through the SocialPublisher interface.
- Background jobs use persistent scheduling records.
- Retries must not create duplicate posts.
