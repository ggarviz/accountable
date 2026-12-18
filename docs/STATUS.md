# Status

## How to run

1. **Install the tools,** once:
   - Node 24 or later, from nodejs.org.
   - uv, which installs Python 3.12 and the Python packages:
     - Windows (PowerShell): `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`
     - Mac and Linux: `curl -LsSf https://astral.sh/uv/install.sh | sh`
   - Google Chrome, for the end-to-end tests.
2. **Start the app,** from the repo root: `npm run dev`.
   - It installs any missing packages, starts the backend and the frontend, and opens the browser at http://localhost:5173.
   - The first start creates `data/accountable.db` and fills it with the sample data.
   - Ctrl+C stops it.
   - If port 5173 or 8000 is taken, set `ACCOUNTABLE_WEB_PORT` or `ACCOUNTABLE_API_PORT` to a free one.
3. **Reset to the sample data:** `npm run seed`. It first copies the database to `data/accountable.backup.db`, replacing any earlier copy, and prints where the copy is.
4. **Run the tests:** `npm test`. It takes about ten minutes. It runs every suite, also after one fails, ends with a table of their exit codes, and fails if any test failed.
   - It runs the backend tests (pytest), the frontend tests (Vitest) and the end-to-end tests (Playwright, in Chrome). Each also runs alone: `npm run test:backend`, `npm run test:frontend` and `npm run test:e2e`.
   - The tests have databases and ports of their own, so they never touch your data and can run while the app is open.
   - On a computer where `npm run dev` has never run, run `npm install` first.
   - The end-to-end tests need about 1.5 GB of free memory. When the computer runs out, Chrome crashes and tests fail with "Target crashed", "browser has been closed" or `ERR_INSUFFICIENT_RESOURCES`. Close some programs and run them again.

## Done

- **Plan (2026-12-15):** `docs/intent.md` updated with the answers from the intent interview: stage probabilities, Won and Lost on the board, close dates and contact status on winning, the deals filter, what deleting does to linked records, linked timelines, the dashboard's date range and follow-up window, language and formats, accessibility and browsers.
- **Design, spec (2026-12-15):** `docs/spec.md` written: requirements with IDs, data model, architecture and libraries, API, pages, and the visual design from the brand skill (colors measured for WCAG AA, type, layout, components, charts, keyboard use). Reviewed with the student in a 15-question review; the answers are in its Decisions section. They cover the stage colors (open stages in blue, Won in green, Lost in red), first and last names, asking for a new close date when a deal reopens, opening the browser on start, a won and lost bar chart, and tables with 50 rows a page.

- **Design, mockups (2026-12-15):** three mockups of the dashboard and the pipeline in `docs/mockups/`, each an HTML file with a screenshot of both screens beside it: `mockup-1-sidebar` (the spec's layout, Midnight sidebar), `mockup-2-topbar` (top navigation, revenue hero with both monthly charts on one month axis), `mockup-3-dark-band` (icon rail, figures on a Midnight band, compact board showing a keyboard move). They share their sample data in `docs/mockups/shared/mock-data.js`. At the student's request, a fourth, `mockup-4-combined`, joins mockup 2's dashboard, reworked to be livelier (revenue on a Midnight hero, open stages as colored blocks, the funnel as a ribbon, date chips on follow-ups), with mockup 3's pipeline and solid colored column headers.
- **Design, chosen mockup (2026-12-15):** the student chose `mockup-4-combined`. `docs/spec.md` records it as Decision 16. Section 5 now describes its look: the top bar, the revenue panel on Midnight, the stage blocks, the ribbon funnel, the follow-up date chips and the pipeline's colored column headers. DASH-3 gains average deal won and best month, and DASH-4 gains each open stage's figures.
- **Build, plan (2026-12-15):** `docs/plan.md` written. It lists the files that change and orders the build in five phases, each one session: 1 the backend, 2 the app shell and the three tables, 3 record pages and timelines, 4 the pipeline, 5 the dashboard and the finish. It also lists the risks, and the proof: 43 backend tests, 18 frontend tests, 40 end-to-end tests and 9 checks by hand. Its last table traces every one of the spec's 80 requirement IDs to the phases that build it and the tests that prove it, and every test row names the same IDs. After a review of the plan, the code is grouped by business area. The backend has its shared parts at the top and the sales CRM in `backend/crm/`, and the frontend has shared `lib/` and `components/` and one folder per area in `features/`. The spec records this in 4.1 and Decision 18. The same decision defers database migrations until the first change to a table after real data exists. A 12-question review with the student confirmed the plan's choices. It added two changes to the spec, recorded as Decision 17: `npm run seed` keeps a backup copy, and follow-up labels start with a capital letter.

- **Build, phase 1: the backend (2026-12-15).** A FastAPI app on SQLite, with:
  - the five tables of spec 3;
  - the deal rules RULE-1 to RULE-8, all in `backend/crm/deal_rules.py`;
  - the API of spec 4.3: organizations, contacts and deals with their delete-impact counts and timelines, moving a deal on the board, activities and follow-ups, and the dashboard's figures;
  - the sample data: 12 organizations, 40 contacts, 48 deals and 156 activities, with dates counted from today. The dashboard's figures match the mockup's: $679,750 won over the last 12 months, a 69% win rate, $770,000 open and $330,300 expected;
  - `npm run seed`, and filling a new database on start-up.

  The project files are new: `pyproject.toml`, `uv.lock`, `.python-version` and the root `package.json`. The 43 backend tests, B-1 to B-43, are in 133 pytest cases, and all pass. Building it added `backend/api.py`, the parts every area's routes share, and turned off FastAPI's `/docs` page, which loads its scripts from the internet (RUN-5). The spec records both as Decision 19, and `docs/plan.md` lists them with the other points phase 1 settled.

- **Build, phase 2: the app shell and the three tables (2026-12-16).** The frontend, in React and TypeScript with the brand's look, with:
  - `npm run dev`, which starts everything and opens the browser;
  - the top bar, a title for every page, "Page not found", and a banner when the server can't be reached;
  - the Organizations, Contacts and Deals tables, with search, filters with counts, sorting and pages of 50, all kept in the page address;
  - forms to add and edit each kind of record, and a delete dialog that says what will happen to the linked records.

  The dashboard page showed only its title until phase 5.

  `npm test` now runs three suites, and all pass: the 133 backend cases, 89 Vitest cases (F-1 to F-7, F-12 to F-15 and F-18) and 24 Playwright tests (E-2 to E-10 and E-40, and the phase 2 parts of E-1 and E-34 to E-37). `npm run dev` was also started on Windows in a window of its own: Chrome opened on the app, and Ctrl+C stopped both servers. This phase also fixed `npm test` on computers where pytest can't open the system's temp folder, such as the student's. `docs/plan.md` lists the other points phase 2 settled.

  The student then settled three points, recorded in the spec as Decision 20: hovered table rows use the page background, where links and late dates meet AA contrast; the search leaves out stages and statuses; and the browser's own date box stays.

- **Build, phase 3: record pages, activities and timelines (2026-12-16).** Each organization, contact and deal now has a page of its own, which its name links to everywhere, with:
  - its details and linked records on the left, its timeline on the right, and Edit and Delete at the top;
  - on contacts and deals, a form to log a note, call or email, with an optional follow-up date. Activities can be edited and deleted, and a follow-up has a Done checkbox and an Overdue marker;
  - on deals, the expected revenue and a stage bar that moves the deal in one click. Moving to Won or Lost asks first (DEAL-8), and reopening a deal asks for a new close date. The message after a win, from the stage bar or the deal form, names the contact who became a customer;
  - a page that says so when a record doesn't exist.

  `npm test` passes: 139 backend cases, 103 Vitest cases and 44 Playwright tests. They add E-11 to E-17, B-44, B-45, F-19, F-20 and the phase 3 parts of F-7 and E-34 to E-36. The record pages were also checked by eye at 1440 and 1024 pixels wide, with ordinary and very long text.

  It also fixed a bug from phase 2: typing a year of five digits in a date box crashed the page (E-41). `docs/plan.md` lists that and the other points phase 3 settled.

  The student then settled three points, the first two recorded in the spec as Decision 21: moving a deal to Won or Lost asks first, on the pipeline too; the deal form's message names a new customer; and Log activity stays white.

- **Build, phase 4: the pipeline (2026-12-16).** The board has a column for each of the six stages, with every deal as a card, and:
  - the totals of the open deals at the top, and each column's count, value, expected revenue and share in its header. They change as soon as a card drops;
  - cards that move with the mouse, or with the keyboard alone (Space, the arrow keys, Space to drop, Escape to cancel), with the keys shown at the bottom of the screen and every step announced to screen readers;
  - the same questions as the stage bar before a deal closes or reopens, and a card that goes back with a message when its move can't be saved;
  - "Add deal" in each column, "12 days late" on late cards, and a click or Enter to open a deal.

  `npm test` passes: 139 backend cases, 122 Vitest cases and 64 Playwright tests. They add F-9 to F-11, F-21, E-18 to E-27, E-39 and the phase 4 parts of E-1, E-34, E-36 and E-37. The board was also compared by eye with the mockup's screenshot at 1440 × 900, and checked at 1024 pixels wide, with very long text and with 250 more deals. With those, the board pauses for a moment when a card enters another column.

  The keyboard moves were tried in Chrome by a script. A person, and a screen reader (H-7), haven't tried them yet. `docs/plan.md` lists the points phase 4 settled.

- **Build, phase 5: the dashboard, and the finish (2026-12-16).** The dashboard is the landing page, with:
  - a date range (last 12 months, this year, last year, or from one month to another), kept in the page address;
  - on Midnight, the revenue won, the win rate, the average deal won and the best month, beside two monthly charts on one month axis;
  - the open pipeline today, with a block per stage, and the funnel as a ribbon drawn from live data;
  - the follow-ups, overdue ones first, which leave the list when they're ticked Done, and the ten latest activities and stage changes.

  Every chart can be used with the keyboard and has a hidden table of its figures.

  `npm test` passes: 139 backend cases, 132 Vitest cases and 75 Playwright tests. They add F-8, F-16, F-17, E-28 to E-33, E-38 and the phase 5 parts of E-1, E-34, E-36 and E-37. The dashboard was also compared by eye with the mockup's screenshot at 1440 pixels wide, and checked at 1280 and 1024 pixels, empty, loading, failed, and with very large amounts and long text. `docs/plan.md` lists the points phase 5 settled.

**The build is done.** All five phases of `docs/plan.md` are finished.

- **Test, `npm test` (2026-12-16).** `npm test` is in `AGENTS.md`, and runs all three suites even when one fails. A `.only` left in a test now fails its suite. Two things were fixed in the tests, and nothing in the app:
  - The end-to-end tests' backend ran in the computer's time zone and their browser in Los Angeles's. At some hours, midnight to 5 AM in Argentina, the two were on different days and E-13 failed.
  - A test may take 60 seconds, not 30, for when the computer is busy.

  New tests cover what had none: the real clock and database path (B-46), the server's error replies (F-22), a delete or a save that fails (F-23, F-15), pages whose data can't be loaded (F-24), website addresses that aren't websites (F-25), a new follow-up showing on the dashboard with no refresh (E-31), and that other computers can't reach the app (E-42).

  `npm test` passes: 142 backend cases, 152 Vitest cases and 77 Playwright tests.

- **Test, the look (2026-12-16).** The running dashboard and pipeline were compared with the chosen mockup in Playwright, at 1440 pixels wide, on the same day and in the same state. What differed was fixed:
  - **Dashboard:** the date range sits level with the date. The revenue axis ends just above the best month ($120K, not $150K), so the line fills its chart. The charts are as wide as in the mockup, with its dots and tooltips. The overdue pills, links, times and note icon are the mockup's.
  - **Pipeline:** the column headers have their full size at 1440 pixels, where they had the tighter one for narrow windows. The counts on New and Won have the mockup's darker patch.
  - **Record pages:** their timelines share the new icons and times.

  These still differ, on purpose: each month's dot is above its bars (5.6), dates are written in full (FMT-1), "Open value" has its number of deals (DASH-4), the stage blocks are exactly as wide as their share (5.4), the count's patch is lighter or darker on Qualified, Proposal and Lost for contrast (A11Y-1), checkboxes have the app's border (5.2), and gaps of 2 pixels follow the spec's 4-pixel grid (5.3). The sample data's funnel, activities and two older closed deals are its own.

  `npm test` passes: 142 backend cases, 160 Vitest cases and 77 Playwright tests. They add F-26, for the revenue axis.

- **Review of `mvp` against `main` (2026-12-16),** following `docs/REVIEW.md`. It found four issues, which no test covered. Both Important ones could lose data. All four are fixed, each with a test that failed before its fix:
  1. **Important: a save could be reported as successful and then lost** (RUN-4, `backend/api.py`). FastAPI ran the commit after it had sent the reply. When the commit failed, such as with another program holding the database file for more than 5 seconds or with a full disk, the app had already said "Deal saved." **Fixed:** the commit comes before the reply, so a save that fails says so (B-47).
  2. **Important: an interrupted `npm run seed` could destroy the only backup** (RUN-3, `backend/seed.py`). It dropped, made and filled the tables in separate steps, not in the one transaction of risk 13 in `docs/plan.md`. Stopped partway, it left an empty database, and running it again copied that over the backup. While it ran, the open app got empty lists and errors. An interrupted first start had the same cause (RUN-2, `backend/main.py`): the sample data was never added. **Fixed:** the tables and their data are one transaction, in the seed and in the first start. Cut short, either one changes nothing, and the app reads the old data until the new data is complete (B-48).
  3. **Nit: the win rate showed 0%** when every closed deal in the range was lost, where DASH-3 says "None yet" when no deal was won. **Fixed:** it says "None yet", with the number lost under it, as the spec has it. The plan had 0%, and now agrees with the spec (B-32, F-17).
  4. **Nit: the backend answered requests for any host name** (`backend/main.py`), which a malicious website could use to try to reach the data. **Fixed:** it answers only to `127.0.0.1` and `localhost` (B-49).

  The fixes were also tried on real servers with databases of their own: a seed and a first start killed partway, five seeds while the app was in use, and a save while another program held the file.

  Testing again showed that the keyboard tests (E-35) failed now and then, also without these fixes. A button's tooltip is still there for a moment after the keyboard opens a dialog, and it took the Escape meant for the dialog. The tests now wait for it to go (`escapeFrom` in `e2e/fixtures.ts`). The app is unchanged: a person isn't that fast, and a second Escape works.

  `npm test` passes: 152 backend cases, 160 Vitest cases and 77 Playwright tests. They add B-47 to B-49. After the change to the keyboard tests, 50 repeats of them passed, 30 with the fixes and 20 with the old backend, where 4 of 24 had failed before it.

- **Checks by hand, the keyboard (2026-12-17).** The student went through the keyboard tests by hand. Two things came out of it:
  - **Back on the pipeline, the focus was lost** after opening a deal from its card. It now returns to that card, with its ring, also when the deal was opened with the mouse or moved on its own page (PIPE-5, Decision 22 in the spec, E-43). The code is `useReturnToCard` in `DealBoard.tsx`, and `openedCard.ts`.
  - **Nothing on a deal's page said how to go back.** It now starts with a "Back to pipeline" link, the first stop of Tab after opening a deal (DEAL-5, E-43).

  Later the same day, the student confirmed the four points left from this list: winning a deal on the board with the dialog, editing a deal's value from its row, ticking Done on a follow-up, and the skip link. So every keyboard check has been done by a person.

  `npm test` passes: 152 backend cases, 160 Vitest cases and 80 Playwright tests. They add E-43.

- **Second review of `mvp` against `main` (2026-12-17),** following `docs/REVIEW.md`, of the two commits since the first. It found nothing Important and two nits, both fixed:
  1. **Nit: an opened card was kept too long** (PIPE-5, `openedCard.ts`). A click on a card kept its deal until the board's next visit. If the user went from the deal's page to another page, or had opened the deal in another tab with Ctrl+click, the next visit to the pipeline took the focus from the link they had used and put it on that card. **Fixed:** a deal's page keeps its deal only when it's left straight for the pipeline, with Back, "Back to pipeline" or the top bar. The pipeline's page forgets it if it's left before the board shows. The top bar's link now also puts the focus on the card of a deal opened from elsewhere, as "Back to pipeline" already did (Decision 23 in the spec). E-43 has the new cases, and each failed before the fix.
  2. **Nit: the spec didn't say that the backend answers only to `127.0.0.1` and `localhost`** (B-49). **Fixed:** RUN-6 says so.

  `npm test` passes: 152 backend cases, 160 Vitest cases and 80 Playwright tests. The new cases are in E-43's three tests.

- **Checks by hand, H-1 to H-9 (2026-12-17).** The student went through every check by hand in section 4 of `docs/plan.md`, and all passed:
  - **H-1:** on this Windows computer, `npm run dev` opens the dashboard, and Ctrl+C stops both servers and frees their ports.
  - **H-2:** the same on a Mac or Linux computer.
  - **H-3:** a change is still there after a restart. `npm run seed` brings back the sample data and copies the old data to `data/accountable.backup.db`.
  - **H-4:** with the network off, the app works and shows its own fonts.
  - **H-5:** at 1440 × 900, the dashboard and the pipeline match the mockup 4 screenshots, apart from the differences listed above. The other screens look sharp and on brand.
  - **H-6:** every section works in Edge, also at 1024 pixels wide.
  - **H-7:** Narrator says each step of a keyboard move on the board: picked up, over, dropped and cancelled.
  - **H-8:** the backend listens on `127.0.0.1:8000` only, and a phone on the same Wi-Fi can't reach it.
  - **H-9:** used as a salesperson would, with new records, an activity and its follow-up, a deal won and reopened, searches, filters and a delete. The browser's console showed no errors or warnings.

## Next

- No test covers `scripts/dev.mjs` refusing `--fresh` on the real database, because a test that failed would delete it.
