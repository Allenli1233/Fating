# Fating Frontend Foundation Design

## Goal

Create a production-ready mobile-first frontend foundation for Fating that can implement the supplied Figma flow and integrate with the existing FastAPI backend without restructuring the project later.

## Scope

This foundation includes:

- A React 19 and TypeScript application built with Vite.
- Tailwind CSS v4 with project-owned design tokens matching the Figma direction.
- React Router routes for the complete product journey.
- TanStack Query for server state and request lifecycle handling.
- A small typed API client configured through `VITE_API_BASE_URL`.
- Vitest and Testing Library for component and routing tests.
- A responsive application shell and an implemented landing screen that proves the visual system.
- Local environment examples and development commands.

The foundation does not yet implement every Figma screen, production authentication, analytics, payment processing, or deployment.

## Architecture

The frontend lives in `frontend/` and is organized by responsibility:

```text
frontend/
  src/
    app/          application providers and router
    components/   shared UI primitives
    features/     domain-specific screens and behavior
    lib/          API client and utilities
    styles/       global styles and design tokens
    test/         shared test setup
```

Feature modules own their screens and domain behavior. Shared visual primitives remain independent of backend data. The API layer exposes typed request functions and never embeds server URLs inside components.

## Routes

The router reserves stable paths for the Figma journey:

- `/` — brand landing screen
- `/onboarding/birth` — birth information
- `/onboarding/result` — chart and personality result
- `/preferences` — relationship-mode selection
- `/discover` — daily recommendation
- `/matches/:matchId` — anonymous match detail
- `/conversations/:conversationId` — chat and reveal progress
- `/matches/:matchId/reveal` — identity reveal
- `/matches/:matchId/report` — relationship report

Only the landing screen needs full visual implementation in the foundation. Other routes render named route-boundary screens so navigation contracts can be tested before their individual feature cycles.

## Visual System

The Figma file is the source of truth. The initial token system uses:

- Near-black backgrounds and slightly raised charcoal surfaces.
- Acid yellow-green as the primary action and progress color.
- Muted violet only for secondary states seen in the design.
- High-contrast off-white type with restrained gray supporting text.
- Compact rounded cards, thin low-contrast borders, and mobile-safe spacing.
- Organic five-element linework and star-field texture as imagery, not generic gradients.

The layout targets a phone viewport first while remaining centered and usable on desktop. Motion is restrained and must respect `prefers-reduced-motion`.

## Data Flow

TanStack Query owns API loading, success, and failure states. Route parameters identify matches and conversations. Local component state owns transient form input. Cross-route user/session identifiers may use a small context or Zustand store only when the first connected feature proves it necessary.

The API client defaults to `http://127.0.0.1:8000` in local development and supports an override through `VITE_API_BASE_URL`.

## Error Handling

- Network failures produce a human-readable retry state.
- Unexpected API payloads fail at the API boundary rather than inside visual components.
- Route-level errors render inside the mobile shell.
- No API keys or backend secrets are exposed through Vite environment variables.

## Testing

The foundation is complete when automated tests prove:

- The application renders the Fating landing screen.
- The primary landing action navigates to the birth-information route.
- Reserved routes render their intended screen boundary.
- The API client constructs requests from the configured base URL.

Verification commands are `npm test`, `npm run build`, and `npm run lint`.

## Completion Criteria

- Dependencies install without errors.
- Development and production builds succeed.
- Tests and lint pass.
- The landing screen visually follows the supplied Figma direction at mobile and desktop widths.
- The frontend can call the existing FastAPI service without changing backend route contracts.
