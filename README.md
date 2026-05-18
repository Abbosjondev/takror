# Takror

Takror is a local-first spaced repetition desktop app built with Electron, React, and TypeScript. It uses the FSRS-6 algorithm with priority multipliers to schedule reviews efficiently.

## Key Features
- FSRS-6 scheduling with priority-aware intervals
- Local SQLite storage via better-sqlite3 (main process only)
- Offline-first, no external services
- Typed IPC bridge for safe renderer communication
- Rich UI built with Tailwind, Framer Motion, and Lucide icons

## Docs
- Architecture: see ARCHITECTURE.md
- Setup: see SETUP.md
- Build: see BUILD.md
