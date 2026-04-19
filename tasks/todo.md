# Web Interface Implementation Plan

- [x] Install dependencies (`express`, `multer`, `archiver`, and `@types`).
- [x] Create simple `EventEmitter` logic in `src/logger.ts` for SSE streaming.
- [x] Create `src/server.ts` Express application.
- [x] Implement `POST /api/convert` endpoint handling multer zip or md extraction.
- [x] Implement `GET /api/logs` SSE endpoint.
- [x] Build beautiful Glassmorphism Vanilla HTML/CSS layout in `public/index.html` & `public/style.css`.
- [x] Create `public/app.js` with drag and drop, fetch stream, download handling.
- [x] Test the full pipeline.
- [x] Add `npm run start:web` script in `package.json`.
