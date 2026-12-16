# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Tests

`npm test` runs every unit and end-to-end test, and fails if any test fails. Run it before you call a piece of work done. It takes about ten minutes, needs Google Chrome, and starts its own servers.

- It runs all three suites even when one fails, and ends with a table of their exit codes.
- To run one suite: `npm run test:backend` (pytest), `npm run test:frontend` (Vitest) or `npm run test:e2e` (Playwright).
- `docs/plan.md`, section 4, lists every test by ID.

Update `docs/STATUS.md` when you finish a piece of work
