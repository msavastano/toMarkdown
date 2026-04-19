# Project: TypeScript App

## Commands
npm run dev          # Start dev server
npm run build        # Production build
npm run test         # Run tests
npm run lint         # ESLint + Prettier check
npm run typecheck    # TypeScript type checking

## Architecture
- TypeScript/Node.js application
- ES modules (import/export), not CommonJS (require)
- Source code lives in src/
- Tests live alongside source files as *.test.ts

## Conventions
- Use strict TypeScript (strict mode enabled)
- Destructure imports when possible (e.g., import { foo } from 'bar')
- Prefer functional patterns over class-based
- Use async/await, never raw Promises with .then()
- Use the project logger, not console.log

## Watch out for
- Strict TypeScript: no unused imports or variables
- Always run typecheck after making code changes
- Prefer running single tests, not the whole suite, for performance
