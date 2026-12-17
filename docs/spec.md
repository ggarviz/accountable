# Spec: the Accountable MVP

What the MVP does and how it looks, written from `docs/intent.md`, `docs/TECH_STACK.md` and the brand skill (`.claude/skills/brand/SKILL.md`). Where this spec and the intent disagree, the intent wins and this spec gets fixed. Where design guidance and the brand disagree, the brand wins.

## Decisions

These are the concerns from the first draft and the other choices settled in the review on 2026-12-15:

1. **Fonts:** Instrument Sans, Instrument Serif and JetBrains Mono come bundled with the app through Fontsource, so they work with no internet connection.
2. **Colors and contrast:** the light brand colors fail AA as text on light backgrounds, and white text on Cerulean or Raspberry falls short as well. Each brand color gets a darker ink shade for text, links and fills behind white text. The brand colors themselves stay for fills behind Midnight text, dots and charts (5.2). Chart marks fall below the 3:1 contrast WCAG asks of graphics, so every chart figure is also available as text.
3. **Stage colors:** the open stages are a Cerulean scale, from light (New) to dark (Negotiation). Won is Sea Green and Lost is Raspberry. This departs from the brand's order for things side by side, on purpose: blue shows progress, and green and red show the outcome. Late deals and overdue follow-ups also use Raspberry, always with the word "Late" or "Overdue".
4. **Contact status colors:** Lead is Marigold, Qualified is Coral and Customer is Sea Green, so Customer matches Won.
5. **Funnel:** it shows the deals created in the chosen date range and how far each one got (DASH-6).
6. **Date range:** the results follow it: revenue won, win rate, the monthly charts and the funnel. The figures for today don't: open pipeline, expected revenue, follow-ups and recent activity.
7. **Reopening a deal:** moving a Won or Lost deal back to an open stage asks for a new expected close date, 30 days from today by default (DEAL-7).
8. **Starting the app:** Node.js 24 or later and uv are installed once, and `docs/STATUS.md` explains how. After that, `npm run dev` installs the rest, starts the app and opens the browser on the dashboard.
9. **Contact names:** separate First name and Last name fields.
10. **Deals table:** it opens on Open deals, earliest close date first.
11. **Bar chart:** deals won and lost per month, side by side.
12. **Deal page:** a stage bar moves the deal in one click. Moving to Won or Lost asks first (Decision 21).
13. **Long tables:** pages of 50 rows.
14. **Sample data:** medium size (SAMPLE-1).
15. **New deals on the board:** they go at the top of their column.
16. **The look (chosen 2026-12-15):** mockup 4, `docs/mockups/mockup-4-combined.html`, with its screenshots beside it. It combines two of the first three mockups, with changes the student asked for:
    - **Dashboard from mockup 2:** the top navigation, and the revenue panel with both monthly charts on one month axis. The student found that dashboard dull, so mockup 4 makes it livelier. Revenue sits on a Midnight panel, the open stages are colored blocks, the funnel is a ribbon, follow-ups have date chips and activities have colored icons.
    - **Pipeline from mockup 3:** the tinted columns, the compact cards and the visible keyboard move. The student wanted the column headers to stand out more, so each column now starts with a solid header in its stage color.
    - **Section 5:** it describes this look. Mockups 1 to 3 stay in `docs/mockups/` for reference only.
17. **From the plan review (2026-12-15):** `npm run seed` keeps a copy of the data it replaces (RUN-3), and the labels for how far off a follow-up is start with a capital letter, as in the mockup (DASH-7).
18. **Code layout (review of the plan, 2026-12-15):** code is grouped by business area, with shared code that knows nothing about the CRM (4.1), so that new areas of the Business OS can be added beside it. The MVP has no database migrations; the first change to a table after real data exists adds one (3).
19. **From building phase 1 (2026-12-15):** what every area's routes share lives in `backend/api.py`, beside the other shared modules (4.1): a database connection per request, the 404 and 422 replies, and the text fields. FastAPI's `/docs` and `/redoc` pages are turned off, because they load their scripts from the internet (RUN-5).
20. **From building phase 2 (2026-12-16):** hovered table rows use the page background in place of Lane, because links and late dates on Lane fall below AA contrast (5.2, A11Y-1). The student also confirmed two choices: the tables' search leaves out stages and statuses, which have their filters (TBL-1), and dates are typed in the browser's own date box, with the date in the app's format below it (FMT-1).
21. **From building phase 3 (2026-12-16):** moving a deal to Won or Lost, with the stage bar or on the pipeline, asks for confirmation first (DEAL-8). A slip would otherwise lose the deal's close date and make its main contact a customer. The deal form doesn't ask, because Save already confirms it, and its message names a new customer as a move's does (FMT-4).
22. **From the checks by hand (2026-12-17):** back on the pipeline, the focus returns to the card that was opened (PIPE-5), and a deal's page has a "Back to pipeline" link (DEAL-5). One click still opens a deal. The student considered a click that only gives the focus and a double click that opens, and kept the single click.
23. **From the review of the branch (2026-12-17):** the focus goes to a deal's card only when the pipeline comes straight after the deal's page, however the deal was opened (PIPE-5). Before, a card opened from the board was kept through other pages and took the focus later. RUN-6 now says that the backend answers only to this computer's own names, as it has since the first review.

## 1. Scope

The MVP is a sales CRM for one person on their own computer: a dashboard, organizations, contacts, deals, a pipeline board, activities with follow-ups, and realistic sample data. It runs locally with `npm run dev`, works offline and keeps every change in a local SQLite database.

Not in the MVP: sign-in, accounts or several users; dark mode or a phone layout; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## 2. Requirements

Each requirement has an ID that `docs/plan.md` and the tests can refer to.

### 2.1 Running the app (RUN)

- **RUN-1** `npm run dev`, run from the repo root, starts the backend and the frontend together on Mac, Linux and Windows. It first installs any missing npm and Python packages. When both servers are ready, it prints the address, `http://localhost:5173`, and opens it in the default browser, on the dashboard. Ctrl+C stops both. The tests start the servers without opening a browser.
- **RUN-2** When there is no database yet, the backend creates it at `data/accountable.db` (ignored by git) and fills it with the sample data.
- **RUN-3** `npm run seed` deletes all data and loads the sample data again. Before deleting, it copies the database file beside it, with `.backup` before `.db` (`data/accountable.backup.db`). That copy replaces any earlier one, and the command says where the copy is. After a reset, refreshing the browser shows the sample data.
- **RUN-4** Every change is saved in the database when it's made. It's still there after a browser refresh and after the app restarts.
- **RUN-5** The app makes no requests outside the computer. Fonts, icons and all other assets are bundled.
- **RUN-6** The backend listens on `127.0.0.1` only, so other computers on the network can't reach it. It answers only requests addressed to `127.0.0.1` or `localhost`, so a website that points its own name at this computer can't read the data.
- **RUN-7** `npm test` runs every unit and end-to-end test against a database of its own and fails if any test fails.

### 2.2 Tables (TBL)

These apply to the Organizations, Contacts and Deals tables.

- **TBL-1** A search box filters the rows as you type. The search ignores case and covers the table's text columns.
- **TBL-2** Clicking a column heading sorts by that column; clicking again reverses the order. The heading shows the direction. Each table has a default sort (see its section).
- **TBL-3** A "New organization", "New contact" or "New deal" button opens the form in a dialog.
- **TBL-4** Each row has Edit and Delete buttons. The record's name links to its page.
- **TBL-5** Above the table: the number of rows that match the search and filter, such as "230 contacts". An empty table says what to do ("No deals yet." with a "New deal" button). A search with no results says so: `No deals match "acme".`
- **TBL-6** Search text, filter, sort and page are kept in the page address, so a refresh or the Back button keeps them.
- **TBL-7** Tables show 50 rows a page, with Previous and Next buttons and the rows shown, such as "1–50 of 230". Search, filter and sort apply to every row, not only the page shown. Changing the search or the filter goes back to the first page.

### 2.3 Deleting (DEL)

- **DEL-1** Every delete asks first, in a dialog that says exactly what will happen to the linked records, with their numbers. Nothing is deleted until the user confirms. The wording:

  | Deleting | Dialog text (sentences with a count of zero are left out) |
  |---|---|
  | Organization | Delete Brightline Logistics? Its 4 contacts and 3 deals will stay, with no organization. This can't be undone. |
  | Contact | Delete Maria Chen? The 2 deals with Maria Chen as main contact will stay, with no main contact. The 5 activities logged on Maria Chen will be deleted. This can't be undone. |
  | Deal | Delete Website redesign? Its 6 activities and its stage history will be deleted. This can't be undone. |
  | Activity | Delete this call? This can't be undone. |

  The confirm button names the action ("Delete organization"). Cancel is the default focus.
- **DEL-2** Deleting an organization deletes nothing else. Its contacts and deals stay, with no organization.
- **DEL-3** Deleting a contact keeps the deals they were the main contact for, with no main contact, and deletes the activities logged on that contact.
- **DEL-4** Deleting a deal deletes its activities and its stage changes.
- **DEL-5** Deleting from a record's own page returns to that section's table. A short message confirms the delete: "Organization deleted."

### 2.4 Organizations (ORG)

- **ORG-1** Fields: Name (required), Website, Industry, Notes. Industry is free text, and the field suggests industries already in use.
- **ORG-2** Table columns: Name, Industry, Website, Contacts (count), Open deals (count), Open value. The default sort is Name A–Z.
- **ORG-3** The organization's page shows its details and notes, a list of its contacts (name, job title, status), a list of its deals (name, stage, value, close date) and its timeline (ACT-5). Each linked record links to its own page.
- **ORG-4** The website shows as a link that opens in a new tab. If the user types a domain with no `https://`, it's added when saved.

### 2.5 Contacts (CON)

- **CON-1** Fields: First name (required), Last name, Email, Phone, Job title, Organization (optional, chosen from a searchable list), Status (Lead, Qualified or Customer; Lead by default).
- **CON-2** Table columns: Name (first and last name together, such as "Maria Chen"), Organization, Job title, Email, Phone, Status. Sorting by Name sorts by last name, then first name; a contact with no last name sorts by first name. The default sort is Name A–Z. Everywhere else a contact appears, it shows the full name, and searching matches either name or both.
- **CON-3** A filter above the table: All, Lead, Qualified, Customer, each with its count. A lead is a contact with the Lead status; there's no separate list of leads.
- **CON-4** The contact's page shows their details, their organization (a link), the deals they're the main contact for, a form to log an activity, and their timeline (ACT-5).
- **CON-5** An email must look like an email address when one is given. Phone is free text.

### 2.6 Deals (DEAL)

- **DEAL-1** Fields: Name (required), Organization (optional), Main contact (optional; the list shows each contact's organization), Stage (New by default), Value in US dollars (required, zero or more, with cents), Probability of close (0–100%), Close date (required; 30 days from today by default).
- **DEAL-2** Table columns: Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date. The default filter is Open and the default sort is Close date, earliest first, so late deals come first.
- **DEAL-3** A filter above the table: All, Open, Won, Lost, then New, Qualified, Proposal, Negotiation. Open means New, Qualified, Proposal or Negotiation.
- **DEAL-4** A deal is late when it's open and its close date is before today. A late deal stands out in the table (a "Late" badge, and the close date in Raspberry ink) and on its pipeline card (5.5).
- **DEAL-5** The deal's page starts with a "Back to pipeline" link, the first control in its content. It shows its details, its expected revenue, links to its organization and main contact, a stage bar to move it to another stage (5.5), a form to log an activity, and its timeline (ACT-5).
- **DEAL-6** In the deal form, choosing a stage fills in that stage's probability, which the user can then change.
- **DEAL-7** Reopening a deal: when a Won or Lost deal is moved to an open stage on the pipeline or with the stage bar, a dialog asks for its new expected close date, with 30 days from today filled in: "Reopen Website redesign. When do you expect it to close?", with the buttons Cancel and "Move to Proposal". Cancel leaves the deal where it was. In the deal form, changing the stage from Won or Lost to an open stage fills in the close date with 30 days from today, which the user can change.
- **DEAL-8** Closing a deal: when a deal is moved to Won or Lost on the pipeline or with the stage bar, a dialog asks first: "Move Website redesign to Won?", with the buttons Cancel and "Move to Won". It says that the close date will be today and, when the move would make the main contact a customer, names them: "Its close date will be today, and Maria Chen will become a customer." Cancel leaves the deal where it was. The deal form doesn't ask.

### 2.7 Deal rules (RULE)

These apply however a deal changes: from the form, the pipeline or the stage bar.

- **RULE-1** Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A new deal takes its stage's probability unless one is given.
- **RULE-2** When a deal's stage changes, it takes the new stage's probability, unless the same save also sets a probability. A probability set by hand stays until the stage changes again.
- **RULE-3** Each change of stage adds a stage change to the deal's timeline, such as "Moved from Proposal to Negotiation", with the time it happened. These entries can't be edited or deleted on their own.
- **RULE-4** When a deal moves to Won or Lost, its close date becomes today. It can be corrected afterwards. When a Won or Lost deal moves back to an open stage, its close date becomes the expected close date given with the move (DEAL-7), or 30 days from today if none is given.
- **RULE-5** When a deal becomes Won, or a Won deal gets a new main contact, that main contact becomes a customer. Nothing ever moves a contact's status back by itself.
- **RULE-6** Expected revenue is the value times the probability of close, rounded to the cent.
- **RULE-7** Each deal records the furthest stage it has reached, in the order New, Qualified, Proposal, Negotiation, Won. Moving back or to Lost doesn't lower it. The funnel uses it (DASH-6).
- **RULE-8** Each deal has a place in its pipeline column. A new deal, or one whose stage changes outside the pipeline, goes to the top of its column.

### 2.8 Pipeline (PIPE)

- **PIPE-1** One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Every deal is on the board.
- **PIPE-2** Dragging a card to another column changes its stage (RULE-1 to RULE-5). Dragging within a column changes its place. A card can be dropped anywhere in a column and stays where it was dropped, also after a refresh. Dropping a Won or Lost deal in an open column first asks for its new close date (DEAL-7), and dropping a deal from another column in Won or Lost first asks for confirmation (DEAL-8).
- **PIPE-3** The board's header shows the total value, the expected revenue and the number of the deals still open. Each column's header shows its number of deals, its total value and its expected revenue. All of these change as soon as a card is dropped, before the server replies, or once the dialog is confirmed when the drop opens one (DEAL-7, DEAL-8).
- **PIPE-4** Each column has an "Add deal" button that opens the deal form with that column's stage already chosen.
- **PIPE-5** Clicking a card, or pressing Enter on it, opens the deal's page. Back on the pipeline straight from a deal's page, with the browser's Back, the page's "Back to pipeline" link (DEAL-5) or the top bar, the focus is on that deal's card. From any other page, the focus isn't moved.
- **PIPE-6** Moving a card works with the keyboard alone (5.7). A screen reader hears where the card is picked up, where it is while it moves, and where it's dropped.
- **PIPE-7** If saving a move fails, the card goes back to where it was and a message says "Couldn't move the deal. Try again."

### 2.9 Activities and timelines (ACT)

- **ACT-1** From a contact's or deal's page, the user can log an activity: Type (Note, Call or Email; Note by default), Description (required), When (date and time; now by default), and an optional Follow-up date. The activity relates to that contact or that deal.
- **ACT-2** Activities can be edited (in a dialog with the same fields) and deleted (DEL-1).
- **ACT-3** An activity with a follow-up date is a follow-up. It has a Done checkbox in every timeline it appears in and on the dashboard, and it shows on the dashboard until it's done. Unticking Done brings it back.
- **ACT-4** A follow-up is overdue when it's not done and its date is before today.
- **ACT-5** Timelines list entries newest first:
  - A deal's timeline: the activities logged on the deal, and its stage changes.
  - A contact's timeline: the activities logged on the contact, and the activities logged on the deals they are currently the main contact for.
  - An organization's timeline: everything in the timelines of its contacts and its deals, with each entry shown once.
  - When an entry belongs to another record than the page it's on, it names that record with a link ("on Website redesign", "with Maria Chen").

### 2.10 Dashboard (DASH)

- **DASH-1** The dashboard is the landing page, at `/`.
- **DASH-2** A date range control at the top: Last 12 months (the default: the current month and the 11 before it), This year, Last year, or Custom (from one month to another). The chosen range is kept in the page address.
- **DASH-3** Figures for the chosen range: revenue won and number of deals won, and win rate (deals won divided by deals won plus deals lost). Also the average deal won (revenue won divided by deals won) and the best month (the month with the most revenue won, and that revenue; on a tie, the latest of those months). A deal counts in the month of its close date. When no deal was won in the range, these figures show "None yet" instead of a number.
- **DASH-4** Figures for today: open pipeline (total value of open deals, and how many) and expected revenue (the sum of each open deal's expected revenue). Each open stage also shows its number of deals, its value, its expected revenue and its share of the open value.
- **DASH-5** A line chart of revenue won per month, and a bar chart of the number of deals won and the number lost per month, side by side, over the chosen range. A deal counts in the month of its close date. Months with nothing show zero.
- **DASH-6** The funnel, the dashboard's view of the pipeline: for the deals created in the chosen range, one bar per stage from New to Won with the number and total value of the deals that reached at least that stage (RULE-7), and the share (by number of deals) that went on from the stage before.
- **DASH-7** Follow-ups: every follow-up that is not done and is overdue or due in the next 14 days, overdue first, then by date. Each shows its description, the contact or deal it relates to (a link), its date, and how far off it is ("Today", "In 3 days", "5 days overdue"). Ticking Done removes it from the list.
- **DASH-8** Recent activity: the 10 most recent activities and stage changes across all records, up to now, each with a link to its record.
- **DASH-9** Every figure matches the data. A deal marked won, a new follow-up or a follow-up marked done shows on the dashboard the next time it's opened, with no refresh needed.

### 2.11 Sample data (SAMPLE)

- **SAMPLE-1** The sample data is fictional and realistic: about 12 organizations across different industries, about 40 contacts at every status (a few with no organization), about 45 deals and about 150 activities.
- **SAMPLE-2** Deals: about 20 open across the four open stages, most expected to close in the next four months and 3 or 4 late; about 18 won, spread over the past 12 months so every month on the charts has data; about 8 lost. Values from $2,000 to $120,000. A few deals have no organization or no main contact.
- **SAMPLE-3** Activities: notes, calls and emails across the past months, and stage changes that match each deal's history. Follow-ups: about 4 overdue, about 6 due in the next 14 days, some later, and some done.
- **SAMPLE-4** Dates are set relative to the day the data is loaded, so the data looks current after every reset. The same data loads every time, shifted to that day.

### 2.12 Formats and wording (FMT)

- **FMT-1** The interface is in US English. Dates look like "Dec 15, 2026", and dates with a time like "Dec 15, 2026, 2:30 PM". Months on charts look like "Mar 2026", or "Mar" on the axis.
- **FMT-2** Amounts always show their currency: "$1,234.56". Chart axis labels may shorten them to "$40K"; tooltips show the full amount. Probabilities look like "50%".
- **FMT-3** Times are the computer's local time. "Today" is the computer's local date.
- **FMT-4** Labels are short and plain, with no jargon and no exclamation marks. Messages after an action are one short sentence: "Deal saved." "Website redesign won." When a contact becomes a customer, a second one names them: "Maria Chen is now a customer." This applies to a move and to the deal form.
- **FMT-5** Form errors show under their field in plain words: "Enter a name." "Enter an amount of zero or more." "Enter an email address like name@example.com."

### 2.13 Accessibility and browsers (A11Y)

- **A11Y-1** All text meets WCAG AA contrast: 4.5:1, or 3:1 for large text. The colors in 5.2 are chosen and measured for this.
- **A11Y-2** Everything can be done with the keyboard alone, including moving a deal on the pipeline. Every control can be reached with Tab, in a sensible order, and shows a clear focus ring.
- **A11Y-3** Dialogs keep focus inside, close with Escape, and return focus to where it was.
- **A11Y-4** A "Skip to content" link comes first on every page. Each page has one main heading. Icon buttons have names ("Edit Acme Corp"). Sortable headings announce their sort.
- **A11Y-5** Each chart has a heading and a hidden table of its figures for screen readers. Its points or bars can be reached with the keyboard, which shows their tooltips.
- **A11Y-6** Animations are short, and they are turned off when the computer asks for reduced motion.
- **A11Y-7** Everything works in the latest Chrome and Edge, on screens 1280 pixels wide and up, and still works down to 1024.

## 3. Data model

SQLite through SQLAlchemy Core. Foreign keys are declared and enforced (`PRAGMA foreign_keys = ON` on every connection). Each table has `id` (integer primary key), `created_at` and `updated_at`. Date and time values are stored in ISO 8601: dates as `YYYY-MM-DD`, times in UTC.

**organizations**

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| website | text | optional |
| industry | text | optional |
| notes | text | optional |

**contacts**

| Column | Type | Rules |
|---|---|---|
| first_name | text | required |
| last_name | text | optional |
| email | text | optional |
| phone | text | optional |
| job_title | text | optional |
| organization_id | integer | optional; set to empty when the organization is deleted |
| status | text | `lead`, `qualified` or `customer`; default `lead` |

**deals**

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| organization_id | integer | optional; set to empty when the organization is deleted |
| main_contact_id | integer | optional; set to empty when the contact is deleted |
| stage | text | `new`, `qualified`, `proposal`, `negotiation`, `won` or `lost` |
| value_cents | integer | zero or more; US dollars in cents, to avoid rounding errors |
| probability | integer | 0 to 100 |
| close_date | date | required; expected while open, actual once Won or Lost |
| position | integer | the deal's place in its stage's column, 0 at the top |
| furthest_stage | text | the furthest of New to Won the deal has reached (RULE-7) |

**activities**

| Column | Type | Rules |
|---|---|---|
| type | text | `note`, `call` or `email` |
| contact_id | integer | deleted with the contact |
| deal_id | integer | deleted with the deal |
| description | text | required |
| occurred_at | datetime | required |
| follow_up_date | date | optional |
| follow_up_done | boolean | default false |

Exactly one of `contact_id` and `deal_id` is set.

**stage_changes**

| Column | Type | Rules |
|---|---|---|
| deal_id | integer | deleted with the deal |
| from_stage | text | a stage |
| to_stage | text | a stage |
| changed_at | datetime | required |

Worked out when read, never stored: expected revenue, late, overdue, and the counts and totals in the tables, the board and the dashboard.

The backend creates the tables when the database is new. The MVP has no migrations. The first change to a table after real data exists adds a migration tool (Alembic, which works with SQLAlchemy Core), with a first migration that matches these tables.

## 4. Architecture

### 4.1 Layout

```
package.json        npm scripts and the frontend workspace
pyproject.toml      Python project, managed by uv (uv.lock beside it)
scripts/dev.mjs     installs what's missing, starts both servers, opens the browser
backend/            FastAPI app: main, settings, database, API helpers and seed, shared by every area
  crm/              the sales CRM: its tables, deal rules, routes, dashboard and sample data
  tests/            pytest tests, mirroring the modules they test
frontend/src/       React + Vite + TypeScript app
  lib/              shared: API calls, query keys, formatting
  components/       shared: page frame, tables, dialogs, fields
  features/         one folder per area of the app, with its Vitest tests
e2e/                Playwright tests
data/               the SQLite database (ignored by git)
```

Code is grouped by business area, not by kind of code:
- **Each area keeps its parts together.** In the backend, an area holds its routes, models and queries in one module per record type. In the frontend, it holds its pages, components and data hooks in one folder.
- **Shared code knows nothing about the CRM.** That's the top of `backend/`, and `lib/` and `components/` in the frontend. An area may use another area's code, but shared code never uses an area's.
- **New areas sit beside the CRM.** As Accountable grows into a Business OS, an area such as invoicing goes beside `crm/` and gets its own folders in `features/`. Nothing else moves.
- **SQLite stays in one module.** Everything specific to SQLite is in `backend/db.py`, so a later move to Postgres touches only that module.

The backend serves a JSON API under `/api` on port 8000. In development Vite serves the frontend on port 5173 and passes `/api` requests to the backend, so the browser only talks to one address.

The rules in 2.3 and 2.7 live in the backend, in one place each, so they behave the same whichever screen triggers them. The backend also works out late, overdue and the dashboard figures, using a single "today". Tests can fix today with the `ACCOUNTABLE_TODAY` setting and point to their own database with `ACCOUNTABLE_DB`.

### 4.2 Libraries

| Need | Library |
|---|---|
| API | FastAPI, Pydantic, Uvicorn |
| Database | SQLAlchemy Core (no raw SQL) |
| Routing | React Router |
| Fetching and caching data, optimistic updates | TanStack Query |
| Tables (sorting, searching) | TanStack Table |
| Charts | Recharts, with its accessibility layer on |
| Drag and drop, with keyboard support | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Accessible dialogs, menus, selects, checkboxes, tooltips | shadcn/ui components, built on Radix UI |
| Searchable lists for picking an organization or contact | cmdk, through shadcn/ui's combobox |
| Styling | Tailwind CSS, with the brand's colors and fonts as theme values |
| Forms and validation | React Hook Form with Zod |
| Date arithmetic | date-fns; formatting with the browser's `Intl` |
| Messages after an action | Sonner |
| Icons | Lucide |
| Fonts, bundled | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| Running both servers | concurrently |
| Tests | pytest, Vitest with Testing Library, Playwright Test |

### 4.3 API

All bodies are JSON. Amounts are in cents (`value_cents`), and the frontend formats them. Invalid input gets a 422 reply listing each field's problem. A missing record gets a 404.

| Method and path | What it does |
|---|---|
| `GET /api/organizations` | All organizations, with contact count, open deal count and open value |
| `POST /api/organizations` | Create |
| `GET /api/organizations/{id}` | One, with its contacts and deals |
| `PATCH /api/organizations/{id}` | Update the fields sent |
| `DELETE /api/organizations/{id}` | Delete (DEL-2) |
| `GET /api/organizations/{id}/delete-impact` | The counts for the delete dialog |
| `GET /api/organizations/{id}/timeline` | Its timeline (ACT-5) |
| `GET`, `POST /api/contacts`; `GET`, `PATCH`, `DELETE /api/contacts/{id}`; `GET /api/contacts/{id}/delete-impact`; `GET /api/contacts/{id}/timeline` | The same for contacts. Each contact includes `name`, the full name worked out from first and last name, and their organization's name. One contact includes their organization and deals. |
| `GET`, `POST /api/deals`; `GET`, `PATCH`, `DELETE /api/deals/{id}`; `GET /api/deals/{id}/delete-impact`; `GET /api/deals/{id}/timeline` | The same for deals. Each deal includes its organization and main contact names, whether that contact is a customer, expected revenue, late flag and position. The replies to `POST` and `PATCH` also name a contact who became a customer (RULE-5). |
| `POST /api/deals/{id}/move` | Body `{stage, index, close_date}`: put the deal at place `index` in the `stage` column and renumber both columns, applying RULE-1 to RULE-5 if the stage changed. `close_date` is only used when a Won or Lost deal reopens (RULE-4). |
| `POST /api/activities` | Create, with `contact_id` or `deal_id` |
| `PATCH /api/activities/{id}` | Update, including `follow_up_done` |
| `DELETE /api/activities/{id}` | Delete |
| `GET /api/dashboard?from=YYYY-MM&to=YYYY-MM` | All the dashboard's figures for that range (Last 12 months when left out) |
| `GET /api/health` | Says the backend is up, for the dev script and the tests |

A timeline entry has `kind` (`activity` or `stage_change`), `id`, `at`, the entry's own fields, and `related` (the record it belongs to: type, id and name).

### 4.4 Pages

| Address | Page |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Organizations table, one organization |
| `/contacts`, `/contacts/:id` | Contacts table, one contact |
| `/deals`, `/deals/:id` | Deals table, one deal |
| `/pipeline` | Pipeline board |
| anything else | "Page not found", with a link to the dashboard |

A record that no longer exists shows "This deal doesn't exist. It may have been deleted." with a link to its table. If the backend can't be reached, a banner says "Can't reach Accountable's server. Check that it's running."

## 5. Design

### 5.1 Direction

Calm and quick to read, with color where it carries meaning: a light page, white panels, Midnight ink, and the brand colors for stages, statuses, chart series and alerts. Numbers line up in JetBrains Mono. The dashboard is the showpiece. Its results sit on a Midnight panel where the Sea Green chart lines stand out. Its figures are large and clear, and the open stages and the funnel are drawn in stage colors. On the pipeline, each column's header is a solid block of its stage color.

The look follows the chosen mockup, `docs/mockups/mockup-4-combined.html` (Decision 16). This section describes it in words. Where the two differ, this section wins, and the mockup's sample figures are only examples.

### 5.2 Colors

Contrast is measured against white (W) and the page background (P).

| Role | Color | Use |
|---|---|---|
| Page background | `#F0F4F5` | Behind everything, and hovered table rows |
| Panel | `#FFFFFF` | Panels, cards, dialogs, tables |
| Lane | `#E6EDEF` | Pipeline columns |
| Ink | Midnight `#073B4C` | Body text and headings (12.08:1 W, 10.91:1 P) |
| Muted ink | `#4F6B75` | Secondary text, placeholders, axis labels (5.69:1 W, 5.14:1 P, 4.80:1 on Lane) |
| Divider | `#DCE5E8` | Table row lines and dividers inside panels, never as panel outlines |
| Control border | `#7D959C` | Edges of inputs and checkboxes (3.16:1 W) |
| Focus ring | Cerulean `#118AB2` | 2 px ring with a 2 px gap (3.58:1 P, 3.34:1 on Lane) |
| Top bar | `#FFFFFF` | A white panel; the current page in Midnight with white text (12.08:1) and a Sea Green icon (6.40:1) |
| Dark panel | Midnight `#073B4C` | The dashboard's revenue panel and the pipeline's header band: white figures (12.08:1), Sea Mist `#CDD8DB` labels (8.30:1) |

Each brand color, and where it's used:

| Brand color | Fill | Ink (text, links, small fills behind white text) | Tint (badge backgrounds, with Midnight text) | Used for |
|---|---|---|---|---|
| Sea Green | `#06D6A0` | `#037D5D` (5.13:1 W) | `#E6FBF5` | Primary buttons (Midnight text, 6.40:1), Won stage, Customer status, revenue and deals won in charts |
| Marigold | `#FFC145` | `#946300` (5.19:1 W) | `#FFF6E3` | Lead status, email icons |
| Coral | `#F78C6B` | `#CB380B` (5.11:1 W) | `#FEEEE9` | Qualified status, note icons |
| Cerulean | `#118AB2` | `#0F7698` (5.17:1 W) | `#E5F2F7` | The open stages (scale below), links, focus ring, call icons, information |
| Raspberry | `#EF476F` | `#D91342` (5.09:1 W) | `#FDE9EE` | Lost stage, deals lost in charts, late deals, overdue follow-ups, delete buttons and errors |

Stages (Decision 3): the open stages are a Cerulean scale, light to dark, to show progress: New `#9FD2E3`, Qualified `#4FA9C8`, Proposal `#127FA5`, Negotiation `#0A4D66`. Neighboring steps of a single-hue scale are hard to tell apart, so a stage's color always appears with its name. Won is Sea Green and Lost is Raspberry. Their badges use the Cerulean, Sea Green and Raspberry tints. Contact statuses: Lead Marigold, Qualified Coral, Customer Sea Green. Stage and status badges are a pill with a dot in the color and the label in Midnight on the tint (at least 10.39:1), so the label always meets AA. The "Late" marker on deals and the "Overdue" marker on follow-ups are solid Raspberry ink with white text (5.09:1), so they never look like a Lost badge.

Stage colors as solid fills, used for the pipeline's column headers and the dashboard's stage blocks, carry text in the color that meets AA on them. That is Midnight on New (7.36:1), Qualified (4.51:1) and Won (6.40:1), and white on Proposal (4.56:1) and Negotiation (9.27:1). Lost uses Raspberry ink `#D91342` as its fill, with white text (5.09:1).

No outlines on panels, no border on one edge of a panel, no line across the top of the page, and gradients at most once (a soft fill under the revenue line, or none).

### 5.3 Type, spacing and shape

- **Instrument Sans** for headings and body. Page title 28/36 semibold; panel title 16/24 semibold; body 14/20 regular; labels 12/16 medium.
- **Instrument Serif** for accent only: the dashboard's date line ("Tuesday, December 15") and empty-state lines.
- **JetBrains Mono** for amounts, percentages, counts and dates in tables, cards and figures, with tabular figures so columns line up. The revenue figure 54/62 medium; other dashboard figures 22–28 medium. Amounts are right-aligned in tables.
- Spacing on a 4 px grid: page padding 32, panel padding 24, gaps between panels 20.
- Rounded corners: the revenue panel 24, panels 20, column headers and stage blocks 13–16, cards 12, buttons and inputs 10, badges fully round. Panels sit on the page with no outline and at most a very soft shadow. A card being dragged lifts with a stronger shadow.
- Movement: 150–200 ms for hover, dialogs and cards settling after a drop.

### 5.4 Layout

- **Top bar**, a white panel 64 px high across the top. On the left the Accountable wordmark, then Dashboard, Organizations, Contacts, Deals and Pipeline as tabs, each with a Lucide icon, the current one filled Midnight. "New deal", the primary Sea Green button, is on the right on every page.
- **Main area**: the page title, with the page's own controls on the right, then the page's panels.
- **Dashboard**, on a 12-column grid:

  ```
  Dashboard                     [Last 12 months | This year | Last year | Custom]
  Tuesday, December 15
  [Midnight panel: Revenue won $679,750.00  | Revenue won by month (line)     ]
  [  win rate bar, 18 won / 8 lost          | Deals won and lost (bars),      ]
  [  Average deal won | Best month          |   on the same month axis        ]
  [Pipeline today: open value,   | New | Qualified | Proposal | Negotiation  ]
  [  expected revenue            | (blocks as wide as each stage's value)   ]
  [Funnel: a ribbon from New to Won, full width ............................]
  [Follow-ups ............ 5 ][Recent activity ......................... 7 ]
  ```

  - **Date range:** a segmented control at the top right.
  - **Revenue panel:** the range's results.
  - **Pipeline today:** the figures for today, with one block per open stage in its stage color. Each block is as wide as the stage's share of the open value, and shows its count, value, expected revenue and that share. A stage with no open deals keeps a narrow block, with its name and $0.00.
  - **Follow-ups:** the overdue ones first, under "Overdue" with a Raspberry count, then "Next 14 days".
- **Table pages**: one panel with the filter chips, search box and row count above the table, and the page controls under it ("1–50 of 230", Previous, Next). The header stays visible while scrolling. Row actions are icon buttons at the end of each row.
- **Record pages**: the record's name as the title, with its stage or status badge and Edit and Delete buttons. A deal's page has the "Back to pipeline" link above its name. A details panel on the left (4 columns) lists its fields and linked records. The timeline panel on the right (8 columns) has the log-activity form at the top for contacts and deals.
- **Pipeline**: a Midnight header band with the page title and the board's totals (open value, expected revenue, open deals). Below it, six columns side by side, each tinted with its stage's tint, with rounded corners. Each column starts with its header (5.5) and its cards scroll on their own under it, so the header is always visible. The board scrolls sideways when the window is too narrow for six columns of at least 190 px. While a card is being moved with the keyboard, a bar at the bottom of the screen shows the keys ("← → stage, ↑ ↓ place, Space drop, Esc cancel").

### 5.5 Components

- **Buttons**: primary (Sea Green, Midnight text), secondary (white, Midnight text), danger (Raspberry ink, white text), and icon buttons with a tooltip and an accessible name.
- **Filter chips**: a row of options acting as one group, moved through with the arrow keys. The chosen one is Midnight with white text.
- **Forms** open in a dialog, 520 px wide, with the label above each field, the error under it, and Cancel and Save at the bottom right. Organization and contact are picked from a searchable list. Value has a `$` prefix and accepts `1234.56` or `1,234.56`.
- **Pipeline column header**: a solid block in the stage's color, with text in the color 5.2 gives for it. It holds:
  - the stage name in bold, 17 px;
  - the number of deals in a pill;
  - an "Add deal" button (+);
  - the column's total value, large, in JetBrains Mono;
  - its expected revenue;
  - for the open stages, a thin bar with "19% of open value"; for Won and Lost, "Closed and won" or "Closed and lost".
- **Pipeline card**: white, rounded 12 and compact. It shows the deal name (semibold) and the organization (muted ink). Then a row with the value and the probability, and a row with the close date, all in JetBrains Mono. A late card shows its close date in Raspberry ink and a "12 days late" pill (Raspberry ink, white text). A card being moved lifts and tilts slightly over a placeholder that marks where it will land.
- **Follow-up row**: a Done checkbox, a date chip (the day large, the month under it), the description and the linked record, and how far off it is. The chip is Lane-colored, Raspberry tint with the day in Raspberry ink for an overdue follow-up, and Sea Green for today. Overdue rows show their "5 days overdue" marker as a solid Raspberry ink pill.
- **Activity entry** on the dashboard: an icon tile for its kind, which is a call (Cerulean tint, Cerulean ink icon), an email (Marigold tint, Marigold ink), a note (Coral tint, Coral ink) or a stage change (Midnight, Sea Green icon). Then what happened, the linked record and the time. A stage change shows the two stages as badges with an arrow between them.
- **Deal stage bar**: six joined segments, New to Lost, with the current one filled in its stage color. Each segment is a button ("Move to Proposal") and follows the deal rules.
- **Timeline entry**: an icon for its kind (note, call, email or stage change), what happened, the date and time in muted ink, the related record when it's not the page's own, and for a follow-up "Follow up by Dec 20, 2026" with a Done checkbox, and an "Overdue" marker when overdue. Activities have Edit and Delete in a small menu; stage changes have neither.
- **Messages** (Sonner) appear at the bottom right for a few seconds after saving, deleting, moving or when something fails.
- **Loading** shows the panels' shapes in a soft placeholder. **Empty** panels say what's missing and offer the action that fills them.

### 5.6 Charts

- **On the Midnight revenue panel**: Sea Green (6.40:1 on Midnight) and Raspberry (3.34:1) both clear the 3:1 WCAG asks of graphics there. Gridlines are Sea Mist at low opacity, and axis labels are Sea Mist.
- **Revenue won by month**: a Sea Green line, 3 px, with a dot on each month ringed in Midnight, and a soft flat Sea Green fill underneath. The Y axis is in short amounts. It has no month labels of its own: the bar chart under it carries them, on the same axis.
- **Deals won and lost by month**: two bars per month, won in Sea Green and lost in Raspberry, with rounded tops, a 2 px gap between them and a legend. The axis gives the counts, and a tooltip gives each month's figures.
- **Win rate**: a bar split into won (Sea Green) and lost (Raspberry), with "18 won" and "8 lost" under it and the percentage above.
- **Funnel**: a ribbon across the panel. It has one vertical bar per stage, from New to Won, each in its stage color (the Cerulean scale, then Sea Green) and as tall as the value that reached the stage. Curved bands in the next stage's color, at low opacity, join the bars. Each band carries the share that went on, such as "76%". Under each bar are the stage name, its value and its number of deals.
- **Open pipeline by stage**: the stage blocks in the Pipeline today panel (5.4).
- Tooltips are white panels with the full month name, the full amount and the count. Axis labels use Muted ink at 12 px. Each chart follows A11Y-5.

### 5.7 Keyboard

- Tab moves through the top bar, the page's controls, then its content. Enter opens links and presses buttons. Escape closes dialogs and menus.
- In a table, the sort buttons in the headings, the name links and the row action buttons are all reachable with Tab.
- On the pipeline, each card can be reached with Tab. Enter opens the deal. There, the next Tab reaches "Back to pipeline", and back on the board the focus is on the deal's card, also with the browser's own Back. Space picks the card up. The arrow keys move it: left and right to other columns, up and down within a column. Space drops it, and Escape puts it back where it was. If the drop reopens a Won or Lost deal, the dialog in DEAL-7 opens with the focus on the date. If it moves a deal to Won or Lost, the dialog in DEAL-8 opens with the focus on Cancel. A screen reader hears each step: "Picked up Website redesign, in Proposal, position 2 of 5." "Website redesign is over Negotiation, position 1 of 3." "Dropped Website redesign in Negotiation, position 1 of 3." "Move cancelled. Website redesign is back in Proposal."
- Charts follow A11Y-5. The date range control and the follow-up checkboxes work like any other control.

## 6. Testing

`docs/plan.md` will list the tests in full. In outline:

- **Backend (pytest)**: each deal rule (RULE-1 to RULE-8), including reopening a closed deal, the move endpoint's renumbering, what each delete does to linked records and the counts it reports, the three kinds of timeline, every dashboard figure with a fixed today and a chosen range, the follow-up window, validation errors, and that the sample data loads with the shape SAMPLE-1 to SAMPLE-3 describe.
- **Frontend (Vitest)**: amount, date and relative-date formatting; contact full names and sorting by last name; the board's totals after a move; the delete dialog's wording; table search, sorting and pages of 50.
- **End to end (Playwright, installed Chrome)**: one journey per success criterion in `docs/intent.md`, including a deal moved on the pipeline with the keyboard alone, changes still there after a refresh, and no errors in the browser's console. The tests start the app with their own database and a fixed today.
- **Backend (pytest), dashboard extras**: average deal won and best month, including a tie and a range with no deals won.
- **Look**: at the Test stage, screenshots of the running dashboard and pipeline are compared with the chosen mockup's.

## 7. Success criteria and requirements

| Success criterion in `docs/intent.md` | Requirements |
|---|---|
| 1. One command, lands on the dashboard with sample data | RUN-1, RUN-2, DASH-1, SAMPLE |
| 2. Add, find, sort, edit, delete; changes kept; reset | TBL, DEL, ORG, CON, DEAL, RUN-3, RUN-4 |
| 3. Filters and linked records | CON-3, DEAL-3, ORG-3, CON-4, DEAL-5 |
| 4. Pipeline moves, rules, totals, late deals | PIPE, RULE, DEAL-4 |
| 5. Activities, follow-ups and timelines | ACT, RULE-3, DASH-7 |
| 6. Dashboard figures and date range | DASH |
| 7. Sharp, on brand, stunning dashboard | Section 5 |
| 8. WCAG AA, keyboard, Chrome and Edge | A11Y, 5.7 |
| 9. Used end to end in a real browser, no console errors | Section 6, then the Test stage |
