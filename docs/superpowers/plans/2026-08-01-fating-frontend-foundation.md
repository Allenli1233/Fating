# Fating Frontend Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a tested React frontend foundation that matches the supplied Figma direction and is ready to integrate with the existing FastAPI backend.

**Architecture:** A Vite React application lives in `frontend/`, with application providers and routes separated from feature screens, shared UI, and the typed API client. Tailwind CSS v4 provides project-owned visual tokens; TanStack Query owns server request state and Vitest verifies routing and API behavior.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7, TanStack Query 5, Vitest, Testing Library, ESLint.

## Global Constraints

- The supplied Figma file is the visual source of truth.
- The interface is mobile-first and remains centered and usable on desktop.
- Use near-black surfaces, acid yellow-green primary actions, muted violet secondary states, and off-white typography.
- Respect `prefers-reduced-motion`.
- Read the backend URL from `VITE_API_BASE_URL`, defaulting to `http://127.0.0.1:8000`.
- Never expose API keys or backend secrets through Vite environment variables.
- Verification requires `npm test`, `npm run lint`, and `npm run build` to pass.

---

### Task 1: React Toolchain and Test Harness

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.app.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/eslint.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/test/setup.ts`
- Create: `frontend/src/smoke.test.ts`
- Create: `frontend/src/main.tsx`

**Interfaces:**
- Consumes: Node.js 20 or newer and npm.
- Produces: `npm test`, `npm run lint`, and `npm run build`; Vite alias `@` mapped to `frontend/src`.

- [ ] **Step 1: Create the package manifest and compiler configuration**

Declare scripts `dev`, `build`, `lint`, `test`, and `test:watch`. Runtime dependencies are `@tanstack/react-query`, `react`, `react-dom`, and `react-router-dom`; development dependencies include the Vite React plugin, Tailwind Vite plugin, TypeScript, ESLint, Vitest, jsdom, and Testing Library.

- [ ] **Step 2: Install dependencies**

Run: `cd frontend; npm install`

Expected: `node_modules/` and `package-lock.json` are created without dependency-resolution errors.

- [ ] **Step 3: Write the failing smoke test**

```ts
import { describe, expect, it } from 'vitest'
import { APP_NAME } from './app/constants'

describe('frontend foundation', () => {
  it('uses the Fating product name', () => {
    expect(APP_NAME).toBe('Fating')
  })
})
```

- [ ] **Step 4: Run the smoke test and verify RED**

Run: `npm test -- --run src/smoke.test.ts`

Expected: FAIL because `src/app/constants.ts` does not exist.

- [ ] **Step 5: Add the minimal constant**

```ts
export const APP_NAME = 'Fating'
```

- [ ] **Step 6: Run the smoke test and verify GREEN**

Run: `npm test -- --run src/smoke.test.ts`

Expected: one passing test.

- [ ] **Step 7: Commit the toolchain**

```powershell
git -c safe.directory='C:/Users/liwen/Documents/五行有缘' add frontend
git -c safe.directory='C:/Users/liwen/Documents/五行有缘' commit -m "chore: bootstrap Fating frontend"
```

### Task 2: Application Router and API Boundary

**Files:**
- Create: `frontend/src/app/App.tsx`
- Create: `frontend/src/app/providers.tsx`
- Create: `frontend/src/app/router.tsx`
- Create: `frontend/src/app/router.test.tsx`
- Create: `frontend/src/features/shared/RouteScreen.tsx`
- Create: `frontend/src/lib/api.ts`
- Create: `frontend/src/lib/api.test.ts`
- Create: `frontend/.env.example`

**Interfaces:**
- Consumes: `APP_NAME` and browser `fetch`.
- Produces: `App`, `AppProviders`, `router`, `apiRequest<T>(path, init?)`, and the complete stable route table.

- [ ] **Step 1: Write failing route tests**

Use `createMemoryRouter` and assert that `/onboarding/birth` renders `出生信息` and `/matches/demo-match/report` renders `关系报告`.

- [ ] **Step 2: Run route tests and verify RED**

Run: `npm test -- --run src/app/router.test.tsx`

Expected: FAIL because the router and screens do not exist.

- [ ] **Step 3: Implement providers and stable route boundaries**

Register `/`, `/onboarding/birth`, `/onboarding/result`, `/preferences`, `/discover`, `/matches/:matchId`, `/conversations/:conversationId`, `/matches/:matchId/reveal`, and `/matches/:matchId/report`. Non-landing routes render a named `RouteScreen` inside the common application shell.

- [ ] **Step 4: Run route tests and verify GREEN**

Run: `npm test -- --run src/app/router.test.tsx`

Expected: all route assertions pass.

- [ ] **Step 5: Write the failing API client test**

Stub `globalThis.fetch`, call `apiRequest('/health')`, and assert that the requested URL is `http://127.0.0.1:8000/health` and JSON is returned.

- [ ] **Step 6: Run the API test and verify RED**

Run: `npm test -- --run src/lib/api.test.ts`

Expected: FAIL because `apiRequest` does not exist.

- [ ] **Step 7: Implement the API client**

Normalize one slash between base URL and path, add JSON headers only when a body is present, parse JSON responses, and throw an `ApiError` carrying the HTTP status for non-2xx responses.

- [ ] **Step 8: Run the API test and verify GREEN**

Run: `npm test -- --run src/lib/api.test.ts`

Expected: API URL, JSON parsing, and error behavior pass.

- [ ] **Step 9: Commit application boundaries**

```powershell
git -c safe.directory='C:/Users/liwen/Documents/五行有缘' add frontend
git -c safe.directory='C:/Users/liwen/Documents/五行有缘' commit -m "feat: add frontend routes and API client"
```

### Task 3: Figma-Aligned Landing Screen and Verification

**Files:**
- Create: `frontend/src/styles/index.css`
- Create: `frontend/src/components/AppShell.tsx`
- Create: `frontend/src/components/PrimaryButton.tsx`
- Create: `frontend/src/features/landing/LandingPage.tsx`
- Create: `frontend/src/features/landing/LandingPage.test.tsx`
- Create: `frontend/README.md`
- Modify: `frontend/src/main.tsx`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: React Router navigation and project design tokens.
- Produces: accessible `PrimaryButton`, responsive `AppShell`, and the `/` landing page with the primary action leading to `/onboarding/birth`.

- [ ] **Step 1: Write the failing landing interaction test**

Render the router at `/`, assert `FIND YOUR FATE` is visible, click `开始探索`, and assert the birth-information screen becomes visible.

- [ ] **Step 2: Run the landing test and verify RED**

Run: `npm test -- --run src/features/landing/LandingPage.test.tsx`

Expected: FAIL because the landing screen and primary action are not implemented.

- [ ] **Step 3: Implement design tokens and shared shell**

Define CSS variables for background, surface, text, muted text, acid accent, violet accent, borders, spacing, and radii. Add safe-area padding, `min-height: 100dvh`, a centered phone-width content column, visible keyboard focus, and reduced-motion handling.

- [ ] **Step 4: Implement the landing screen**

Render the small Fating wordmark, stacked `FIND YOUR FATE` headline, Chinese supporting copy, restrained five-element/star-field decoration, and a full-width acid-green `开始探索` action. Use icons only from an installed icon package or semantic text; do not draw arbitrary SVG icon paths.

- [ ] **Step 5: Run the landing test and verify GREEN**

Run: `npm test -- --run src/features/landing/LandingPage.test.tsx`

Expected: landing content renders and navigation passes.

- [ ] **Step 6: Document local development**

Document `npm install`, `npm run dev`, `npm test`, `npm run lint`, `npm run build`, and `VITE_API_BASE_URL=http://127.0.0.1:8000`.

- [ ] **Step 7: Run full verification**

Run: `npm test`

Expected: all frontend tests pass.

Run: `npm run lint`

Expected: ESLint exits successfully with no errors.

Run: `npm run build`

Expected: TypeScript and Vite production build complete successfully.

- [ ] **Step 8: Commit the verified foundation**

```powershell
git -c safe.directory='C:/Users/liwen/Documents/五行有缘' add .gitignore frontend
git -c safe.directory='C:/Users/liwen/Documents/五行有缘' commit -m "feat: complete Fating frontend foundation"
```
