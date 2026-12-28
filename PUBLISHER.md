# Social Media Studio – Publisher Interface Design

## 1. Overview

The application uses the Adapter Pattern to support multiple publishing platforms through one common interface.

## 2. SocialPublisher Interface

Every publisher implements:

publish({ content, idempotencyKey })

The method returns a standardized publishing result.

## 3. Implementations

### TelegramPublisher
- Uses Telegram Bot API.
- Publishes messages to the configured channel.
- Returns Telegram message ID.
- Handles API errors and rate limits.

### MockXPublisher
- Does not call X API.
- Stores the simulated post in PostgreSQL.
- Returns a mock post ID.

### MockLinkedInPublisher
- Does not call LinkedIn API.
- Stores the simulated post in PostgreSQL.
- Returns a mock post ID.

## 4. Standard Response

- success
- platform
- platformPostId
- message

## 5. Idempotency

Each schedule slot has a unique idempotency key.

Repeated publish attempts must not create duplicate successful posts.

The database is the source of truth for publishing state. The real Telegram adapter must also handle uncertain network outcomes safely.

## 6. Adapter Factory

The publisher factory selects the adapter using configuration.

Examples:
- telegram
- mock_x
- mock_linkedin

Switching adapters must not require changes to business logic.

## 7. Error Handling

- Network errors
- Invalid credentials
- Telegram rate limits
- Duplicate publishing attempts
- Platform service failures

Errors are recorded in publishing history.

## 8. Security

- Telegram bot token stays in environment variables.
- Tokens are never logged.
- Platform credentials are never exposed in API responses.
