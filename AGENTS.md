# Repository Guidelines

## Project Structure & Module Organization

WeThree Deal Desk is a React/TypeScript application for an eleven-stage real estate deal workflow. `src/App.tsx` coordinates the interface; `src/components/` contains stage screens and shared UI. Keep scoring, capital-stack calculations, local persistence, and Google Workspace integrations in `src/services/`. Shared domain types belong in `src/types/deal.ts`, and call scripts in `src/data/callScripts.ts`. Styling lives in `src/index.css` and Tailwind utility classes. `server.ts` provides Express API routes and serves Vite during development or `dist/` in production. No dedicated tests or asset directory currently exists.

## Build, Test, and Development Commands

Run commands from the repository root:

- `npm install`: install dependencies, as documented in the README; the distribution also includes `bun.lock`.
- `npm run dev`: start Express with Vite on port 3000, overridable with `PORT`.
- `npm run lint`: run TypeScript checking with `tsc --noEmit`; this is not ESLint.
- `npm run build`: generate the frontend bundle in `dist/`.
- `NODE_ENV=production npm start`: serve the built frontend and API through Express.
- `npm run preview`: preview the frontend build only; Express API routes are unavailable.
- `npm run clean`: remove `dist/` and `server.js`.

## Coding Style & Naming Conventions

Follow existing two-space indentation, single-quoted TypeScript strings, and semicolons. Use PascalCase for components and their filenames, such as `StageTimer.tsx`; use camelCase for functions and service filenames, such as `stackCalculator.ts`. Keep shared interfaces in the domain types module and calculations outside UI components. No dedicated formatter or ESLint configuration is included.

## Testing Guidelines

There is no test runner, `npm test` script, or coverage threshold. Before submitting changes, run the type check and production build. Manually verify affected stages, persistence after reload, and relevant API success/error paths. Use `src/services/sampleDeals.ts` for representative scenarios and test accounts for Workspace actions. If introducing automated tests, document the runner and use descriptive `*.test.ts` or `*.test.tsx` filenames.

## Commit & Pull Request Guidelines

This distribution contains no `.git` history, so existing commit conventions cannot be verified. Use concise imperative messages, such as `Fix capital stack debt calculation`. PRs should describe behavior changes, link relevant issues, list validation performed, and include screenshots for UI changes.

## Configuration & Secrets

Copy `.env.example` to `.env` and configure `GEMINI_API_KEY`. `server.ts` uses default `dotenv.config()`, which loads `.env` from the current working directory. Keep credentials, OAuth tokens, and real deal data out of commits and screenshots.
