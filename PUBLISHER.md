# Social Media Studio – Publisher Interface Design

## 1. Overview

The application uses the Adapter Pattern to integrate social media publishing platforms through a common publishing workflow.

The current implementation supports real Discord publishing through a Discord webhook. The architecture is designed to allow additional platform adapters in the future.

## 2. Publisher Interface

Each platform adapter should follow a common publishing contract:

```javascript
publish({ content, idempotencyKey })
```

The method returns a standardized publishing result containing the platform and publishing response.

## 3. Implemented Publisher

### DiscordPublisher

- Uses the Discord Webhook API.
- Publishes messages to a configured Discord channel.
- Reads the webhook URL from environment variables.
- Handles HTTP and network errors.
- Supports simulated publishing failures for retry testing.
- Returns the HTTP response status and platform information.

### Future Platform Adapters

The architecture can be extended to support:

- Telegram Bot API.
- X API.
- LinkedIn API.

These integrations are not currently implemented.

## 4. Standard Publishing Result

The publishing workflow records:

- success status
- platform
- platformPostId, when provided by the platform
- response details
- error message, when publishing fails

Note: Discord webhook publishing currently returns HTTP status 204. The implementation does not retrieve a Discord message ID.

## 5. Idempotency

Each schedule slot has a unique idempotency key.

The system uses:

- A unique database idempotency key for each scheduled variant and time.
- BullMQ job IDs based on schedule IDs.
- Database publishing history to detect previous successful attempts.
- A successful-attempt check before publishing again.

These mechanisms help prevent duplicate publishing.

## 6. Queue-Based Publishing

BullMQ manages scheduled publishing jobs.

The publishing worker:

1. Retrieves the schedule and associated variant.
2. Checks whether the variant is approved.
3. Checks whether a successful publishing attempt already exists.
4. Sends the content to the selected platform adapter.
5. Records the publishing attempt in PostgreSQL.
6. Updates the schedule status.

## 7. Retry and Error Handling

The queue is configured with:

- Maximum attempts: 3
- Exponential backoff.
- Initial retry delay: 5 seconds.
- Failed job retention for inspection.

The system records publishing attempts and their outcomes in PostgreSQL.

Supported error scenarios include:

- Network failures.
- Missing Discord webhook configuration.
- Discord API errors.
- Simulated temporary publishing failures.
- Unsupported publishing platforms.

## 8. Security

- Discord webhook URLs are stored in environment variables.
- Credentials are never hardcoded in source files.
- Secrets must not be committed to GitHub.
- Credentials are never logged or exposed in API responses.

## 9. Future Improvements

- Implement a shared SocialPublisher interface.
- Introduce a publisher factory for multiple platforms.
- Add Telegram, X, and LinkedIn adapters.
- Improve duplicate prevention for uncertain network outcomes.
- Add platform-specific rate-limit handling.