# Status

## How to install and run

So far there is only the backend. Phase 2 adds the frontend and `npm run dev`.

1. **Install the tools:**
   - Node 24 or later, from nodejs.org.
   - uv, which installs Python 3.12 and the Python packages:
     - Windows (PowerShell): `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`
     - Mac and Linux: `curl -LsSf https://astral.sh/uv/install.sh | sh`
2. **Install the packages,** from the repo root: `uv sync`, then `npm install`.
3. **Run the backend:** `uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000`.
   - The first start creates `data/accountable.db` and fills it with the sample data.
   - Check it at http://127.0.0.1:8000/api/health.
4. **Reset to the sample data:** `npm run seed`. It first copies the database to `data/accountable.backup.db`, replacing any earlier copy, and prints where the copy is.
5. **Run the tests:** `npm test`. For now it runs the backend tests with pytest, on a database of their own.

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

## Not started

- Phase 2 of `docs/plan.md`: the app shell and the three tables. There is no frontend yet.
