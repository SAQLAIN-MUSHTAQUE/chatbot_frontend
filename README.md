# Chatbot Frontend

React + Vite + TypeScript frontend for the chatbot system.  
It supports authentication, multi-device session handling via refresh tokens, streaming responses, reasoning display, and conversation thread management.

---

## Table of Contents

- [Architecture](#architecture)
- [Environment Variables](#environment-variables)
- [How to Run](#how-to-run)
- [Scripts](#scripts)
- [Feature Summary](#feature-summary)

---

## Architecture

### High-level Flow

1. User authenticates on `LoginPage` or `RegisterPage`.
2. `AuthContext` stores `access_token` and `refresh_token` in `localStorage`.
3. All API requests go through `api/client.ts`.
4. If an API call returns `401`, the client automatically calls `POST /auth/refresh`, updates tokens, and retries the original request once.
5. Chat messages are sent to `POST /chat` and consumed as an SSE stream.
6. Streamed events update UI in real time:
   - reasoning section start/end
   - reasoning text deltas
   - assistant text deltas
   - tool-use indicators (web search query)
   - done event with `conversation_id`
7. Conversation list and detail routes drive the sidebar and thread history view.

### Key Frontend Modules

- `src/context/AuthContext.tsx`  
  Central auth/session state, proactive token refresh on app startup, and logout/logout-all actions.

- `src/api/client.ts`  
  Shared fetch layer with:
  - bearer token injection
  - automatic refresh-on-401
  - single retry after token refresh

- `src/api/chat.ts`  
  SSE parser for backend stream events (`reasoning`, `text`, `tool_use`, `done`).

- `src/hooks/useStreamingChat.ts`  
  Chat stream orchestration and streaming state (`isStreaming`).

- `src/hooks/useConversations.ts`  
  Sidebar data lifecycle: list, fetch by id, rename, delete, upsert.

- `src/pages/ChatPage.tsx` + `src/components/*`  
  Main UI composition:
  - `Sidebar`
  - `ChatView`
  - `MessageBubble`
  - `ReasoningBlock`
  - `ToolUseIndicator`
  - `MessageInput`

### Directory Structure

```text
chatbot_fontend/
├── src/
│   ├── api/
│   │   ├── auth.ts
│   │   ├── chat.ts
│   │   ├── client.ts
│   │   └── conversations.ts
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── pages/
│   ├── types/
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── vite.config.ts
└── tailwind.config.js
```

---

## Environment Variables

Create a `.env` file in `chatbot_fontend` (same level as `package.json`).

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | No | `http://localhost:8000/api/v1` | Base URL for backend API routes |

### Example `.env`

```bash
VITE_API_BASE_URL="http://localhost:8000/api/v1"
```

> `VITE_` prefix is required for Vite to expose variables to browser code.

---

## How to Run

### Prerequisites

- Node.js 20+
- npm 10+
- Backend running (default expected at `http://localhost:8000`)

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment

```bash
cp .env.example .env
```

If `.env.example` does not exist yet, create `.env` manually and set `VITE_API_BASE_URL`.

### 3) Start development server

```bash
npm run dev
```

App will be available at the local Vite URL (usually `http://localhost:5173`).

### 4) Production build

```bash
npm run build
npm run preview
```

---

## Scripts

- `npm run dev` - start Vite dev server
- `npm run build` - type-check and build production bundle
- `npm run preview` - preview built app locally
- `npm run lint` - run ESLint

---

## Feature Summary

- JWT-based auth UI (`/login`, `/register`)
- Automatic access token refresh until sign-out
- Per-device session compatibility (backend refresh token model)
- Full conversation sidebar:
  - list all conversations
  - open thread by conversation id
  - rename thread title
  - delete thread
- Streaming chat experience:
  - incremental assistant text
  - reasoning panel in-message
  - tool-use indicator for web search events
