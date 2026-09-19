# ADR 0004 — pnpm monorepo with a shared Zod contract

**Status:** accepted · **Date:** 2026-09-19

## Context
The mobile app and the API must agree on every payload. Hand-written duplicate types drift,
and the drift shows up as a runtime crash in a shipped binary that takes days to replace
through app review.

## Decision
A pnpm + Turborepo monorepo: `apps/api`, `apps/mobile`, `packages/shared`. `packages/shared`
holds Zod schemas and the derived TypeScript types. The API validates every request body and
query with those schemas; the app infers its types from the same file.

## Consequences
- **Good:** one source of truth. Rename a field and both sides fail to compile — in CI, not
  in production.
- **Good:** the schemas double as documentation and as validation, including limits
  (`minutes <= 600`) and cross-field rules (assign to an athlete *or* an academy, not both).
- **Bad:** `@bjj/shared` must be built before either app typechecks. Turborepo's
  `dependsOn: ["^build"]` handles it; CI builds it explicitly.
- **Bad:** Metro needs a monorepo-aware config to resolve a workspace package
  (`metro.config.js` sets `watchFolders` and `nodeModulesPaths`).
- **Note:** no code generation and no OpenAPI round-trip. If a third-party client ever needs
  the API, generate an OpenAPI document *from* these schemas rather than replacing them.
