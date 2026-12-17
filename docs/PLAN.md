# RunLog MVP plan

## Context

RunLog is a single-user MERN app for recording, finding, and comparing ML runs. This plan keeps the first implementation step to repository hygiene and a safe environment template, then sequences the remaining MVP work in small, testable increments.

## Approach

Use a small split layout: `client/src` for pages, shared components, API calls, and tests; `server/src` for configuration, Mongoose models, routes, controllers, middleware, and app/server entry points; and `server/test` for API tests. Do not add `features/` or `services/` layers for this MVP.

Model each run with required trimmed `name`, `model`, and `dataset`; optional `hyperparameters` (a JSON object), `accuracy` (0–1), `loss` (non-negative), and `notes`; and timestamps. Configure the schema with `minimize: false` so empty hyperparameters persist. Validate at the HTTP boundary and set `runValidators: true` for update operations.

Use `GET/POST /api/runs`, `GET/PATCH/DELETE /api/runs/:id`, and `GET /api/runs/compare?ids=id1,id2`. Register the compare route before `/:id`. List queries support name search, model/dataset filters, and allowlisted sorting; omit min/max accuracy filters and pagination. Escape the user-provided search string before building a case-insensitive regex so partial name matches work without interpreting user-supplied regex syntax.

Return `200` for reads/updates, `201` for creation, `204` for deletion, `400` for malformed IDs or query/body syntax, `404` for missing resources, `422` for field validation failures, and `500` for unexpected errors. A centralized error middleware should return a consistent safe error shape without database details or stack traces.

Build in small steps:

1. Add repository hygiene and a safe environment template. Ignore `.env` and `node_modules`; keep `.env.example` free of real credentials.
2. Add MongoDB configuration and the Run schema, including `minimize: false`.
3. Implement CRUD routes and validation, using `runValidators: true` on updates.
4. Add escaped, case-insensitive partial-name search, model/dataset filters, and allowlisted sorting.
5. Build the basic run-list and CRUD UI.
6. Add the compare UI and final integration checks.

Run server/API tests against `mongodb-memory-server` only—never against Atlas data.

## Risks

The `.env.example` must not contain actual secrets. Tests must use an isolated in-memory MongoDB instance, not a developer or Atlas database. Application code and the later API/UI steps are out of scope for the initial setup change.

## Verification

Run `git check-ignore -v .env node_modules/` and `git diff --check`. Inspect `.env.example` to confirm it contains only non-secret local placeholders. There is no existing test manifest in the repository to run for this setup-only change.
