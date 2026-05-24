# Next Implementation Plan

This roadmap turns the current codebase into a production-ready release in controlled stages. Each phase has a clear goal, deliverables, dependencies, and exit criteria.

## Guiding Principles

- Stabilize the platform before expanding features.
- Prefer small, verifiable increments over broad refactors.
- Keep backend API contracts and frontend consumers aligned.
- Treat observability, security, and test coverage as release blockers, not optional cleanup.

## Phase 1: Production Stability

### Objective
Eliminate the remaining correctness and testability gaps in the current implementation.

### Scope
- Wire token blacklist verification into the authenticated request pipeline.
- Remove lingering Jest open-handle warnings and ensure workers shut down cleanly in tests.
- Add integration coverage for the recently completed backend flows.
- Add missing edge-case tests for campaign resume, contact tag mutations, and bulk import behavior.

### Deliverables
- Auth middleware that rejects revoked tokens consistently.
- Deterministic test teardown for API suites.
- Integration tests for core operational flows.
- Updated test utilities and mocks where needed.

### Dependencies
- Existing auth service and Redis blacklist implementation.
- Current API controller/service contracts.

### Exit Criteria
- `npm run build --workspace=packages/api` passes.
- `npm run test --workspace=packages/api` passes without failures.
- No open-handle warnings remain in the main test run.

## Phase 2: Data Architecture and Release Hygiene

### Objective
Replace development-only database behavior with explicit, auditable schema management.

### Scope
- Introduce TypeORM migration generation and execution scripts.
- Remove reliance on schema sync for development workflows where possible.
- Align package scripts, Makefile targets, and docs with the same database workflow.
- Define seed strategy for local development and automated testing.

### Deliverables
- Migration commands in the API package.
- Updated Makefile commands that map to actual scripts.
- Repeatable seed/reset instructions.
- Documentation for local schema changes and rollback expectations.

### Dependencies
- Stable model definitions and current database entities.
- Agreement on development versus test database lifecycle.

### Exit Criteria
- Schema changes can be applied through migrations.
- Local setup instructions are reproducible from a clean clone.
- No script references point to missing commands.

## Phase 3: Core Product Completion

### Objective
Finish the main user-facing workflows so the platform functions as a cohesive product.

### Scope
- Connect settings UI to profile, organization, and API-key backends.
- Add campaign resume action to the frontend.
- Complete API key management flows, including creation, listing, and revocation.
- Improve contact import UX with preview, validation feedback, and failure summaries.
- Ensure campaign, contact, template, and analytics flows are consistent across pages.

### Deliverables
- Working settings screens backed by real APIs.
- Campaign lifecycle actions available from the UI.
- API key administration surface.
- Robust import and preview experience for contacts/templates.

### Dependencies
- Phase 1 stability work completed.
- Phase 2 schema and scripting work completed.

### Exit Criteria
- Primary CRUD workflows are available end to end.
- No major UI surfaces are stubbed or purely static.
- Backend and frontend agree on request and response contracts.

## Phase 4: Performance, UX, and Scale Readiness

### Objective
Improve app responsiveness, reduce bundle cost, and make the interface feel production-grade.

### Scope
- Code-split large frontend route groups and heavy visualization dependencies.
- Lazy-load dashboard, analytics, and campaign-detail views where appropriate.
- Review analytics caching, invalidation, and query reuse.
- Tighten loading states, empty states, and error states across the main UI surfaces.

### Deliverables
- Smaller initial frontend bundle.
- Clear loading and error states for major screens.
- Analytics queries with defined cache lifetimes and invalidation rules.

### Dependencies
- Stable frontend features from Phase 3.
- Known data-fetching patterns in React Query.

### Exit Criteria
- Main route loads are noticeably faster.
- Large bundle warnings are reduced or intentionally accepted with justification.
- The dashboard and analytics views are resilient under slower API responses.

## Phase 5: Security and Production Hardening

### Objective
Prepare the platform for controlled external use and operational reliability.

### Scope
- Add webhook authentication and request integrity validation.
- Validate environment configuration at startup.
- Review authorization, rate limiting, and tenant isolation by route group.
- Audit token handling, refresh behavior, and session revocation flows.
- Confirm logging, error messages, and health checks are production-safe.

### Deliverables
- Hardened webhook entry points.
- Startup validation for required environment variables.
- Route-specific security review and documented controls.
- Production deployment checklist.

### Dependencies
- Stable API surface from previous phases.
- Finalized environment and deployment assumptions.

### Exit Criteria
- Security-critical routes have explicit protection.
- The app fails fast on misconfiguration.
- Production readiness checklist is complete.

## Recommended Execution Order

1. Finish Phase 1 and re-baseline tests.
2. Implement Phase 2 database discipline.
3. Complete Phase 3 product flows.
4. Optimize Phase 4 performance and UX.
5. Close Phase 5 security hardening before release.

## Release Gate

The project should only be considered release-ready when all of the following are true:

- API build is green.
- Web build is green.
- Core automated tests pass reliably.
- Database workflow is migration-driven and documented.
- Main product workflows are end to end and not stubbed.
- Security-sensitive routes and settings are explicitly validated.
