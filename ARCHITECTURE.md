# Takror Architecture

## Overview
Takror is a local-first Electron application. The main process owns all filesystem and SQLite access, while the renderer is a React UI that talks to the main process through a typed IPC bridge exposed by the preload script.

## Project Structure
```
src/
|-- main/
|   |-- index.ts           # Electron app bootstrap
|   |-- database/
|   |   |-- db.ts          # SQLite connection + backups
|   |   |-- schema.ts      # Schema + migrations
|   |   `-- queries.ts     # Typed DB queries
|   `-- ipc/
|       |-- index.ts       # IPC registry
|       |-- handlerUtils.ts
|       |-- items.ts
|       |-- spaces.ts
|       |-- settings.ts
|       |-- stats.ts
|       `-- importExport.ts
|-- preload/
|   `-- index.ts           # Typed IPC bridge
|-- renderer/
|   |-- App.tsx
|   |-- main.tsx
|   |-- index.html
|   |-- components/
|   |-- hooks/
|   |-- pages/
|   |-- store/
|   |-- styles/
|   `-- utils/
`-- shared/
    |-- types.ts           # Shared types
    `-- ipc.ts             # IPC contracts
```

## Key Decisions
- Electron Vite: fast dev server and clear separation of main/preload/renderer builds.
- SQLite (better-sqlite3): synchronous, reliable local storage; only used in the main process.
- IPC bridge: explicit channels and typed payloads keep renderer isolated from Node APIs.
- Zustand: small, predictable state store for spaces, items, settings, and stats.
- Tailwind + CSS variables: consistent design system and quick theming.
- FSRS-6 in renderer utils: deterministic scheduling in UI with priority multipliers.
- Framer Motion + Lucide: motion and iconography aligned with the product style.

## Data Flow
1. Renderer requests data via `window.takror` IPC functions.
2. Main handlers perform DB operations and return structured results.
3. Renderer stores and renders the results, then triggers updates or review actions.
4. Review actions run FSRS scheduling in the renderer and persist new state through IPC.

## Security Model
- `contextIsolation: true` and `nodeIntegration: false`.
- No Node.js APIs exposed to the renderer.
- All DB writes are parameterized and sanitized.