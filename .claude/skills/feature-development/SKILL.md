---
name: feature-development
description: Develop Joinly functionality from a user story through specification, reviewed plan and tasks, implementation, verification, and PR preparation. Use this when developing a new feature based on a User story.
metadata:
  short-description: Develop Joinly features
---

# Joinly feature development

Use this skill when the user asks to develop or change a Joinly feature. Work from a selected user story through the specification-first workflow below. Keep user-visible documentation and messages in Slovenian, matching the repository conventions.

## 1. Understand the request

- Identify the user story and acceptance criteria in `docs/05-uporabniske-zgodbe.md`. If the user has not identified a story, infer the closest match from their request; ask only when the intended behavior remains materially unclear.
- Read the root `AGENTS.md` and the relevant project documentation before making decisions. Follow its required reading for database, architecture, UI, authorization, and ADR changes.
- Inspect the current implementation and tests to distinguish existing behavior from new work. Do not assume the story is unimplemented.
- Keep scope limited to the requested story. Surface conflicts with its acceptance criteria, project scope, or existing architecture before planning a change that would resolve them by broadening scope.

## 2. Write the specification

- Find the highest existing numeric prefix among feature folders in `docs/specs/` and use the next three-digit number. For the first specification, use `001`.
- Create `docs/specs/NNN-<ime>/spec.md`, where `<ime>` is a short Slovenian kebab-case name describing the feature.
- State the problem, users and desired outcome, functional requirements, and verifiable acceptance criteria. Preserve the intent of the selected user story; make no new product decisions that cannot be inferred from it or the user's request.
- Record assumptions and unresolved questions explicitly. Ask the user about a question if its answer changes expected behavior or acceptance; do not silently invent policy.

## 3. Prepare the plan and tasks

- In the same feature folder, create `plan.md` with the technical approach, affected parts of the app, relevant data/API/UI interactions, and how the acceptance criteria will be met. Read the applicable architecture and ADR documentation first.
- Create `tasks.md` as an ordered, actionable checklist derived from the approved scope in `spec.md` and `plan.md`. Include implementation and appropriate tests; group work by frontend, backend, database, or documentation only where relevant.
- Check that every acceptance criterion maps to one or more tasks and that tasks do not introduce scope absent from the specification.
- Present the plan and tasks for the user's review and stop. Do not implement until the user approves them or provides requested revisions. Apply revisions to the documents and wait for approval before implementation.

## 4. Implement and verify

- After approval, implement the tasks in order, updating the checklist as work is completed. Follow the repository's existing patterns and the root `AGENTS.md` rules.
- Add or update tests for changed behavior. Cover the acceptance criteria and relevant failure or authorization cases; do not weaken existing checks to make the change pass.
- Before reporting implementation complete, run `npm run lint` and `npm test` in each changed frontend or backend project, as required by `AGENTS.md`. Run builds when needed to verify types or bundling. Fix failures where possible and report any remaining failure clearly.
- If implementation reveals that the approved plan or specification is materially wrong or incomplete, stop the affected work, explain the finding, update the relevant artifacts, and get user review before proceeding with the changed approach.

## 5. Prepare for a pull request

- Summarize the feature, the tests and checks run, and any remaining risks or failures. Confirm that the CI pipeline is green before describing a PR as ready for review.
- The user performs the final manual PR review. Do not merge the PR.
- Open a PR only when the user explicitly asks. Likewise, do not commit or push unless explicitly requested. Never work directly on `main`; follow the repository's branch naming guidance.
- Respect the root `AGENTS.md` restrictions on database schema and seed files, CI/deploy workflows, environment and tool configuration, dependencies, and accepted ADRs. A skill request authorizes creating or editing this skill; it does not authorize unrelated restricted changes.

## Completion checklist

- `spec.md`, `plan.md`, and `tasks.md` are in one numbered feature folder under `docs/specs/`.
- The user reviewed and approved the plan and tasks before implementation.
- All in-scope tasks and acceptance criteria are implemented or clearly reported as blocked.
- Relevant tests, lint, and required project checks have been run and their outcomes reported.
- PR creation, commits, pushes, and merges follow the authorization boundaries above.
