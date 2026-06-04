# English Teacher API

A TypeScript REST API that exposes an LLM-powered English teacher over HTTP. The codebase follows **hexagonal architecture**: the application core defines ports (`LlmClient`, `MessageRepository`, etc.) and use cases (`SendChatMessage`, `GetHistory`, `ResetHistory`), while adapters handle Express routing, SQLite persistence, and Gemini/OpenRouter integration. LLM providers are swappable behind a single port, and the test suite uses fakes (e.g. `FakeLlmClient`) for fast integration runs without calling real APIs.

- **Hexagonal layering** — domain, application ports, and adapters live in `src/domain/`, `src/application/ports/`, and `src/adapters/`
- **Use-case driven** — business logic in `src/application/usecases/` (`SendChatMessage`, `GetHistory`, `ResetHistory`)
- **Swappable LLM** — `GoogleGenAiClient` or `OpenRouterClient` selected at startup via `LLM_PROVIDER` in `src/main.ts`
- **Testability** — `test/fakes/FakeLlmClient.ts` and `test/integration/chat.test.ts`; optional real LLM smoke test via `npm run test:integration:llm`

**Built with:** Express 5, TypeScript, SQLite, Zod validation, Vitest — LLM via Gemini (`@google/genai`) or OpenRouter.

## Features

- **Chat endpoint** backed by Gemini or OpenRouter (`POST /chat`)
- **Conversation history** stored in SQLite (`GET /history`)
- **Reset history** (`POST /reset`)
- **Configurable prompt** via `system-prompt.md`
- **Context window**: sends up to the last **10** messages to the model (trimmed to start with a user message)

## Quickstart

### Prerequisites

- Node.js (recommended **18+**)

### Install

```bash
npm install
cp .env.example .env
```

Set `LLM_PROVIDER`, `LLM_API_KEY`, and `LLM_MODEL` in `.env`, then run:

```bash
npm run dev
```

The server will start at `http://localhost:3000` by default.

## API

### `POST /chat`

Send a message to the teacher.

```bash
curl -sS -X POST "http://localhost:3000/chat" \
  -H "Content-Type: application/json" \
  -d '{"message":"hello teacher"}'
```

Response:

```json
{
  "reply": "Correção: Hello teacher. Explicação: ...",
  "model": "gemini-2.5-flash",
  "usage": {
    "promptTokens": 123,
    "completionTokens": 45,
    "totalTokens": 168
  }
}
```

Validation errors return **400**:

```json
{ "error": "Validation failed", "issues": ["message must not be empty"] }
```

### `GET /history`

Fetch all persisted messages in chronological order.

```bash
curl -sS "http://localhost:3000/history"
```

Response:

```json
{
  "messages": [
    {
      "id": "…",
      "role": "user",
      "content": "hello",
      "createdAt": "2026-01-01T12:34:56.789Z"
    }
  ]
}
```

### `POST /reset`

Delete all stored messages.

```bash
curl -sS -X POST "http://localhost:3000/reset"
```

Response:

```json
{ "ok": true }
```

## Configuration

The app loads env vars from `.env` at startup (see `src/config/env.ts`).

- **`PORT`**: server port (default `3000`)
- **`LLM_PROVIDER`**: `gemini` (default) or `openrouter`
- **`LLM_API_KEY`**: required; use the API key for the selected provider
- **`LLM_MODEL`**: default `gemini-2.5-flash` (for OpenRouter use namespaced ids such as `google/gemini-2.5-flash`)
- **`LLM_TEMPERATURE`**: default `0.2`
- **`LLM_MAX_OUTPUT_TOKENS`**: default `800`
- **`DB_PATH`**: SQLite path (default `./data/app.db`)
- **`SYSTEM_PROMPT_PATH`**: prompt file path (default `./system-prompt.md`)
- **`RUN_LLM_INTEGRATION`**: enables the real LLM integration test when set to `1`

Notes:

- The `data/` directory is created automatically when `DB_PATH` is a file path (not `:memory:`).
- `.env` and `data/` are gitignored by default.

## System prompt

Edit `system-prompt.md` to change the teacher behavior and formatting rules (the current prompt is written in Portuguese and enforces a correction/explanation format).

## Development

```bash
npm run dev
```

### Docker (dev)

Run the API in a container with hot reload (`tsx watch`), persisting SQLite under `./data` and using your local `.env`.

**Prerequisites:** Docker and Docker Compose.

```bash
cp .env.example .env
# fill LLM_PROVIDER, LLM_API_KEY, and LLM_MODEL
docker compose up --build
```

The server listens on `http://localhost:3000` (or the `PORT` in `.env`).

Verify:

```bash
curl -sS http://localhost:3000/history
curl -sS -X POST "http://localhost:3000/chat" \
  -H "Content-Type: application/json" \
  -d '{"message":"hello teacher"}'
```

## Build & run (production)

```bash
npm run build
npm start
```

## Tests

Run all tests (unit/integration with a fake LLM):

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run the real provider smoke test (Gemini or OpenRouter, based on `.env`):

```bash
cp .env.example .env
# fill LLM_PROVIDER, LLM_API_KEY and LLM_MODEL, then:
npm run test:integration:llm
```

## Project structure (high level)

- `src/adapters/http/`: Express app, routes, controllers
- `src/application/usecases/`: use-cases (`SendChatMessage`, `GetHistory`, `ResetHistory`)
- `src/application/ports/`: interfaces for persistence, LLM, clock, id generation, prompt provider
- `src/adapters/persistence/sqlite/`: SQLite DB + repository + migrations
- `src/adapters/llm/`: Gemini and OpenRouter client wrappers
- `src/domain/`: core domain types (`Message`)

