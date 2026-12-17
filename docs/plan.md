# Plan: building the Accountable MVP

This plan builds `docs/spec.md` in five phases. Each phase is small enough for one session:

1. Start a fresh session and read this plan and the spec sections the phase lists.
2. Build the first phase whose status isn't Done, and only that phase.
3. Check that the phase is done:
   - its tests are written and `npm test` passes;
   - everything under its "Done when" is true;
   - the traceability table at the end of section 4 still matches its tests;
   - `docs/STATUS.md` says what the phase added.
4. Set the phase's status to Done, with the date.

Requirement IDs (RULE-4, DASH-6) are from the spec. Test IDs (B-12, F-3, E-20) are from section 4, Proof. When this plan and the spec disagree, the spec wins. When building shows the spec itself is wrong, stop and ask the student before changing either document.

## 1. Files that change

No app code exists yet, so almost every file is new. Each table shows the phase that creates a file; later phases may add to it.

### Files already in the repo

| File | Change | Phase |
|---|---|---|
| `.gitignore` | Add `data/`, then `.pytest_tmp/` | 1, 2 |
| `docs/STATUS.md` | How to install and run the app, then what each phase added | Every phase |
| `docs/plan.md` | Each phase's status | Every phase |
| `docs/spec.md` | Changes only if the student agrees to a correction found while building | — |

These stay as they are:

- `README.md`, `docs/intent.md`, `docs/TECH_STACK.md` and `docs/mockups/`.
- `.claude/` and `course/`.
- `AGENTS.md`. The Test stage adds `npm test` to it.

### Root

| File | What it holds | Phase |
|---|---|---|
| `package.json` | npm scripts `dev`, `seed`, `test`, `test:backend`, `test:frontend` and `test:e2e`, with `frontend` as a workspace from phase 2. Dev dependencies: concurrently, `@playwright/test` and `@axe-core/playwright` | 1, 2 |
| `package-lock.json` | Locked npm packages | 1 |
| `pyproject.toml` | Python 3.12 project with fastapi, uvicorn, sqlalchemy and pydantic. A dev group with pytest and httpx2, which Starlette's test client asks for in place of httpx. pytest settings `testpaths = ["backend/tests"]` and `pythonpath = ["."]`, and from phase 2 a temporary folder in the repo, `.pytest_tmp/` | 1, 2 |
| `uv.lock`, `.python-version` | Locked Python packages, and the Python version, 3.12 | 1 |
| `scripts/dev.mjs` | Starts the app (RUN-1); see phase 2 | 2 |
| `playwright.config.ts` | End-to-end test settings; see phase 2 | 2 |

### Backend, `backend/` (phase 1)

Code is grouped by business area. The top of `backend/` is shared by every area and knows nothing about the CRM. `crm/` is the sales CRM, the first area of the Business OS.

| File | What it holds |
|---|---|
| `__init__.py` | Makes `backend` a package, so `uv run uvicorn backend.main:app` and `python -m backend.seed` work |
| `main.py` | `create_app()`: the FastAPI app, with `/api/health` and each area's router under `/api`. On start-up it creates and fills a new database (RUN-2). It answers only requests addressed to `127.0.0.1` or `localhost`, so a website can't reach it under a name of its own (RUN-6). It's the only file that lists the areas |
| `settings.py` | Reads `ACCOUNTABLE_DB` (default `data/accountable.db`) and `ACCOUNTABLE_TODAY` (`YYYY-MM-DD`). Has `today()` and `now()`, the only places the backend asks for the date or time. With `ACCOUNTABLE_TODAY` set, `now()` is that day at the current time of day, so records created in a test fall inside the test's date range |
| `db.py` | The engine, the one `MetaData` that every area's tables join, creating the tables, and the one transaction that creates and fills them together. `PRAGMA foreign_keys = ON` on every connection. Everything specific to SQLite lives here, so a move to Postgres touches only this file |
| `api.py` | What every area's routes share: one database connection and transaction per request, saved before the reply is sent, the 404 and 422 replies, the check that a linked record exists, and the required and optional text fields |
| `seed.py` | `python -m backend.seed`. It copies the database to its backup file, then empties it and loads each area's sample data in one transaction, so a seed cut short changes nothing (RUN-3) |
| `crm/__init__.py` | The CRM's router, made from the routers of its modules |
| `crm/tables.py` | The five tables of spec 3 in SQLAlchemy Core: foreign keys set to `ON DELETE SET NULL` or `CASCADE` as the spec says, and a check that an activity has exactly one of `contact_id` and `deal_id` |
| `crm/deal_rules.py` | The stage table (order, usual probabilities, open stages, funnel order) and RULE-1 to RULE-8: creating a deal, changing a deal and its stage, moving a deal with renumbering, furthest stage, promoting the main contact, expected revenue. The only place the deal rules live |
| `crm/organizations.py` | Organizations' routes, their request and reply models (Pydantic, with the validation spec 2 asks for) and their queries, with counts and totals |
| `crm/contacts.py` | The same for contacts, with full names and organization names |
| `crm/deals.py` | The same for deals, with move and delete-impact, linked names, expected revenue and late. It calls `deal_rules.py` for every change |
| `crm/activities.py` | Activities and follow-ups, with `overdue` worked out (3), and ACT-5's three timelines, which the organization, contact and deal routes serve |
| `crm/dashboard.py` | `GET /api/dashboard` and its figures, DASH-3 to DASH-8 |
| `crm/sample_data.py` | The sample data of SAMPLE-1 to SAMPLE-4 |
| `tests/conftest.py` | Fixtures: a temporary database file, today fixed at 2026-12-15, and a FastAPI `TestClient` |
| `tests/helpers.py` | The tests' today, dates around it, and calls to the API that create records with sensible defaults |
| `tests/test_db.py`, `tests/test_main.py`, `tests/test_seed.py`, `tests/crm/test_*.py` | Proof B. The tests mirror the modules they test |

### Frontend, `frontend/` (phase 2 unless a phase is named)

| File | What it holds |
|---|---|
| `package.json` | Scripts `dev`, `build`, `typecheck` and `test`, which checks the types and then runs Vitest |
| `index.html`, `public/favicon.svg` | The page, and an icon so no request gets a 404 |
| `vite.config.ts` | Covers five things:<br>• the React and Tailwind plugins;<br>• the port from `ACCOUNTABLE_WEB_PORT` (default 5173, `strictPort`);<br>• one Vite cache for each port, so the tests can run beside `npm run dev`;<br>• `/api` passed to `127.0.0.1` on `ACCOUNTABLE_API_PORT` (default 8000);<br>• Vitest with jsdom and `TZ=America/Los_Angeles`, set before the tests start |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | TypeScript settings |
| `components.json` | shadcn/ui settings |
| `src/main.tsx`, `src/App.tsx` | The router, QueryClient, Sonner's Toaster and the pages of spec 4.4, taken from each area |
| `src/index.css` | Tailwind v4, with the colors, fonts and corner sizes of spec 5.2–5.3 as theme values. Also the Fontsource imports and the rule that turns animation off for reduced motion |
| `src/lib/api.ts` | The fetch wrapper. It turns a 404 or a 422 into an error the pages can use, and tells the page when the server can't be reached |
| `src/lib/queryKeys.ts` | Every TanStack Query key, in one place, so a change in one area can refresh another. A won deal refreshes contacts, organizations and timelines, and from phase 5 the dashboard (DASH-9) |
| `src/lib/format.ts` | FMT: money, short money, dates, dates with times, months, days away and percentages. Also reading a typed amount into cents, for `MoneyInput` |
| `src/lib/forms.ts`, `styles.ts`, `useRecordDialog.ts`, `useReturnFocus.ts`, then `useFormSubmit.ts` and `useRecordId.ts` (3), `usePageTitle.ts` and `reducedMotion.ts` (4) | What the areas' forms and pages share: optional text and changed fields, the link style, which record a dialog is open on, putting the focus back when it closes, saving a form and showing what the server refused, the record's id in the address, the browser tab's title, and whether the computer asks for reduced motion |
| `src/components/ui/` | shadcn/ui's button, dialog, alert-dialog, dropdown-menu, popover, command, checkbox, tooltip, input, textarea, label, select and skeleton |
| `src/components/` | Shared components, which know nothing about the CRM:<br>• page frame: `Layout.tsx` (skip link, top bar, main area), `TopBar.tsx`, `PageHeader.tsx`, `ServerBanner.tsx`, `NotFound.tsx`, `EmptyState.tsx`;<br>• tables: `DataTable.tsx`, `tableAddress.ts` (search, filter, sort and page in the address), `FilterChips.tsx`, `IconButton.tsx`, `Badge.tsx`;<br>• dialogs and fields: `DeleteDialog.tsx` (the area that opens it passes the delete-impact address and its wording), `FormDialog.tsx`, `FormError.tsx` (3), `Field.tsx`, `EntityCombobox.tsx`, `MoneyInput.tsx`, `DateInput.tsx` (3);<br>• record pages (3): `RecordPage.tsx` (the frame, its sections, and what shows while there's no record), `DetailList.tsx`, `AlertPill.tsx` |
| `src/features/organizations/` | `organization.ts` (its types and the DEL-1 wording for an organization), `queries.ts` (its hooks for loading and saving), `OrganizationsPage.tsx` and `OrganizationForm.tsx`, then `OrganizationPage.tsx`, `DeleteOrganizationDialog.tsx` and `Website.tsx` (3) |
| `src/features/contacts/` | `contact.ts` (types, full name, sort key, statuses and their colors, delete wording), `queries.ts`, `StatusBadge.tsx`, `ContactsPage.tsx` and `ContactForm.tsx`, then `ContactPage.tsx`, `ContactList.tsx`, `DeleteContactDialog.tsx` and `Email.tsx` (3) |
| `src/features/deals/` | `deal.ts`: the types, the delete wording, and the stage table, matching the backend's, with each stage's color, tint, text color on its fill, and the patch behind a count on it (5.2). `queries.ts`, with the `['deals']` list the table and the board share. `StageBadge.tsx`, `LatePill.tsx`, `NewDealButton.tsx`, `DealsPage.tsx` and `DealForm.tsx`, then `DealPage.tsx`, `StageBar.tsx`, `ReopenDialog.tsx`, `CloseDealDialog.tsx`, `DealList.tsx` and `DeleteDealDialog.tsx` (3). `MoveDialog.tsx` (4), the question the stage bar and the board ask before closing or reopening a deal. `openedCard.ts` (Test stage), the deal whose page was left straight for the pipeline, so the board gives its card the focus |
| `src/features/activities/` (3) | `activity.ts` (types, icons and their colors, delete wording), `queries.ts`, `ActivityFields.tsx` (the fields the form and the dialog share), `ActivityForm.tsx`, `ActivityDialog.tsx`, `Timeline.tsx` and `TimelineEntry.tsx`. `EntryTile.tsx` and `RecordLink.tsx` (5), an entry's icon and the link to its record, which the dashboard shows too |
| `src/features/pipeline/` (4) | `PipelinePage.tsx`, `BoardHeader.tsx`, `DealBoard.tsx` (moving cards), `Column.tsx`, `ColumnHeader.tsx` and `DealCard.tsx`. Also:<br>• `queries.ts`: saving a move that already shows, and putting the card back when it fails;<br>• `board.ts`: `applyMove` and the board totals, for the immediate update on a move;<br>• `keyboard.ts`, which moves a card by column and place;<br>• `announcements.ts`, for the screen reader;<br>• `KeyHint.tsx`, the key hints at the bottom of the screen |
| `src/features/dashboard/` (5) | `DashboardPage.tsx`, `queries.ts`, and `range.ts`, the date range choices kept in the page address. The panels: `DateRange.tsx`, `RevenuePanel.tsx`, `RevenueChart.tsx`, `WonLostChart.tsx`, `WinRateBar.tsx`, `PipelineToday.tsx`, `FunnelRibbon.tsx`, `FollowUps.tsx` and `RecentActivity.tsx`. What they share:<br>• `Panel.tsx`, a white panel with its heading, and `NothingLogged.tsx`, what an empty one says;<br>• `axes.ts`, what keeps the two monthly charts in line;<br>• `ChartTip.tsx`, what a tooltip says;<br>• `ChartTable.tsx`, the hidden table of a chart's figures |
| `src/test/` | `setup.ts`: Testing Library's matchers, and the browser features jsdom lacks. `app.tsx`: renders a component as the app does, with a made-up server |
| `src/**/*.test.ts`, `src/**/*.test.tsx` | Proof F, beside the code they test |

### End-to-end tests, `e2e/` (phase 2; each later phase adds its own files)

| File | What it holds |
|---|---|
| `fixtures.ts` | The setup every test uses:<br>• the browser's clock fixed at Dec 15, 2026, 10:00 AM;<br>• a guard that fails the test on any console error, page error, or request to a host other than `127.0.0.1` or `localhost`;<br>• helpers that create records through the API, with unique names |
| `*.spec.ts` | Proof E |

## 2. Order of work

### Ground rules for every phase

- Read the spec sections the phase lists before writing code.
- **The look:** it comes from spec section 5 and from the chosen mockup, `docs/mockups/mockup-4-combined.html`. Open the mockup in a browser; its screenshots are beside it.
- **Where the rules live:** the deal rules live only in `backend/crm/deal_rules.py`. The one place the frontend applies them is the immediate update on the board. The server's reply then replaces that update.
- **Test data:** tests use a database of their own. pytest uses a temporary file and the end-to-end tests use `data/e2e.db`. No test touches `data/accountable.db`.
- **Where code goes:** code is grouped by business area, not by kind of code (spec 4.1):
  - **Areas:** each area keeps its routes, models and queries together, in `backend/crm/` and `frontend/src/features/<area>/`.
  - **Shared code:** `main.py`, `settings.py`, `db.py`, `api.py` and `seed.py` in the backend, and `lib/` and `components/` in the frontend, know nothing about the CRM.
  - **Imports:** an area may use another area's code; the pipeline uses the deals' list and stage table. Shared code never imports an area.
  - **Growth:** a module becomes a package only when it outgrows one file, at around 400 lines. A new business area, such as invoicing, sits beside `backend/crm/` and gets its own folders in `features/`.
  - **No extra layers:** no service or repository layers, base classes or generic routers.
- **Libraries:** use the ones in spec 4.2. Don't hand-roll a table, chart, drag and drop, dialog or searchable list.
- **Commits:** leave them to the student.
- **Traceability:** every test names the spec IDs it proves, in its row in section 4. The last table of section 4 lists every spec ID with the phases that build it and the tests that prove it. A phase that adds, removes or changes a test updates both.

### Choices this plan makes

These fill gaps in the spec, so every phase builds the same thing:

1. **All rows go to the browser.** List endpoints return every row. TanStack Table searches, sorts and makes pages of 50 in the browser. The data is a few hundred rows. Decided against paging on the server: it means more API and more tests, with no gain at this size.
2. **The deals table and the board share one list.** Both use one cached query, `['deals']`, so a move shows in both at once.
3. **Forms send only the fields that changed.** PATCH applies the rules to what it receives:
   - A stage change with no probability takes the new stage's probability (RULE-2).
   - A move to Won or Lost with no close date takes today (RULE-4); a close date sent with the move is kept.

   This is how the backend tells "a probability set in the same save" apart from one left alone.
4. **A deal can be created at any stage.** The form offers all six, and the Won and Lost columns have "Add deal" too (PIPE-4). Creating a deal at Won makes its main contact a customer (RULE-5), but adds no stage change. Its furthest stage is the stage it was created at, or New for a deal created at Lost.
5. **Rounding:** expected revenue is `(value_cents × probability + 50) // 100`, so halves round up. The backend and `features/pipeline/board.ts` compute it the same way. The average deal won rounds the same way. Percentages round to whole numbers.
6. **A move replies with `{deal, promoted_contact}`.** The message can then say "Website redesign won. Maria Chen is now a customer." The page then loads the deals again. Creating or editing a deal replies with the deal and the same `promoted_contact`, for the form's message.
7. **Day counts come from the backend.** Follow-ups carry `days` (negative when overdue) and deals carry `days_late`, so the browser only formats them. The browser's own date is used only for the dashboard's date line and the range choices.
8. **Sample data** reuses the fictional organizations, people and deal names of the mockups (`docs/mockups/shared/mock-data.js`), so the app matches the chosen mockup:
   - Organizations, contacts and deals are written by hand, with their dates as days before or after today.
   - Activities are made from written templates by a random generator with a fixed seed.
   - So the same data loads every time (SAMPLE-4).
9. **The funnel ribbon is drawn with SVG, from live data.** SVG is only how it is drawn: no Recharts chart has this shape, since FunnelChart draws trapezoids and Sankey doesn't let us control the layout. Its figures are the `funnel` in `GET /api/dashboard`, which the backend works out from the database on every request (DASH-6). So the funnel changes with the date range and with every deal created or moved. Nothing in it is fixed: the bar heights, the bands, the percentages and the labels all come from those figures. The line and bar charts use Recharts.
10. **The end-to-end tests start fresh every run:**
    - `npm test` deletes `data/e2e.db`.
    - It starts its own servers on ports 8001 and 5174, so the tests can run while `npm run dev` is running.
    - Today is fixed at 2026-12-15.
    - Each test makes the records it changes, with unique names, and checks changes against what it read before. So the tests don't depend on one another.

    Decided against an endpoint that resets the data for tests: the app has nothing in it that exists only for tests, apart from settings read from the environment.
11. **axe checks contrast in the tests.** `@axe-core/playwright` is added as a test-only package. It isn't in spec 4.2.
12. **Edge** runs on the same engine as Chrome. The end-to-end tests use the installed Chrome. Edge is checked by hand at the Test stage.
13. **`npm run seed` keeps a copy of the data it replaces** (RUN-3), beside the database, with `.backup` before `.db`. So a reset by mistake doesn't lose real data. For the tests, the copy of `data/e2e.db` is `data/e2e.backup.db`.
14. **Labels for how far off a follow-up is start with a capital letter:** "Today", "In 3 days", "5 days overdue" (DASH-7), as in the mockup.
15. **The look is checked by eye.** In phase 5, and again at the Test stage, screenshots of the dashboard and pipeline at 1440 × 900 are compared with the mockup's. There are no automated screenshot tests, which fail on tiny font differences.
16. **The end-to-end tests run one at a time.** Running them in parallel is the course's optional step after the Test stage.

The student confirmed every choice on this list on 2026-12-15, in a 12-question review of this plan. The review also confirmed:
- the five phases in this order;
- commits left to the student at the end of each phase.

Choices 13 and 14 came from that review, and the spec now says the same (Decision 17).

### Phase 1: The backend

**Status:** Done (2026-12-15)

**Read first:** spec 2.3, 2.4, 2.5, 2.6, 2.7, 2.9, 2.10, 2.11, 3, 4.1 and 4.3.

**Build:**

1. **Project files:**
   - `pyproject.toml`, `.python-version` and `uv.lock`.
   - A root `package.json` with `seed` (`uv run python -m backend.seed`) and with `test` running `test:backend` (`uv run pytest`) for now.
   - `data/` added to `.gitignore`.
2. **Shared foundations:** `main.py`, `settings.py`, `db.py` and `api.py`.
3. **Tables and rules:** `crm/tables.py`, and `crm/deal_rules.py` with every rule. Every route that changes a deal calls it.
4. **API:** `crm/organizations.py`, `crm/contacts.py`, `crm/deals.py` (with move and delete-impact) and `crm/activities.py` (with the timelines). Each holds its own routes, request and reply models, and queries. Replies follow spec 4.3, plus these fields:
   - **organizations:** `contact_count`, `open_deal_count` and `open_value_cents`;
   - **contacts:** `name` and `organization_name`;
   - **deals:** `organization_name`, `main_contact_name`, `main_contact_is_customer` (3), `expected_cents`, `late`, `days_late`, `position` and `furthest_stage`;
   - **websites:** a website saved without `https://` gets it (ORG-4).
5. **Dashboard:** `crm/dashboard.py`, with `GET /api/dashboard` in one reply shaped like this:

   ```json
   {
     "range": {"from": "2026-01", "to": "2026-12"},
     "today": "2026-12-15",
     "results": {
       "revenue_won_cents": 67975000, "deals_won": 18, "deals_lost": 8,
       "win_rate_percent": 69, "average_won_cents": 3776389,
       "best_month": {"month": "2026-11", "revenue_won_cents": 10840000}
     },
     "months": [{"month": "2026-01", "revenue_won_cents": 2450000, "won": 1, "lost": 1}],
     "open": {
       "value_cents": 77000000, "expected_cents": 33030000, "count": 20,
       "stages": [{"stage": "new", "count": 6, "value_cents": 14800000, "expected_cents": 1480000, "share_percent": 19}]
     },
     "funnel": [{"stage": "new", "count": 38, "value_cents": 141175000, "share_from_previous_percent": null}],
     "follow_ups": [{"activity_id": 7, "type": "call", "description": "Call back about the survey scope",
                     "follow_up_date": "2026-12-12", "days": -3,
                     "related": {"type": "contact", "id": 4, "name": "Grace Kim"}}],
     "recent": ["timeline entries, as in spec 4.3"]
   }
   ```

   `win_rate_percent`, `average_won_cents` and `best_month` are `null` when no deal was won in the range. The page then shows "None yet".
6. **Sample data:** `crm/sample_data.py`, `seed.py`, and filling a new database on start-up.
   - Each deal's history is written as a path of stages with dates. The deal's stage changes, furthest stage and `created_at` all come from that path.
   - No date in the past is ever later than today.
7. **Tests:** B-1 to B-43.

**Done when:**

- `npm test` passes.
- `npm run seed` fills `data/accountable.db`.
- `uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000` serves `/api/health`, and `/api/dashboard` shows revenue won in each of the last 12 months.
- `docs/STATUS.md` says how to install uv and run the seed.

**What building it settled:**

- **A shared `api.py`.** It holds what every area's routes share: the connection per request, the 404 and 422 replies, and the text fields. It joins the shared files at the top of `backend/`.
- **No `/docs` page.** FastAPI's `/docs` and `/redoc` pages are turned off, because they load their scripts from the internet (RUN-5). The spec records this and `api.py` as Decision 19.
- **422 replies** keep FastAPI's shape, `{"detail": [{"loc": ["body", "name"], "msg": "Can't be blank"}]}`, for the API's own checks too, such as an unknown `organization_id`.
- **PATCH bodies** may leave any field out. A required field sent as `null` is refused; an optional one sent as `null` is cleared.
- **Times** are stored and returned in UTC, such as `2026-12-15T18:40:00Z`. The funnel counts a deal in the month of its local creation date.
- **The sample data** has the mockup's 46 deals and figures. Two older deals, from before the last 12 months, take the values to $2,000 and $120,000, and give a deal with no organization and one with no main contact. The latest win was yesterday, so on the first day of a month the current month has no win yet.

### Phase 2: The app shell and the three tables

**Status:** Done (2026-12-16)

**Read first:** spec 2.1 to 2.6 and 2.12 to 2.13, then 4.2, 4.4 and 5.1 to 5.7. Look at the mockup's top bar.

**Build:**

1. **The frontend workspace:**
   - Vite, React and TypeScript, with Tailwind v4 and the brand's values.
   - The Fontsource fonts, Lucide, React Router, TanStack Query and Sonner.
   - The shadcn/ui components, restyled once to the brand: no outlines on panels, the corner sizes of 5.3 and the focus ring of 5.2.
2. **`scripts/dev.mjs`** (RUN-1):
   - **Before anything is installed:** use only Node's built-in modules, since `node_modules` may not exist yet.
   - **Check the tools:** Node 24 or later and uv. If either is missing, say how to install it and point to `docs/STATUS.md`.
   - **Install:** run `npm install` when `node_modules` is missing or older than `package-lock.json`, then `uv sync`.
   - **Check the ports:** if one is busy, say so plainly.
   - **Start both servers with concurrently:**
     - the backend with `uv run uvicorn backend.main:app --host 127.0.0.1 --port <api port>`;
     - the frontend with Vite.
   - **Wait** for `/api/health` and for Vite, then print the address.
   - **Open the browser** with the system's own command (`start`, `open` or `xdg-open`), unless `--no-open` is given.
   - **Ctrl+C** stops both servers.
   - **`--fresh`** deletes the database before starting. It refuses unless `ACCOUNTABLE_DB` points somewhere other than the default.
3. **Page frame:**
   - The skip link, the top bar with its tabs and the New deal button, and the routes of 4.4.
   - "Page not found", and the server banner.
   - A page title for each route.
4. **Shared components:**
   - `DataTable`. It keeps search, filter, sort and page in the address (`q`, `filter`, `sort`, `dir`, `page`), shows the row count, and has the empty and no-match texts.
   - `FilterChips`.
   - `DeleteDialog`. The area that opens it passes the delete-impact address and its wording. The dialog loads the counts, shows the wording, puts the focus on Cancel and names the action on its button.
   - `EntityCombobox` and `MoneyInput`.
   - `lib/queryKeys.ts`, with every query key.
   - Forms built with React Hook Form and Zod. They use the FMT-5 messages and show a 422 reply's problems under their fields.
5. **The three tables** with their forms and delete. Each area gets its model file (`organization.ts`, `contact.ts`, `deal.ts`) and its `queries.ts`. The badges go in their areas: `StatusBadge` in contacts, and `StageBadge` and `LatePill` in deals.
   - **Organizations:** ORG-1, ORG-2 and ORG-4, with industries already in use suggested in the Industry field.
   - **Contacts:** CON-1 to CON-3 and CON-5.
   - **Deals:** DEAL-1 to DEAL-4, DEAL-6, and DEAL-7's part about the form.

   Record names link to the record pages, which come in phase 3. Until then those links show "Page not found".
6. **Placeholders:** the dashboard and pipeline pages show only their titles for now.
7. **Test setup:**
   - The root `package.json` gets the workspace and `dev`. Its `test` runs pytest, Vitest and Playwright in that order and stops at the first failure.
   - `playwright.config.ts`:
     - runs the tests in `e2e/`, one at a time, in installed Chrome (`channel: 'chrome'`);
     - uses the `en-US` locale and `America/Los_Angeles` time zone;
     - starts the servers with `node scripts/dev.mjs --no-open --fresh`, using `ACCOUNTABLE_DB=data/e2e.db`, `ACCOUNTABLE_TODAY=2026-12-15` and ports 8001 and 5174.
   - `e2e/fixtures.ts`.
8. **Tests:** F-1 to F-7, F-12 to F-15 and F-18; E-2 to E-10 and E-40; the phase 2 parts of E-1 and E-34 to E-37.

**Done when:**

- `npm test` passes.
- `npm run dev`, run by hand once on this Windows computer, opens the browser on the app, and Ctrl+C stops both servers.
- The tables and forms look like the brand by eye.
- `docs/STATUS.md` has a "How to run" section.

**What building it settled:**

- **Hovered table rows** use the page background. Spec 5.2 said Lane, where a link has 4.36:1 contrast and a late date 4.30:1, below the 4.5:1 that A11Y-1 asks for. On the page background they have 4.67:1 and 4.60:1. The student agreed, and the spec records it as Decision 20.
- **Search** covers the columns of text: names, organizations, industries, emails and the like. Stages and statuses have their filter instead.
- **Sorting** goes back to the first page, as a new search or filter does. Blank values come last in both directions.
- **The address** changes in place, so Back leaves the table rather than undoing one typed letter at a time.
- **New deal** is in the top bar on every page, so the Deals page has no second one. "New organization" and "New contact" are white buttons, which leaves one Sea Green button on a page.
- **The deal form** fills in today for Won and Lost, where the backend would do the same. When the stage changes, it sends the probability and the close date with it, so the deal gets exactly what the form shows.
- **Dates** are typed in the browser's own date box, which follows the computer's format. The date shows below it in the app's format, such as "Jan 15, 2027".
- **Industry** suggests through the browser's own list (`<datalist>`), since any text is allowed.
- **shadcn/ui** now joins class names with its own `cn` package, in place of clsx and tailwind-merge.
- **Vite 8** refuses to start two servers on one cache, so each port has its own.
- **pytest's temporary folder** is now `.pytest_tmp/` in the repo. On this computer the usual one, in the system's temp folder, refuses access, so `npm test` failed in any terminal without a special setting.
- **After Ctrl+C**, `npm run dev` hides what the two servers print while they close, which reads like a failure, and says "Accountable has stopped."

### Phase 3: Record pages, activities and timelines

**Status:** Done (2026-12-16)

**Read first:** spec 2.3 (DEL-5), ORG-3, CON-4, DEAL-5, DEAL-7, DEAL-8 and 2.9, then 4.4, the record pages in 5.4, and the stage bar and timeline entry in 5.5.

**Build:**

1. **Record pages** for an organization, a contact and a deal:
   - Details on the left (4 columns) and the timeline on the right (8 columns).
   - Edit and Delete on the page (DEL-5).
   - "This deal doesn't exist. It may have been deleted." for a missing record.
2. **Activities**, in `features/activities/` with its `activity.ts` and `queries.ts`:
   - The log-activity form on contact and deal pages (ACT-1).
   - The edit dialog and delete (ACT-2).
   - The Done checkbox (ACT-3) and the Overdue marker (ACT-4).
   - Timelines that name and link related records (ACT-5).
3. **On the deal page:**
   - Its expected revenue.
   - `StageBar`, with each segment a button such as "Move to Proposal".
   - `ReopenDialog` (DEAL-7), with the focus on the date, and `CloseDealDialog` (DEAL-8), with the focus on Cancel.
   - The message after a win, which names the contact who became a customer.
4. **Tests:** E-11 to E-17 and E-41; B-44 and B-45; F-19, F-20 and the activity part of F-7; the phase 3 parts of E-34 to E-36.

**Done when:**

- `npm test` passes.
- Every record page has been checked by eye against the brand.
- `docs/STATUS.md` is updated.

**What building it settled:**

- **Overdue** comes from the backend, as late does (spec 4.1): each activity in a timeline has an `overdue` flag. The browser never compares a follow-up's date with its own today.
- **The stage bar** runs across the page, above the two panels. It moves a deal through `POST /api/deals/{id}/move` with index 0. That reply names the contact who became a customer, and index 0 is the top of the column, as RULE-8 asks.
- **Messages after a move:** "Website redesign moved to Negotiation.", or "Website redesign won." followed by the new customer. `describeMove` in `deal.ts` writes them, so the board can use the same ones.
- **Won and Lost ask first (DEAL-8, the student's decision on 2026-12-16).** `CloseDealDialog` names the main contact only when the win would make them a customer, which each deal's `main_contact_is_customer` says. If the move fails, the dialog stays open and says so.
- **The deal form names a new customer too (the student's decision on 2026-12-16):** "Deal saved. Maria Chen is now a customer." "Add deal" in the Won column will use the same form.
- **When** shows the time now and keeps up with it while the page stays open. If the user leaves it alone, the server sets the time, to the second. The box only holds minutes, which would put a new activity below something else from the same minute.
- **Editing an activity** leaves its time alone unless it's changed, for the same reason. Taking away the follow-up date also takes away Done, so a date given later starts a new follow-up.
- **Deals on another record's page** list the open ones first, by close date, then the latest closed.
- **Deleting from a record's page** replaces that page in the browser's history, so Back doesn't lead to a record that's gone.
- **Log activity** is a white button, which keeps New deal as the page's one Sea Green button. The student confirmed this on 2026-12-16.
- **Date boxes** take years of four digits only (`DateInput.tsx`). A fifth digit used to crash the page, in phase 2's deal form too.
- **The "…" menu** opens its dialog once it has closed, so the focus can return to its button. It isn't modal, because Radix's modal menu hides the page from screen readers while its buttons can still take the focus.
- **Messages** at the bottom right now use the brand's font, and one about a failure has a Raspberry icon.

### Phase 4: The pipeline

**Status:** Done (2026-12-16)

**Read first:** spec 2.7, 2.8, the pipeline in 5.4, the column header and card in 5.5, and 5.7. Look at the mockup's pipeline screen.

Start with the keyboard move and its tests (E-26, E-27), before any styling. It's the riskiest step in the plan.

**Build:**

1. **dnd-kit setup:**
   - A DndContext with the pointer and keyboard sensors, and one SortableContext per column.
   - Pointer drags start after 6 px, so a click still opens the deal.
2. **Keyboard keys:**
   - Space picks a card up, Space drops it and Escape cancels. Enter is left free to open the deal.
   - `keyboard.ts` moves the card by column and place, not by screen position: ← and → go to the next column at the nearest place, ↑ and ↓ move it within its column, and empty columns can take a card.
3. **What the user sees and hears while moving:**
   - The screen reader hears the sentences of 5.7, from `announcements.ts`.
   - `KeyHint` shows the keys while a card is moving.
   - A DragOverlay shows the lifted card over a placeholder.
4. **On a drop:**
   1. `applyMove` updates the `['deals']` cache at once, so every total changes immediately.
   2. The page sends `POST /api/deals/{id}/move`.
   3. If it fails, the card goes back and the message from PIPE-7 shows. If it succeeds, the page loads the deals again.
   4. A Won or Lost deal dropped in an open column opens `ReopenDialog` first, and a deal from another column dropped in Won or Lost opens `CloseDealDialog` first (DEAL-8). Cancel puts the card back. The cache changes only once the dialog is confirmed.
5. **The board's look:**
   - The Midnight header band with the board's totals, and six tinted columns.
   - `ColumnHeader` as in 5.5, with its text color from `features/deals/deal.ts`.
   - Cards with the late pill.
   - Columns that scroll on their own. The board scrolls sideways below six columns of 190 px.
6. **Adding and opening:**
   - "Add deal" in each column (PIPE-4) puts the new deal at the top.
   - A click or Enter on a card opens the deal (PIPE-5).
7. **Tests:** F-9 to F-11 and F-21, E-18 to E-27 and E-39; the phase 4 parts of E-1, E-34, E-36 and E-37.

**Done when:**

- `npm test` passes.
- The board at 1440 × 900 matches the mockup's pipeline screenshot by eye.
- A move with the keyboard alone has been tried by hand.
- `docs/STATUS.md` is updated.

**What building it settled:**

- **A card in motion is a place,** a column and an index, for the pointer as well as the keyboard. The board shows the card at that place, so it always lands where it's shown. With the pointer, the card goes below every card whose middle is higher than its own.
- **← and →** keep the card at the same index, or last in a shorter column.
- **While a card moves with the keyboard,** Enter and Tab do nothing, and a click anywhere cancels the move. Otherwise the keys could go on moving a card the user had left.
- **The board reads the keys of a move itself.** dnd-kit starts to listen a moment after Space, and on a busy computer it lost the keys pressed right away.
- **The focus follows the card** into another column, and back when the move is cancelled. Since the Test stage it also goes to the card of a deal whose page the user leaves straight for the board: with "Back to pipeline", the browser's Back or the top bar. The board announces each step itself, with dnd-kit's own announcements turned off.
- **While a dialog asks,** the card stays where it was dropped and the totals don't change. Cancel says "Move cancelled…" to a screen reader. If the move fails, the dialog stays open and says so.
- **A failed move** puts back only its own card, so another move made meanwhile isn't lost. Moves are saved one at a time, in the order the cards were dropped, and the deals load again after the last one.
- **Messages:** a move inside a column shows none, since the stage is the same.
- **The count and the "+"** in a column's header sit on a lighter or darker patch, depending on the stage. The mockup's patch takes the count below AA on Qualified, Proposal and Lost, so only those three differ from it.
- **In a window narrower than about 1440 px,** the columns' headers are a little tighter, so that "Negotiation" fits.
- **Cards slide to make room** in columns of up to 30. In a longer one they move at once, because sliding them all held up the drag.
- **The file with the board** is `DealBoard.tsx`. Windows doesn't tell `Board.tsx` from `board.ts` in an import.

### Phase 5: The dashboard, and the finish

**Status:** Done (2026-12-16)

**Read first:** spec 2.10, the dashboard in 5.4, the follow-up row and activity entry in 5.5, 5.6, and A11Y-5 to A11Y-7. Look at the mockup's dashboard.

**Build:**

1. **`DateRange`:** Last 12 months, This year, Last year, or Custom from one month to another, kept in the page address by `range.ts`. The date line is in Instrument Serif.
2. **`RevenuePanel`, on Midnight:**
   - The revenue figure and the range line.
   - `WinRateBar`.
   - Average deal won and Best month, with "None yet" when nothing was won.
3. **`RevenueChart` and `WonLostChart`, with Recharts:**
   - Both charts have the same width and the same Y axis width, so the months line up.
   - Recharts' accessibility layer is on, and the tooltips are as in 5.6.
   - Each chart has a `ChartTable`.
4. **`PipelineToday`:** a block per open stage, as wide as its value. A stage with no open deals keeps a narrow block.
5. **`FunnelRibbon`:**
   - It takes the `funnel` figures from `/api/dashboard` and draws them; nothing in it is fixed. Bar heights scale to the largest value, and it redraws when the range or the data changes.
   - Bars and bands, with the share on each band and labels under the bars.
   - Each bar can be focused and shows its tooltip.
   - A hidden table gives the figures.
6. **`FollowUps` and `RecentActivity`:**
   - Follow-ups have date chips and a Done checkbox.
   - Recent activity has icon tiles and stage badges.
7. **Loading and empty states:** the placeholders and empty panels of 5.5, on any page still missing them.
8. **Finish:**
   - An axe pass on every page.
   - Reduced motion, and a check at 1024 px.
   - A clean console.
   - A final "How to run" in `docs/STATUS.md`.
   - Compare the dashboard and pipeline at 1440 × 900 with the mockup screenshots, and fix the differences.
9. **Tests:** F-8, F-16 and F-17; E-28 to E-33 and E-38; the phase 5 parts of E-1, E-34, E-36 and E-37.

**Done when:**

- `npm test` passes.
- The dashboard matches the mockup's screenshot by eye.
- `docs/STATUS.md` says the build is done and the Test stage is next.

**What building it settled:**

- **The range in the address** is `?range=this-year`, `?range=last-year`, or `?from=2026-03&to=2026-08` for Custom. The last 12 months need nothing. A named range moves on with the calendar, so a bookmark stays right.
- **Custom** opens two of the browser's own month boxes, starting from the months on the screen. A year half typed is ignored. A range that ends before it starts says "The first month can't be after the last.", and the last good range stays.
- **While another range loads,** the figures on the screen stay, faded.
- **"None yet"** shows for the win rate, the average deal won and the best month when no deal was won, also when some were lost (DASH-3). Revenue won is always an amount, $0.00 if need be.
- **The axes** go up in steps of 1, 2 or 5, and the revenue one also in steps of 4 (such as $40K), so a short amount is never rounded. The revenue axis ends at or just above the best month. In a range longer than a year, the months show their year, and over two years the line has no dots.
- **A stage block** is never narrower than its figures need, so a stage with a small share gets more width than that share. The number of open deals is beside "Open value".
- **In the funnel,** a stage that no deal reached keeps a thin bar, so it can still be pointed at and focused.
- **A bar's tooltip stays while the bar has the focus.** Radix closes tooltips when the page scrolls, which reaching a bar with the keyboard can do.
- **Ticking Done** removes the follow-up at once, says "Follow-up done.", and moves the focus to the next one. If it can't be saved, it comes back with a message.
- **Recent activity** shows times as FMT-1 writes them, "Dec 14, 2026, 3:05 PM", where the mockup has "Yesterday". An entry says "Call" and "on Website redesign", since an activity belongs to one record (ACT-1).
- **Long descriptions** are cut at two lines. The whole text is on the record's page.
- **An empty panel** of follow-ups or activity links to the contacts, where activities are logged.
- **For pictures of the dashboard,** use a tall window. Chrome's full-page capture makes the page zero pixels wide for an instant, so the charts are caught drawing themselves again.

## 3. Risks

| # | Risk | Phase | What we do about it |
|---|---|---|---|
| 1 | **Keyboard moves on the board go wrong. This is the riskiest step.** dnd-kit's built-in keyboard moves by screen position. So ← and → can land in the wrong place, skip an empty column, or fight with columns that scroll. | 4 | `keyboard.ts` moves by column and place. Space and Escape are set explicitly. E-26 and E-27 are written first, before any styling. The stage bar on the deal page is a second keyboard route, though it doesn't replace this one. |
| 2 | **The board's immediate update disagrees with the server**, in probability, close date or position. | 4 | `applyMove` copies the rules, and F-9 checks it against the same cases as B-13 to B-16. The server's reply replaces it, and E-21 checks the board after a refresh. |
| 3 | **Date-only values shift a day.** `new Date("2026-12-15")` is midnight UTC, which is still Dec 14 in the Americas. | 2 | Read date-only values as local dates with date-fns `parseISO`, never `new Date(string)`. F-2 runs in a time zone behind UTC, and so do the end-to-end tests. |
| 4 | **Two clocks.** The backend's today (fixed by `ACCOUNTABLE_TODAY` in tests) and the browser's can disagree. So can the fixed today and the real date of a new record, which would leave a deal created in a test outside the funnel's range. | 1, 2 | Day counts come from the backend (Choice 7). Every timestamp the backend writes comes from `settings.now()`. The end-to-end tests fix the browser's clock to the same day. |
| 5 | **Tests destroy real data.** | 1, 2 | pytest uses a temporary file. The end-to-end tests use `data/e2e.db` and their own ports. `--fresh` refuses to delete the default database. |
| 6 | **`npm run dev` fails on Windows, or on a first run:**<br>• Node can't start `npm` without `npm.cmd` or a shell.<br>• Ctrl+C can leave uvicorn holding port 8000.<br>• concurrently isn't installed yet. | 2 | Use built-in modules until the install is done. Let concurrently stop both servers, check the ports first, and say plainly what's wrong. Try it by hand on this Windows computer (H-1). Mac and Linux can't be tried here (H-2). |
| 7 | **The sample data contradicts itself.** A won deal's contact might not be a customer, a stage history might not match the stage, or a month might have no win when today is early in a month. | 1 | Build every deal from one stage path. Keep every past date on or before today. B-39 to B-41 check each rule. |
| 8 | **Text contrast is only just above AA:** Midnight on Qualified is 4.51:1, and white on Proposal is 4.56:1. | 2, 4, 5 | Use the exact values of 5.2, never text with opacity, and let axe check every page (E-34). |
| 9 | **shadcn/ui's defaults clash with the brand:** card borders, gray palettes, outline focus. | 2 | Restyle the components once, in phase 2, from the values in `index.css`. |
| 10 | **The line and bar charts don't line up** on their shared month axis. | 5 | Give both charts the same width and Y axis width, and compare them with the mockup (H-5). |
| 11 | **Rules spread into the routes** and start to differ between the form, the board and the stage bar. | 1 | Keep every rule in `crm/deal_rules.py`, and test the rules through every route that changes a deal (B-4 to B-17). |
| 12 | **The funnel needs past `created_at` dates.** | 1 | The sample data sets `created_at` from each deal's path. A new deal gets the current time. |
| 13 | **The seed runs while the test server is running** (E-38). | 1 | The seed empties and refills the database in one transaction, and the server opens a connection for each request. |
| 14 | **A phase doesn't fit in one session.** | All | Finish it in the next session before starting another, and don't mark a phase Done halfway. Phases 2 and 4 are the largest. |
| 15 | **`npm run seed` run by mistake wipes real data.** | 1 | The seed copies the database to its backup file first, and says where (Choice 13). |
| 16 | **A table changes after real data exists.** Creating tables when the database is new can't change a table that already holds data. | After the MVP | The MVP has no migrations (spec 3). The first change to a table after real data exists adds Alembic, which works with SQLAlchemy Core. Its first migration matches the MVP's tables. |
| 17 | **Shared code starts to depend on the CRM,** or one area's code ends up in another's folder. Then adding a second business area means untangling it. | All | Follow "Where code goes" in the ground rules. Review it at the end of each phase. |

Nothing that exists today can break: the app is new. The mockups stay as they are and keep working.

## 4. Proof

### How the tests run

`npm test` runs three suites in order, all of them even when one fails. It ends with a table of their exit codes, and fails if any test failed:

1. **pytest:** `npm run test:backend`.
2. **Vitest:** `npm run test:frontend`.
3. **Playwright:** `npm run test:e2e`, with servers of its own.

A `.only` left in a Vitest or Playwright test fails its suite, because it would leave the other tests out.

Every end-to-end test also fails on a console error, a page error, or a request that leaves the computer (RUN-5), through `e2e/fixtures.ts`.

### Backend unit tests (pytest, `backend/tests/`)

Most tests use a small dataset made for the test, with today fixed at 2026-12-15. `crm/test_sample_data.py` uses the sample data. File names are under `backend/tests/`.

| ID | File | Test | Covers |
|---|---|---|---|
| B-1 | `crm/test_tables.py` | Deleting an organization leaves its contacts and deals with no organization, so foreign keys are on | DEL-2, spec 3 |
| B-2 | `crm/test_tables.py` | An activity with both or neither of a contact and a deal is refused | Spec 3 |
| B-3 | `test_db.py` | Changes made through one app are there in a new app on the same database file | RUN-4 |
| B-4 | `crm/test_deal_rules.py` | A new deal takes its stage's probability; a probability given with it is kept | RULE-1 |
| B-5 | `crm/test_deal_rules.py` | A stage change takes the new probability:<br>• a probability sent in the same save is kept;<br>• editing other fields keeps a probability set by hand | RULE-2 |
| B-6 | `crm/test_deal_rules.py` | Each stage change adds a stage change with from, to and time. A save that leaves the stage alone adds none | RULE-3 |
| B-7 | `crm/test_deal_rules.py` | Moving to Won or Lost sets the close date to today. A close date sent with the move is kept | RULE-4 |
| B-8 | `crm/test_deal_rules.py` | Reopening uses the close date given, or today + 30 when none is given | RULE-4, DEAL-7 |
| B-9 | `crm/test_deal_rules.py` | Winning makes the main contact a customer, and so does giving a won deal a new main contact. Creating a deal at Won does the same. Losing promotes nobody, and nothing lowers a status | RULE-5 |
| B-10 | `crm/test_deal_rules.py` | Expected revenue rounds half up to the cent: $0.01 at 50% is $0.01, and $3.33 at 25% is $0.83 | RULE-6 |
| B-11 | `crm/test_deal_rules.py` | Furthest stage:<br>• New → Proposal → Qualified stays Proposal;<br>• a move to Lost leaves it as it was;<br>• a move to Won makes it Won;<br>• a deal created at Lost has New | RULE-7 |
| B-12 | `crm/test_deal_rules.py` | A new deal, and a deal whose stage changes through PATCH, go to the top of their column. Positions stay 0 to n − 1 | RULE-8 |
| B-13 | `crm/test_move.py` | Moving down and up within a column puts the deal at that place and renumbers the column | PIPE-2 |
| B-14 | `crm/test_move.py` | Moving to another column renumbers both columns and applies RULE-1 to RULE-5 | PIPE-2, RULE-1 to RULE-5 |
| B-15 | `crm/test_move.py` | A place past the end puts the deal last. A drop on its own place changes nothing and adds no stage change | PIPE-2 |
| B-16 | `crm/test_move.py` | Reopening with a close date uses it. The reply names a contact who became a customer | DEAL-7, RULE-5 |
| B-17 | `crm/test_move.py` | An unknown stage gets 422, and an unknown deal gets 404 | 4.3 |
| B-18 | `crm/test_organizations.py`, `crm/test_contacts.py`, `crm/test_deals.py`, `crm/test_activities.py` | Each kind of record can be created, read, updated and deleted. A missing record gets 404 | ACT-2, 4.3 |
| B-19 | same files | Validation replies 422 with the field's problem for:<br>• a blank name;<br>• a value below zero;<br>• a probability outside 0–100;<br>• a bad email;<br>• a missing close date;<br>• an unknown organization or contact;<br>• an activity with no description | ORG-1, CON-1, CON-5, DEAL-1, ACT-1 |
| B-20 | `crm/test_organizations.py` | A website saved without `https://` gets it | ORG-4 |
| B-21 | `crm/test_organizations.py`, `crm/test_contacts.py` | The organization list counts contacts, open deals and open value. A contact's `name` joins the first and last name, or is the first name alone | ORG-2, CON-2 |
| B-22 | `crm/test_deals.py` | A deal is late when it's open and its close date is before today. It isn't late on its close date, or when Won or Lost. `days_late` counts the days | DEAL-4 |
| B-23 | `crm/test_contacts.py`, `crm/test_deals.py`, `crm/test_activities.py` | Deleting:<br>• a contact keeps their deals, with no main contact, and deletes their activities;<br>• a deal deletes its activities and stage changes;<br>• an activity deletes only that activity | DEL-3, DEL-4 |
| B-24 | `crm/test_organizations.py`, `crm/test_contacts.py`, `crm/test_deals.py` | Each delete-impact reply gives the counts DEL-1's wording needs | DEL-1 |
| B-25 | `crm/test_activities.py` | A follow-up can be marked done and undone | ACT-3 |
| B-26 | `crm/test_timelines.py` | A deal's timeline has its activities and stage changes, newest first | ACT-5 |
| B-27 | `crm/test_timelines.py` | A contact's timeline has their activities and those on the deals they're the main contact for now. Changing a deal's main contact moves those entries | ACT-5 |
| B-28 | `crm/test_timelines.py` | An organization's timeline brings its contacts' and deals' entries together, each once | ACT-5 |
| B-29 | `crm/test_timelines.py` | Each entry names the record it belongs to | ACT-5 |
| B-30 | `crm/test_dashboard.py` | With no range given, the dashboard covers Jan 2026 to Dec 2026 | DASH-2 |
| B-31 | `crm/test_dashboard.py` | Revenue won, deals won, deals lost and win rate count deals by the month of their close date, inside the range | DASH-3 |
| B-32 | `crm/test_dashboard.py` | Average deal won, and best month, which is the latest month on a tie. Both are null when nothing was won, and so is the win rate, also when some deals were lost | DASH-3 |
| B-33 | `crm/test_dashboard.py` | Every month of the range is there, with zeros where nothing happened | DASH-5 |
| B-34 | `crm/test_dashboard.py` | The open figures and stage shares are the same whatever the range | DASH-4, Decision 6 |
| B-35 | `crm/test_dashboard.py` | The funnel counts only deals created in the range, at every stage up to each deal's furthest. Each stage has its count, its value, and the share by count that went on from the stage before | DASH-6 |
| B-36 | `crm/test_dashboard.py` | Follow-ups come overdue first, then by date. Today and today + 14 are in; today + 15 and done ones are out. `days` is right | DASH-7, ACT-4 |
| B-37 | `crm/test_dashboard.py` | Recent activity gives the 10 newest activities and stage changes up to now, with their records | DASH-8 |
| B-38 | `crm/test_dashboard.py` | A range that starts after it ends, or a badly written month, gets 422 | DASH-2 |
| B-39 | `crm/test_sample_data.py` | The sample data has the right shape:<br>• about 12 organizations, 40 contacts and 45 deals;<br>• contacts at every status, and a few with no organization;<br>• open deals in all four open stages, 3 or 4 of them late;<br>• a win in every one of the last 12 months;<br>• values from $2,000 to $120,000;<br>• some deals with no organization or no main contact | SAMPLE-1, SAMPLE-2 |
| B-40 | `crm/test_sample_data.py` | The activities and histories hold together:<br>• activities of every type;<br>• 4 follow-ups overdue, 6 due in the next 14 days, some later and some done;<br>• stage changes that match each deal's stage and furthest stage;<br>• every won deal's main contact is a customer;<br>• positions run 0 to n − 1 | SAMPLE-3, RULE-5, RULE-7 |
| B-41 | `crm/test_sample_data.py` | Loading twice with the same today gives the same data. With another today, it gives the same data, shifted | SAMPLE-4 |
| B-42 | `test_seed.py` | A new database is created and filled on start-up. An existing one is left as it is | RUN-2 |
| B-43 | `test_seed.py` | The seed command copies the database to its backup file, replacing an earlier copy, then replaces all the data with the sample data. The copy holds the data from before | RUN-3 |
| B-44 | `crm/test_activities.py` | An activity in a timeline is overdue from the day after its follow-up date, and not once it's done | ACT-4 |
| B-45 | `crm/test_deal_rules.py` | The reply to creating or editing a deal names a contact who became a customer, and nobody when the contact already was one. Each deal says whether its main contact is a customer | RULE-5, FMT-4 |
| B-46 | `test_settings.py` | With no settings, today is the computer's local date, now is this moment in UTC, and the database is `data/accountable.db`. With today fixed, now falls on that day | FMT-3, RUN-2 |
| B-47 | `test_db.py` | When another program holds the database file so a change can't be saved, the reply is an error and the old value stays. Once the file is free, the same change is saved | RUN-4 |
| B-48 | `test_seed.py` | Cut short before the end:<br>• a seed changes nothing, the app reads the data from before all along, and the next seed still copies that data;<br>• a first start leaves no tables, so the next one fills the database, and a seed doesn't replace an earlier copy with an empty one | RUN-2, RUN-3 |
| B-49 | `test_main.py` | The backend answers requests addressed to `127.0.0.1` or `localhost`, and refuses any other name with a 400 | RUN-6 |

### Frontend unit tests (Vitest, beside the code, time zone America/Los_Angeles)

File names are under `frontend/src/`.

| ID | File | Test | Covers | Phase |
|---|---|---|---|---|
| F-1 | `lib/format.test.ts` | Money as "$1,234.56" and "$0.00"; axis amounts as "$40K", "$120K" and "$1.2M"; probabilities as "50%" | FMT-2 | 2 |
| F-2 | `lib/format.test.ts` | Dates as "Dec 15, 2026" and "Dec 15, 2026, 2:30 PM". A date-only value keeps its day in a time zone behind UTC. A date and time box gets local time, and is read back into UTC | FMT-1, FMT-3 | 2, 3 |
| F-3 | `lib/format.test.ts` | Days away as "Today", "In 1 day", "In 3 days", "1 day overdue" and "5 days overdue". Months as "Mar 2026" and "Mar" | FMT-1, DASH-7 | 2 |
| F-4 | `lib/format.test.ts` | "1234.56", "1,234.56" and "1234" become cents. "abc", "-5" and "1.234" are refused | 5.5 Forms, FMT-5 | 2 |
| F-5 | `features/contacts/contact.test.ts` | Full names with and without a last name. Sorting goes by last name, then first name; a contact with only a first name sorts by it | CON-2 | 2 |
| F-6 | `features/deals/deal.test.ts` | Stage order and usual probabilities. The text on each solid stage color is Midnight or white, as 5.2 says | RULE-1, A11Y-1 | 2 |
| F-7 | `features/organizations/organization.test.ts`, `features/contacts/contact.test.ts`, `features/deals/deal.test.ts`, `features/activities/activity.test.ts` | The four texts of DEL-1, with singular and plural, and with sentences whose count is zero left out. The activity's text comes in phase 3 | DEL-1 | 2, 3 |
| F-8 | `features/dashboard/range.test.ts` | On Dec 15, 2026:<br>• Last 12 months and This year are 2026-01 to 2026-12;<br>• Last year is 2025-01 to 2025-12;<br>• a custom range that starts after it ends is refused;<br>• a range written to the page address reads back the same;<br>• the range in words, such as "from April 2025 to March 2026" | DASH-2, FMT-1 | 5 |
| F-9 | `features/pipeline/board.test.ts` | `applyMove` within and across columns gives the same order as the backend. It also applies the probability, today's date on Won and Lost, and the close date of a reopened deal. A failed move puts the card back | RULE-1, RULE-4, RULE-8, PIPE-7 | 4 |
| F-10 | `features/pipeline/board.test.ts` | After a move, the board and column totals, expected revenue and each stage's share of the open value | PIPE-3, RULE-6 | 4 |
| F-11 | `features/pipeline/announcements.test.ts` | The sentences of 5.7 for picking up, moving over, dropping and cancelling | PIPE-6 | 4 |
| F-12 | `components/DataTable.test.tsx` | Search ignores case and covers the text columns. A contact matches on first, last or full name | TBL-1, CON-2 | 2 |
| F-13 | `components/DataTable.test.tsx` | Clicking a heading sorts the column, and clicking again reverses it, with `aria-sort` set | TBL-2, A11Y-4 | 2 |
| F-14 | `components/DataTable.test.tsx` | 120 rows show "1–50 of 120", Next shows 51–100, and a new search goes back to page 1. Also the row count, and the empty and no-match texts | TBL-5, TBL-7 | 2 |
| F-15 | `features/deals/DealForm.test.tsx`, `features/deals/deal.test.ts` | Choosing a stage fills in its probability, which can then be changed. Changing a deal from Won to an open stage sets the close date to today + 30. Errors show under their fields in FMT-5's words. When saving fails, the form stays open with what was typed | DEAL-6, DEAL-7, FMT-5 | 2 |
| F-16 | `features/dashboard/FunnelRibbon.test.tsx` | Given two different sets of funnel figures, the drawing follows each: bar heights follow value, the bands show the share, and the labels show stage, value and count. The hidden table lists the figures. Deals worth nothing, or no deals at all, don't break it | DASH-6, A11Y-5 | 5 |
| F-17 | `features/dashboard/RevenuePanel.test.tsx` | A win rate of 18 out of 26 shows 69%. A range with no wins shows "None yet", and so does one with only losses, with how many were lost | DASH-3 | 5 |
| F-18 | `features/contacts/ContactForm.test.tsx` | An email that doesn't look like one shows "Enter an email address like name@example.com." under the field. An empty email is accepted, and Phone takes any text | CON-5, FMT-5 | 2 |
| F-19 | `features/deals/deal.test.ts` | Deals on another record's page list the open ones first, by close date, then the latest closed. The messages after a move and after saving the form name a new customer. The dialog before a move to Won names the main contact only when the win makes them a customer. Only a move that closes or reopens a deal asks first | ORG-3, CON-4, DEAL-7, DEAL-8, FMT-4 | 3, 4 |
| F-20 | `features/activities/ActivityForm.test.tsx` | Logging an activity:<br>• it starts as a note, now, and an untouched time is left to the server;<br>• a time given is saved in UTC;<br>• errors show under their fields.<br>Editing one saves only what changed, and taking away the follow-up date takes away Done | ACT-1, ACT-2, FMT-3, FMT-5 | 3 |
| F-21 | `features/pipeline/keyboard.test.ts` | Where each arrow key takes a card: one place up or down, or the next column at the same place, or last in a shorter one. It never skips an empty column, and stops at the ends | PIPE-6 | 4 |
| F-22 | `lib/api.test.ts` | A 502, which is what Vite answers when the backend is down, and no answer at all both mean the server can't be reached, until it answers again. A 422 names each field refused. Any other error fails, with the server still reachable | Spec 4.3, 4.4 | Test |
| F-23 | `components/DeleteDialog.test.tsx` | A delete can't be confirmed when its effect on the linked records couldn't be loaded. When the delete fails, the dialog stays open, says so and can try again | DEL-1 | Test |
| F-24 | `App.test.tsx` | Every page says so when its data can't be loaded, and so does a timeline on a page that could | Spec 4.4 | Test |
| F-25 | `features/organizations/Website.test.tsx` | A website is a link that opens in a new tab. An address that isn't a website, such as one that runs a script, is only text | ORG-4 | Test |
| F-26 | `features/dashboard/axes.test.ts` | The amounts beside the revenue line: round steps that end at or just above the best month, from nothing won to millions, with no two labels the same | DASH-5 | Test |

### End-to-end tests (Playwright, installed Chrome, `e2e/`)

| ID | File | Test | Spec IDs | Criterion | Phase |
|---|---|---|---|---|---|
| E-1 | `start.spec.ts` | Opening the app lands on the dashboard, and every section shows sample data. Phase 2 checks the tables, phase 4 the board and phase 5 the dashboard's figures | RUN-2, DASH-1, PIPE-1, SAMPLE-1 to SAMPLE-3 | 1 | 2, 4, 5 |
| E-2 | `start.spec.ts` | An unknown address shows "Page not found" with a link to the dashboard. Tab reaches the skip link first | A11Y-4, spec 4.4 | 1, 8 | 2 |
| E-3 | `start.spec.ts` | When the API can't be reached, the banner says "Can't reach Accountable's server. Check that it's running." | Spec 4.4 | 1 | 2 |
| E-4 | `organizations.spec.ts` | An organization can be added, found by search, sorted, edited and deleted. The delete dialog says its contacts and deals will stay, and afterwards they have no organization | TBL-1 to TBL-4, ORG-1, ORG-2, DEL-1, DEL-2 | 2 | 2 |
| E-5 | `organizations.spec.ts` | A change, and the search and sort in the address, are still there after a refresh and after Back | RUN-4, TBL-6 | 2 | 2 |
| E-6 | `contacts.spec.ts` | Contacts:<br>• add a lead with a first and last name;<br>• filter by Lead, Qualified and Customer, with their counts;<br>• sorting by name goes by last name;<br>• edit, then delete: their deals stay and their activities go | TBL-2, TBL-3, CON-1 to CON-3, DEL-3 | 2, 3 | 2 |
| E-7 | `deals.spec.ts` | Deals open on Open, earliest close date first. Late deals come first, with the Late badge and the date in Raspberry ink | DEAL-2, DEAL-4, SAMPLE-2 | 4 | 2 |
| E-8 | `deals.spec.ts` | The All, Won, Lost and stage filters each show the right deals | DEAL-3 | 3 | 2 |
| E-9 | `deals.spec.ts` | A deal can be added, edited and deleted; changing its stage fills in the probability. The message after saving says "Deal saved.", and names a contact who became a customer. The delete dialog counts its activities and stage history | TBL-3, TBL-4, DEAL-1, DEAL-6, RULE-2, DEL-1, DEL-4, FMT-4, RULE-5 | 2 | 2 |
| E-10 | `deals.spec.ts` | With more than 50 organizations, the table shows "1–50 of …", and Next and Previous work | TBL-7 | 2 | 2 |
| E-11 | `records.spec.ts` | Each record page lists its linked records, and every link works:<br>• an organization's page lists its contacts and deals;<br>• a contact's page shows their organization and deals;<br>• a deal's page shows its organization and main contact | TBL-4, ORG-3, CON-4, DEAL-5 | 3 | 3 |
| E-12 | `records.spec.ts` | Deleting from a record's page goes back to its table with a message. The deleted record's address says it doesn't exist | DEL-5, FMT-4, spec 4.4 | 2 | 3 |
| E-13 | `activities.spec.ts` | A note logged on a contact shows first in their timeline | ACT-1, ACT-5 | 5 | 3 |
| E-14 | `activities.spec.ts` | A call logged on a deal shows in the deal's, its main contact's and its organization's timelines, once in each | ACT-5 | 5 | 3 |
| E-15 | `activities.spec.ts` | An activity can be edited and deleted | ACT-2, DEL-1 | 5 | 3 |
| E-16 | `activities.spec.ts` | On the deal page's stage bar:<br>• a move adds "Moved from Proposal to Negotiation" to the timeline;<br>• moving to Won or Lost asks first, and Cancel leaves the deal where it was;<br>• after a win, the message says the main contact is now a customer;<br>• reopening asks for a close date, and Cancel leaves the deal where it was;<br>• a move that can't be saved says so | DEAL-5, DEAL-7, DEAL-8, RULE-3, RULE-5, FMT-4 | 4, 5 | 3 |
| E-17 | `activities.spec.ts` | An overdue follow-up shows its Overdue marker. Its Done checkbox ticks and unticks | ACT-3, ACT-4 | 5 | 3 |
| E-18 | `pipeline.spec.ts` | Dragging a card to another column changes its stage and probability, on the card and in the deals table | PIPE-2, RULE-1 | 4 | 4 |
| E-19 | `pipeline.spec.ts` | Column and board totals change as soon as the card drops, while the test holds back the server's reply | PIPE-3, RULE-6 | 4 | 4 |
| E-20 | `pipeline.spec.ts` | A card dragged to Won asks first. Cancel puts it back. Confirmed, it takes today's date, and its main contact becomes a customer | DEAL-8, RULE-4, RULE-5 | 4 | 4 |
| E-21 | `pipeline.spec.ts` | A card dropped higher or lower in its own column, or in the middle of another, stays there after a refresh. Held near the end of a long column, it scrolls, and the card can be dropped last | RUN-4, PIPE-2, RULE-8 | 4 | 4 |
| E-22 | `pipeline.spec.ts` | Dragging a Won card to an open column asks for a close date. Cancel puts it back, and confirming moves it | DEAL-7 | 4 | 4 |
| E-23 | `pipeline.spec.ts` | Add deal in the Proposal column opens the form with Proposal chosen. The new card is at the top, at 50% | PIPE-4, RULE-8 | 4 | 4 |
| E-24 | `pipeline.spec.ts` | Late cards show "N days late". Clicking a card opens the deal | DEAL-4, PIPE-5 | 4 | 4 |
| E-25 | `pipeline.spec.ts` | When the move fails, the card goes back and the message says "Couldn't move the deal. Try again." Two moves made before the first reply keep their order | PIPE-2, PIPE-7, FMT-4 | 4 | 4 |
| E-26 | `pipeline-keyboard.spec.ts` | With the keyboard alone:<br>• Tab to a card, then Space, → twice, ↓ and Space moves it;<br>• the live region says each sentence of 5.7;<br>• the move is still there after a refresh;<br>• a card can go into an empty column, and stays in sight in a long one;<br>• keys pressed right after Space are not lost | PIPE-6, A11Y-2 | 4, 8 | 4 |
| E-27 | `pipeline-keyboard.spec.ts` | Escape puts the card back, and so does a click somewhere else. Enter opens the deal. Reopening with the keyboard opens the dialog with the focus on the date, and a drop in Won or Lost opens its dialog with the focus on Cancel. The focus goes back to the card each time | PIPE-5, PIPE-6, DEAL-7, DEAL-8, A11Y-3 | 4, 8 | 4 |
| E-28 | `dashboard.spec.ts` | The dashboard opens on Last 12 months. Both charts' tables have 12 months, and the figures show | DASH-2, DASH-3, DASH-5, A11Y-5 | 6 | 5 |
| E-29 | `dashboard.spec.ts` | A deal created in the test and won on the pipeline raises revenue won and deals won by that deal, and the funnel's New and Won counts by one, with no refresh | DASH-3, DASH-6, DASH-9, RULE-7 | 6 | 5 |
| E-30 | `dashboard.spec.ts` | Choosing Last year, then a custom range, changes the results and the funnel, and keeps the range in the address. Today's figures stay the same. A range that ends before it starts is refused | DASH-2, DASH-6 | 6 | 5 |
| E-31 | `dashboard.spec.ts` | A follow-up due in 3 days shows "In 3 days", after the overdue ones. Ticking Done removes it and moves the focus to the next one. If it can't be saved, it comes back. One logged on a contact's page shows on the dashboard with no refresh | ACT-3, DASH-7, DASH-9, A11Y-2 | 5, 6 | 5 |
| E-32 | `dashboard.spec.ts` | The stage blocks match the board's open column headers. Recent activity shows the latest stage change first | DASH-4, DASH-8 | 6 | 5 |
| E-33 | `dashboard.spec.ts` | The keyboard reaches the chart points and funnel bars, and shows their tooltips, also when getting there scrolls the page | A11Y-2, A11Y-5 | 8 | 5 |
| E-34 | `accessibility.spec.ts` | axe finds no WCAG AA problems, contrast included. Each phase adds the pages it builds:<br>• phase 2: the three tables, a late deal's row under the pointer, an open form with errors and an open delete dialog;<br>• phase 3: the three record pages, a missing record, and a late deal with an overdue follow-up, at every stage, with its menu and dialog open;<br>• phase 4: the pipeline, at rest and while a card moves with the keyboard and the pointer;<br>• phase 5: the dashboard, on a custom range with its message and tooltips, and with nothing in it | A11Y-1, A11Y-4 | 7, 8 | 2, 3, 4, 5 |
| E-35 | `accessibility.spec.ts` | With the keyboard alone:<br>• phase 2: a deal is added, edited and deleted; the delete dialog opens on Cancel; Escape closes dialogs and the focus goes back;<br>• phase 3: an activity is logged, marked done and opened from its menu, and a deal is moved and reopened with the stage bar; the focus goes back each time | A11Y-2, A11Y-3, DEL-1 | 8 | 2, 3 |
| E-36 | `accessibility.spec.ts` | At 1024 px wide, no page scrolls sideways except the board. Each phase adds the pages it builds | A11Y-7 | 8 | 2, 3, 4, 5 |
| E-37 | `accessibility.spec.ts` | With reduced motion asked for, nothing animates:<br>• phase 2: dialogs;<br>• phase 4: cards settling after a drop;<br>• phase 5: the charts drawing | A11Y-6 | 8 | 2, 4, 5 |
| E-38 | `reset.spec.ts` | After a new organization is added, `npm run seed` on the test database brings back the sample data | RUN-3 | 2 | 5 |
| E-39 | `pipeline.spec.ts` | The board has six columns in this order: New, Qualified, Proposal, Negotiation, Won and Lost. Each column has as many cards as the deals table counts at that stage, so every deal is on the board | PIPE-1 | 4 | 4 |
| E-40 | `organizations.spec.ts` | The Industry field suggests the industries already in use. A website typed as `brightline.example` is saved as `https://brightline.example`, and its link opens in a new tab | ORG-1, ORG-4 | 2 | 2 |
| E-41 | `deals.spec.ts` | A year of more than four digits can't be typed in a date box, which would crash the page | DEAL-1, FMT-1 | 2 | 3 |
| E-42 | `start.spec.ts` | Both servers answer on this computer, and neither answers on its network addresses | RUN-6 | 1 | Test |
| E-43 | `pipeline-keyboard.spec.ts` | Back on the board after opening a deal, with the keyboard or the mouse, the focus is on its card, with its ring:<br>• with the browser's Back and with the top bar's link;<br>• also when the deal was moved on its page, so its card is in another column;<br>• brought into sight in a long column.<br>Only straight from the deal's page: not the next time, not through another page, not after opening the deal in another tab, and not when the pipeline was left before the board showed. "Back to pipeline" is the first stop of Tab on a deal's page opened from the board. It and the top bar's link put the focus on the deal's card however the page was opened | DEAL-5, PIPE-5 | 4, 8 | Test |

The guard in `fixtures.ts` checks two things in every test: no request leaves the computer (RUN-5), and the console has no errors (criterion 9).

### Checks by hand, at the Test stage

The success criteria ask for things no test can show. These are done by a person, in a real browser:

| ID | Check | Spec IDs | Criterion |
|---|---|---|---|
| H-1 | On this Windows computer, with Node and uv installed as `docs/STATUS.md` says, `npm run dev` installs what's missing and opens the browser on the dashboard. Ctrl+C stops both servers and frees the ports | RUN-1 | 1 |
| H-2 | The same on a Mac or Linux computer, when one is available | RUN-1 | 1 |
| H-3 | Changes are still there after stopping and starting the app. `npm run seed` brings back the sample data and leaves the old data in `data/accountable.backup.db` | RUN-3, RUN-4 | 2 |
| H-4 | With the network off, the app works and the fonts look right | RUN-5 | 1 |
| H-5 | The dashboard and pipeline at 1440 × 900 match the mockup 4 screenshots, and every other screen looks sharp and on brand | Spec section 5 | 7 |
| H-6 | Every section works in the latest Edge, and at 1024 px wide | A11Y-7 | 8 |
| H-7 | A screen reader (Narrator) follows a keyboard move on the board | PIPE-6 | 8 |
| H-8 | The backend listens on `127.0.0.1:8000` only | RUN-6 | 1 |
| H-9 | Every section and every action is used the way a salesperson would, and the browser's console stays clean | FMT-4 | 9 |

### Success criteria and their proof

| Criterion in `docs/intent.md` | Tests | Checks by hand |
|---|---|---|
| 1. One command, dashboard, sample data | E-1, E-2, E-3, E-42, B-39, B-42, B-46, B-48, B-49, F-22, F-24 | H-1, H-2, H-4 |
| 2. Add, find, sort, edit, delete; kept; reset | E-4, E-5, E-6, E-9, E-10, E-12, E-38, E-40, E-41, B-3, B-18 to B-24, B-43, B-47, B-48, F-7, F-12 to F-14, F-18, F-23, F-25 | H-3 |
| 3. Filters and linked records | E-6, E-8, E-11, F-19 | |
| 4. Pipeline moves, rules, totals, late deals | E-7, E-16, E-18 to E-27, E-39, E-43, B-4 to B-17, B-45, F-9 to F-11, F-19, F-21 | |
| 5. Activities, follow-ups, timelines | E-13 to E-17, E-31, B-25 to B-29, B-36, B-44, F-20 | |
| 6. Dashboard figures and date range | E-28 to E-33, B-30 to B-38, F-8, F-16, F-17, F-26 | |
| 7. Sharp, on brand, stunning dashboard | E-34 | H-5 |
| 8. AA contrast, keyboard, Chrome and Edge | E-26, E-27, E-33 to E-37, E-43, F-6, F-21 | H-6, H-7 |
| 9. Used end to end, no console errors | Every E test, through the console guard | H-9 |

### Every spec ID, its phases and its proof

Every requirement ID in `docs/spec.md`, the phases that build it and the tests that prove it. A requirement with a backend part and a screen part lists both phases. Each test's own row names the same spec IDs, so the two directions agree. A requirement with no end-to-end test is proved by its unit tests or by a check by hand. Three are proved by how the tests run rather than by one test:

- **RUN-1:** every end-to-end test starts the app through `scripts/dev.mjs`.
- **RUN-5:** every end-to-end test fails on a request that leaves the computer.
- **RUN-7:** `npm test` runs every suite.

Every phase runs a test of each requirement it builds, apart from these exceptions:

- RUN-1, RUN-5 and RUN-7, proved as above;
- RUN-6, which phase 2 left to a check by hand, and B-49 and E-42 test since the Test stage;
- FMT-4's wording rule, which is read by eye.

| Spec ID | Built in phase | Unit tests | End-to-end tests | Checks by hand |
|---|---|---|---|---|
| RUN-1 | 2 | — | Every E test, which starts the app through `dev.mjs` | H-1, H-2 |
| RUN-2 | 1 | B-42, B-46, B-48 | E-1 | — |
| RUN-3 | 1 | B-43, B-48 | E-38 | H-3 |
| RUN-4 | 1 | B-3, B-47 | E-5, E-21 | H-3 |
| RUN-5 | 2 | — | Every E test, through the request guard | H-4 |
| RUN-6 | 2 | B-49 | E-42 | H-8 |
| RUN-7 | 1, 2 | — | `npm test` runs every suite | — |
| TBL-1 | 2 | F-12 | E-4 | — |
| TBL-2 | 2 | F-13 | E-4, E-6 | — |
| TBL-3 | 2 | — | E-4, E-6, E-9 | — |
| TBL-4 | 2, 3 | — | E-4, E-9, E-11 | — |
| TBL-5 | 2 | F-14 | — | — |
| TBL-6 | 2 | — | E-5 | — |
| TBL-7 | 2 | F-14 | E-10 | — |
| DEL-1 | 1, 2, 3 | B-24, F-7, F-23 | E-4, E-9, E-15, E-35 | — |
| DEL-2 | 1, 2 | B-1 | E-4 | — |
| DEL-3 | 1, 2 | B-23 | E-6 | — |
| DEL-4 | 1, 2 | B-23 | E-9 | — |
| DEL-5 | 3 | — | E-12 | — |
| ORG-1 | 1, 2 | B-19 | E-4, E-40 | — |
| ORG-2 | 1, 2 | B-21 | E-4 | — |
| ORG-3 | 3 | F-19 | E-11 | — |
| ORG-4 | 1, 2 | B-20, F-25 | E-40 | — |
| CON-1 | 1, 2 | B-19 | E-6 | — |
| CON-2 | 1, 2 | B-21, F-5, F-12 | E-6 | — |
| CON-3 | 2 | — | E-6 | — |
| CON-4 | 3 | F-19 | E-11 | — |
| CON-5 | 1, 2 | B-19, F-18 | — | — |
| DEAL-1 | 1, 2 | B-19 | E-9, E-41 | — |
| DEAL-2 | 2 | — | E-7 | — |
| DEAL-3 | 2 | — | E-8 | — |
| DEAL-4 | 1, 2, 4 | B-22 | E-7, E-24 | — |
| DEAL-5 | 3 | — | E-11, E-16, E-43 | — |
| DEAL-6 | 2 | F-15 | E-9 | — |
| DEAL-7 | 1, 2, 3, 4 | B-8, B-16, F-15, F-19 | E-16, E-22, E-27 | — |
| DEAL-8 | 3, 4 | F-19 | E-16, E-20, E-27 | — |
| RULE-1 | 1 | B-4, B-14, F-6, F-9 | E-18 | — |
| RULE-2 | 1 | B-5, B-14 | E-9 | — |
| RULE-3 | 1 | B-6, B-14 | E-16 | — |
| RULE-4 | 1 | B-7, B-8, B-14, F-9 | E-20 | — |
| RULE-5 | 1, 3 | B-9, B-14, B-16, B-40, B-45 | E-9, E-16, E-20 | — |
| RULE-6 | 1, 4 | B-10, F-10 | E-19 | — |
| RULE-7 | 1 | B-11, B-40 | E-29 | — |
| RULE-8 | 1 | B-12, F-9 | E-21, E-23 | — |
| PIPE-1 | 4 | — | E-1, E-39 | — |
| PIPE-2 | 1, 4 | B-13, B-14, B-15 | E-18, E-21, E-25 | — |
| PIPE-3 | 4 | F-10 | E-19 | — |
| PIPE-4 | 4 | — | E-23 | — |
| PIPE-5 | 4 | — | E-24, E-27, E-43 | — |
| PIPE-6 | 4 | F-11, F-21 | E-26, E-27 | H-7 |
| PIPE-7 | 4 | F-9 | E-25 | — |
| ACT-1 | 1, 3 | B-19, F-20 | E-13 | — |
| ACT-2 | 1, 3 | B-18, F-20 | E-15 | — |
| ACT-3 | 1, 3 | B-25 | E-17, E-31 | — |
| ACT-4 | 1, 3 | B-36, B-44 | E-17 | — |
| ACT-5 | 1, 3 | B-26, B-27, B-28, B-29 | E-13, E-14 | — |
| DASH-1 | 2, 5 | — | E-1 | — |
| DASH-2 | 1, 5 | B-30, B-38, F-8 | E-28, E-30 | — |
| DASH-3 | 1, 5 | B-31, B-32, F-17 | E-28, E-29 | — |
| DASH-4 | 1, 5 | B-34 | E-32 | — |
| DASH-5 | 1, 5 | B-33, F-26 | E-28 | — |
| DASH-6 | 1, 5 | B-35, F-16 | E-29, E-30 | — |
| DASH-7 | 1, 5 | B-36, F-3 | E-31 | — |
| DASH-8 | 1, 5 | B-37 | E-32 | — |
| DASH-9 | 5 | — | E-29, E-31 | — |
| SAMPLE-1 | 1 | B-39 | E-1 | — |
| SAMPLE-2 | 1 | B-39 | E-1, E-7 | — |
| SAMPLE-3 | 1 | B-40 | E-1 | — |
| SAMPLE-4 | 1 | B-41 | — | — |
| FMT-1 | 2, 3, 5 | F-2, F-3, F-8 | E-41 | — |
| FMT-2 | 2, 5 | F-1 | — | — |
| FMT-3 | 2, 3 | B-46, F-2, F-20 | — | — |
| FMT-4 | 2, 3, 4 | B-45, F-19 | E-9, E-12, E-16, E-25, for particular messages | H-9, for the wording rule |
| FMT-5 | 2, 3 | F-4, F-15, F-18, F-20 | — | — |
| A11Y-1 | 2, 3, 4, 5 | F-6 | E-34 | — |
| A11Y-2 | 2, 3, 4, 5 | — | E-26, E-31, E-33, E-35 | — |
| A11Y-3 | 2, 3, 4 | — | E-27, E-35 | — |
| A11Y-4 | 2 | F-13 | E-2, E-34 | — |
| A11Y-5 | 5 | F-16 | E-28, E-33 | — |
| A11Y-6 | 2, 4, 5 | — | E-37 | — |
| A11Y-7 | 2, 3, 4, 5 | — | E-36 | H-6 |
