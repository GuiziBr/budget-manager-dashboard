# Month Screen — Implementation Plan

Status: draft 15 (browser QA done) · Last updated: 2026-12-08

Breaks the [Month screen spec](../specs/month-screen.md) and the wireframes in `design.pen` into small tasks. Each task is one pull request to `development`, sized to be reviewed in one sitting.

Related: [Month spec](../specs/month-screen.md) · [Backlog](../specs/todo.md) · [API docs](../APIs/api-reference.md) · [Design system](../../DESIGN_SYSTEM.md)

---

## 1. How to work through it

- **One task, one PR**, with a conventional commit title (`feat(month): …`). A task is done when its "Done when" checks pass and `npm run check`, `npm run build` and `npm run test:cov` are green.
- **Order:** phases run top to bottom. Inside a phase, tasks without a dependency can be done in parallel.
- **Ship read-only first.** Phases 1–3 give a Month screen you can look at with real data before any form exists. Actions come after.
- **Logic in `src/lib/`, UI in components.** Calculations (totals, overdue, sorting, month maths) are pure functions with tests, held to the 90% coverage bar. Components stay thin.
- **Every screen task** is checked in light and dark, on desktop and at 390px, against the matching `design.pen` frame.
- **Strings** go in `src/constants/translations.ts`; **colours** only through tokens.

---

## 2. Task overview

| ID | Task | Phase | Spec | Depends on | Size | Backend |
|---|---|---|---|---|---|---|
| T-01 | Domain types | 0 Foundations | §5 | — | S | — |
| T-02 | API client: JSON-paged lists | 0 | §5 | T-01 | S | — |
| T-03 | Month maths (`lib/month.ts`) | 0 | M-01, M-25 | — | S | — |
| T-04 | Money formatting (`lib/money.ts`) | 0 | §2 | — | S | — |
| T-05 | Row model, totals and status (`lib/month-rows.ts`) | 0 | §2, M-05, M-09, M-13 | T-01 | M | — |
| T-06 | Sort params for the expenses API (`lib/expense-sort.ts`) | 0 | M-06 | T-01 | S | — |
| T-07 | API error messages (`lib/api-error-message.ts`) | 0 | §4 | T-02 | S | — |
| T-08 | UI primitives: Card, Badge, Checkbox, Progress, Skeleton | 0 | — | — | M | — |
| T-09 | Navigation: Month, Recurring, Management | 0 | A-01, A-02 | — | S | — |
| T-10 | Lookup hooks (categories, payment types, banks, stores) | 1 Data | §5 | T-02 | S | — |
| T-11 | Budget period hooks | 1 | M-01 | T-02 | S | — |
| T-12 | Expense hooks (paged, sorted list) | 1 | M-05, M-06 | T-02, T-06 | M | — |
| T-13 | Income hooks | 1 | M-07 | T-02 | S | — |
| T-14 | Envelope hooks | 1 | M-04 | T-02 | S | — |
| T-15 | Installment group hooks | 1 | M-19 | T-02 | S | — |
| T-16 | Month route and month switcher | 2 Read-only screen | M-01 | T-03, T-11 | M | — |
| T-17 | Month states: loading, error, not opened, not tracked, past | 2 | M-01, M-02, M-25 | T-16 | S | — |
| T-18 | Summary cards | 2 | M-04 | T-05, T-08, T-12–T-14 | S | — |
| T-19 | Envelopes card (collapsible) | 2 | M-04, M-11 | T-05, T-08, T-14 | M | G-12 |
| T-20 | Month table and pagination (desktop) | 2 | M-05, M-09, M-10, M-13 | T-05, T-08, T-12 | L | — |
| T-21 | Sortable columns | 2 | M-06 | T-06, T-20 | S | — |
| T-22 | Phone layout: list, pagination, envelope strip, add button | 2 | M-05, M-04 | T-18–T-20 | M | — |
| T-23 | Income panel (read) | 3 Panels | M-07 | T-13, T-18 | M | — |
| T-24 | Row details panel (read) | 3 | M-08 | T-20 | M | G-12 |
| T-25 | Mark paid / unpaid | 4 Actions | M-12 | T-12, T-20, T-24 | S | — |
| T-26 | Expense form: shared fields and one-time | 4 | M-14 | T-07, T-10, T-12 | L | — |
| T-27 | Expense form: installments | 4 | M-15 | T-26 | M | — |
| T-28 | Expense form: recurring | 4 | M-16 | T-26 | S | — |
| T-29 | Edit expense | 4 | M-17 | T-26 | M | — |
| T-30 | Delete expense | 4 | M-18 | T-12, T-24 | S | — |
| T-31 | Change an installment plan's amount | 4 | M-19 | T-15, T-24 | S | — |
| T-32 | Add, edit, delete income | 4 | M-20, M-21 | T-13, T-23 | M | — |
| T-33 | Add, edit and delete envelopes | 4 | M-22, M-23, M-24 | T-14, T-19 | M | — |
| T-34 | Past-month envelope guard (422 → message) | 4 | M-25 | T-07, T-17 | S | — |
| T-35 | Open a month | 5 Month lifecycle | M-02 | T-11, T-17 | S | BE-1 |
| T-36 | Open-month review: bills, installments, envelopes | 5 | M-02 | T-35 | M | — |
| T-37 | Open-month review: salary | 5 | M-02 | T-36, T-13 | M | BE-1 |
| T-38 | Delete an empty month | 5 | M-03 | T-11, T-16 | S | — |
| T-39 | Final pass: themes, 390px, accessibility, clean-up | 6 Polish | all | everything | M | — |

Size: **S** ≈ half a day, **M** ≈ a day, **L** ≈ two days.

---

## 3. Tasks

### Phase 0 — Foundations

#### T-01 Domain types
- **Goal:** TypeScript types for every API resource the screen uses.
- **Includes:** `src/types/` (or `src/lib/types.ts`): `BudgetPeriod`, `Expense`, `Income`, `BudgetEnvelope`, `InstallmentGroup`, `RecurringExpense`, `Category`, `PaymentType`, `Bank`, `Store`, and the `POST /expenses` body as a union on `type` (`one-time` | `recurring` | `installment`). Field names follow `docs/APIs/`.
- **Done when:** the types compile and match the API docs field by field.

#### T-02 API client: JSON-paged lists
- **Goal:** read `GET /expenses`, which returns `{ data, total, totalAmount, page, limit }` in the body. `getWithHeaders` expects an `x-total-count` header instead, so it doesn't fit.
- **Includes:** a typed `getPage<T>(endpoint, { page, limit, sortBy, sortOrder })` in `src/lib/api.ts` returning the body as is, including `totalAmount`.
- **Done when:** unit tests cover a page, the last page, an empty list and the query params.

#### T-03 Month maths (`lib/month.ts`)
- **Goal:** every month decision in one tested module, in **UTC** (spec §2).
- **Includes:** `currentMonth()`, parse/format `?period=YYYY-MM`, `prevMonth` / `nextMonth` with the upper limit (December of next year), `compareMonth` → past / current / future, `monthLabel` ("November 2026"), `findPeriod(periods, month)`.
- **Done when:** tests cover year boundaries, the upper limit, invalid `period` values (falling back to the current month) and the UTC edge at month end.

#### T-04 Money formatting (`lib/money.ts`)
- **Goal:** one formatter for every amount on screen.
- **Includes:** `formatCad(value, { sign })` → `CAD 1,450.00`, `+ CAD 6,144.00`, `- CAD 120.00` (negative balance only), plus the bare form used on the phone (`1,450.00`).
- **Done when:** tests cover thousands, rounding to 2 decimals, zero and negatives.

#### T-05 Row model, totals and status (`lib/month-rows.ts`)
- **Goal:** turn API data into what the screen shows. Detailed plan: [t-05-month-rows.md](t-05-month-rows.md).
- **Includes:**
  - `rowType(expense)` → one-time / installment / recurring. Envelopes are not table rows.
  - `buildRows(pageExpenses, now)` for **one page**, keeping the API's order (newest first, or the server sort). Names, plan size and months running come with each expense, so it needs no lookups.
  - `isUnpaid`, `isOverdue(expense, now)` (unpaid and due before today, any month).
  - `totals({ expenseTotal, envelopes, incomes })` → income, expenses (**`totalAmount` + envelope `allocatedAmount`**; changed from `spentAmount` in issue #175, so envelope spend, `null` or not, no longer affects it), balance (`income - expenses`) and salary base.
  - `envelopeStatus` (spent, allocated, ratio, over budget) and `sortEnvelopes` (over budget first, then alphabetical by category; each group alphabetical).
  - `installmentEndDate(plan)` = first purchase + (N − 1) × interval days.
- **Done when:** tests reproduce the spec examples (Expenses 6,530.48 and Balance 845.19, Hydro overdue on 2026-11-15, Car finance 78 and 79 in one month).
- **Backend:** Q-3 (see [t-05-backend-requirements.md](../specs/t-05-backend-requirements.md)) asked whether the external spend overlaps with expenses recorded in envelope categories. It no longer affects `totals`: since issue #175 it adds envelope budgets, not spend, so spec §2's spend-based formula is superseded. `totals` takes the month's expense total from `totalAmount` (T-02), not from the page on screen.

#### T-06 Sort params for the expenses API (`lib/expense-sort.ts`)
- **Goal:** turn a header click into the `sortBy` / `sortOrder` params `GET /expenses` accepts, with the three-state cycle (ascending, descending, default). Detailed plan: [t-06-expense-sort.md](t-06-expense-sort.md); backend changes: [t-06-backend-requirements.md](../specs/t-06-backend-requirements.md).
- **Includes:** the mapping from M-06 (Item → `description`, Due → `dueAt`, Paid → `paidAt`, Amount → `amount`; default `createdAt` desc), the next-state function, and reading/writing the sort in the address. Sorting is **never** done in the browser on a single page.
- **Done when:** tests cover the four columns, the default and the reset on the third click.
- **Backend:** BE-4 (category and payment type sorting) is delivered; `categoryName` and `paymentTypeName` are in the mapping. The # column is never sortable.

#### T-07 API error messages (`lib/api-error-message.ts`)
- **Goal:** map backend errors to the messages in spec §4.
- **Includes:** 409 (month exists, month not empty, envelope exists), 400 (bank required, no period for installments), 404 (lookup gone), 422 (month closed), network / 500. Builds on `get-error-message.ts`.
- **Done when:** each row of the spec's §4 table has a test.
- **Status: done (2026-11-04).** `describeApiError(error, context)` takes what the user was doing (`openMonth`, `deleteMonth`, `createEnvelope`, `saveExpense`, `mutate`), because 409 and 404 mean different things per action. It returns `{ kind, message, field? }`; `getApiErrorMessage` returns the message and `isMonthClosedError` serves T-34. Unmatched errors give the generic message, never the raw backend text. The two 400s are matched on the backend's message text.

#### T-08 UI primitives
- **Goal:** the building blocks the design uses that `src/components/ui/` lacks.
- **Includes:** `card.tsx`, `badge.tsx` (chips and the Salary / Overdue / over-budget pills, `*-soft` variants), `checkbox.tsx` (paid control, 44px touch target on the phone), `progress.tsx` (envelope bar, danger variant), `skeleton.tsx`.
- **Done when:** each has a small test, and they match `DESIGN_SYSTEM.md` in both themes.

#### T-09 Navigation
- **Goal:** the shell lists Month, Recurring and Management (A-01, A-02).
- **Includes:** `src/lib/navigation.ts` entries and titles; `DEFAULT_PATH` becomes `/month`; Recurring and Management pages render an empty "Coming soon" state for now; remove the old `/dashboard` page.
- **Done when:** the sidebar and tab bar show the three entries, and the navigation tests are updated.
- **Note:** moving the theme switch to Management (A-03) was dropped on 2026-11-24; the switch stays where it is.

### Phase 1 — Data hooks

One file per entity in `src/hooks/`, following the project rule: `useX` for reads, `useCreateX` / `useUpdateX` / `useDeleteX` for mutations that invalidate the entity's query key. Each task includes tests with `src/test/query-wrapper.tsx`.

#### T-10 Lookup hooks
- `use-categories.ts`, `use-payment-types.ts`, `use-banks.ts`, `use-stores.ts` (reads only for now; long cache time, the lists rarely change).
- **Status: done (2026-11-04).** `useCategories`, `usePaymentTypes`, `useBanks` and `useStores` each export their query key (`CATEGORIES_QUERY_KEY`, …) for the future mutations to invalidate. The cache time is `LOOKUP_STALE_TIME_MS` (10 minutes) in `src/lib/constants.ts`.

#### T-11 Budget period hooks
- `use-budget-periods.ts`: `useBudgetPeriods`, `useCreateBudgetPeriod`, `useDeleteBudgetPeriod`.
- **Status: done (2026-11-04).** Exports `BUDGET_PERIODS_QUERY_KEY`; both mutations invalidate it. The list is a plain array (no pagination), read with `api.get`. Creating or deleting a month doesn't touch expense or envelope queries, because those are keyed by period id.

#### T-12 Expense hooks
- `use-expenses.ts`:
  - `useMonthExpensesPage(periodId, page, sort)`: one page of 10 (`getPage`, T-02) with the sort params from T-06 in the query key, keeping the previous page visible while the next loads (`placeholderData`). Built like `usePagedList`, adapted to the API's `{ data, total, totalAmount, page, limit }` body. Exposes `totalAmount` for the summary cards.
  - `useCreateExpense`, `useUpdateExpense`, `useDeleteExpense`, invalidating the month's expense pages.
- `useUpdateExpense` supports an **optimistic** update, used by mark paid (T-25).
- **Status: done (2026-11-04).** `useUpdateExpense({ optimistic: true })` patches description, amount and dates in every cached page and restores them on error; lookup changes wait for the server. All expense queries share the `["expenses"]` key, so any mutation refreshes every month and page it may touch.

#### T-13 Income hooks
- `use-incomes.ts`: `useMonthIncomes(periodId)`, `useCreateIncome`, `useUpdateIncome`, `useDeleteIncome`.
- **Status: done (2026-11-04).** Exports `INCOMES_QUERY_KEY`; a month's list is keyed `["incomes", "month", periodId]` and waits until the period id is known. All three mutations invalidate every income query. `useUpdateIncome` takes `{ id, ...fields }` and sends only the fields given (`receivedAt: null` clears the date).

#### T-14 Envelope hooks
- `use-budget-envelopes.ts`: `useMonthEnvelopes(periodId)`, `useCreateEnvelope`, `useDeleteEnvelope` (and `useUpdateEnvelope`, added with T-33).
- Spend comes with each envelope (`spentAmount`, `null` when the spend service is down), so no extra hook. `GET` is cached for 60 s in the backend for the current and future months; the hook refetches on window focus and invalidates after create and delete.
- **Status: done (2026-11-04).** Exports `BUDGET_ENVELOPES_QUERY_KEY`; a month's list is keyed `["budget-envelopes", "month", periodId]` and waits until the period id is known. `spentAmount` is passed through untouched, `null` included. Create and delete invalidate every envelope query.

#### T-15 Installment group hooks
- `use-installment-groups.ts`: `useInstallmentGroup(id)` (for the amount per payment, which `expense.installment` doesn't carry; read by the plan dialog of T-31) and `useUpdateInstallmentGroup` (invalidates the expenses of every month it touches). `n of N`, interval and first purchase date come with each expense, so there are no per-plan reads.
- **Status: done (2026-11-04).** `useInstallmentGroup(id)` stays idle while `id` is `undefined`, so a caller can pass the id only when it needs the plan. `useUpdateInstallmentGroup` takes `{ id, amountPerInstallment }` and invalidates the plan and the root `["expenses"]` key, which covers every month and page. The key is a local copy until the expense hooks are merged; switch it to `EXPENSES_QUERY_KEY` then.

### Phase 2 — Read-only Month screen

#### T-16 Month route and month switcher (M-01)
- **Includes:** `src/app/(app)/month/page.tsx`; the selected month read from and written to `?period=`; the header with the previous and next arrows; the month name opening a list of opened months grouped by year; a header menu (⋯) placeholder.
- **Done when:** the three M-01 acceptance criteria pass, and the back button returns to the previous month.

#### T-17 Month states (M-01, M-02, M-25)
- **Includes:** skeletons while loading; an inline error with Retry; "{Month} hasn't been opened yet" with an Open button (wired up in T-35); "{Month} wasn't tracked in the app" for past months never opened; a quiet "Past month" pill for opened past months (it replaced the Closed banner on 2026-11-10), and `useMonthAccess()` returning `canEdit` (expenses and incomes: open and past months) and `canEditEnvelopes` (current and future months only, because the backend answers 422 for envelopes of past periods). The state is called `past`, not `closed`.
- **Done when:** each state matches its `design.pen` frame (Not opened, Past month).

#### T-18 Summary cards (M-04)
- **Includes:** Income (with View all, wired in T-23), Expenses and Balance, in that order; totals from T-05, using `totalAmount` from T-12, so they don't depend on the page on screen.
- **Done when:** the M-04 acceptance criteria pass.
- No note on the Expenses card when envelope spend is missing (dropped 2026-11-05); a `null` spend no longer matters for the totals, which use envelope budgets (issue #175). Amounts show "$" with 30px values, as in `design.pen`.
- **Status: done (2026-11-05).** `useMonthSummary(periodId)` combines page 1 of the expenses (`totalAmount`), the incomes and the envelopes into `totals`; `SummaryCards` renders for open and closed months. The Income card shows no `+` sign. The phone layout (Balance holding Income and Expenses) is T-22.

#### T-19 Envelopes card (M-04, M-11)
- **Includes:** a 4-column grid with name, spent / allocated and a bar; over-budget first and in the danger colour, then alphabetical by category; the "{n} over budget" pill; Hide / Show remembered in `localStorage` (wrapped in try/catch); spend placeholder "—" until the API exists; clicking an envelope opens its details (wired in T-24).
- **Done when:** it matches the expanded and collapsed `design.pen` frames, and the over-budget pill stays visible when collapsed.
- **Backend:** G-12 (envelopes carry no category name). Names come from the categories lookup (T-10); a category deleted after the envelope's month shows "(deleted)" until the backend returns `category: { id, name }`.
- An envelope with unavailable spend shows "—" and no bar, and can't count as over budget.

#### T-20 Month table and pagination, desktop (M-05, M-09, M-10, M-13)
- **Includes:**
  - columns #, Item, Category, Payment, Due, Paid, Amount, plus a row menu; no envelope rows and no Spent column;
  - the type chip: `n/N` for installments, "Month 11" (`monthsRunning`) for recurring rows;
  - left-aligned cells and no total row;
  - paid rows dimmed, with the checkbox at full strength (read-only until T-25);
  - overdue due dates in red with the alert icon and a screen-reader label;
  - the real names of lookups, even deleted ones (they come with the expense);
  - the empty state "No expenses yet";
  - **pagination** with the existing `Pagination` component (a footer inside the table card with the count and numbered pages; with a single page only the count remains); the page kept in the address (`&page=2`); back to page 1 on month change and after adding an expense; the previous page shown when the last one empties;
  - clicking a row selects it (the details panel opens in T-24).
- **Done when:** the M-05 acceptance criteria pass with a 45-expense fixture (pages of 10, 10, 10, 10 and 5).

#### T-21 Sortable columns (M-06)
- **Includes:** Item, Category, Payment, Due, Paid and Amount headers become sort buttons (reuse `SortableHeader`), three-state cycle, `aria-sort`, sort sent to the server via T-06 and T-12, back to page 1 on change, kept in the address and remembered on this device. # is never sortable and stays a plain label.
- **Done when:** the M-06 acceptance criteria pass.
- **Backend:** BE-4 (category and payment type sorting) is delivered, so Category and Payment are sortable too. # stays a plain label.
- **Status: done (2026-11-09).** `useMonthSort` reads the sort from the address, then the device (`month-sort` in `localStorage`), then the default. A click writes both and goes to page 1 in one navigation; the third click clears the remembered sort. Changing month drops `page` and the sort params from the address, and the remembered sort applies again. The phone list has no sort.

#### T-22 Phone layout (M-05, M-04)
- **Includes:**
  - below `lg`, the table becomes the list from the phone frame: checkbox, item, type chip, "Due / Paid / Overdue" line, and the amount on the right;
  - the pagination footer under the list inside the card;
  - the Balance card holds Income and Expenses;
  - the envelope strip scrolls sideways and keeps the Hide / Show toggle of T-19 (done; spec M-04 updated 2026-11-09);
  - the floating add button: phone only, hidden only while the month isn't editable (`canEdit`, which past months now satisfy), above the bottom tab bar, 44px touch target; it does nothing until the + Add menu arrives in T-26 (`onAdd?` prop);
  - no sorting on the phone.
- **Done when:** nothing scrolls horizontally at 390px except the envelope strip, and the layout matches the Mobile 390 frames.
- **Status: done (2026-11-09).** Most of the phone layout already came with T-18 to T-20; this task added the floating add button (`AddFab`, shown by `MonthScreen` on the phone when `canEdit`). It can be dragged anywhere and settles against the closest side (left or right) when let go, never over the bottom tab bar; the arrow keys switch sides or move it up and down; it remembers its spot on the device; it does nothing until the + Add menu (T-26). Manual QA at 390px is done by the owner.

### Phase 3 — Panels

#### T-23 Income panel, read (M-07)
- **Includes:** a side sheet on desktop and a bottom sheet on the phone, opened from the Income card or the phone's Income figure; total and "of this is salary"; the list with Salary badges and received dates; "No salary this month"; closes on X, Escape or the dimmed page. Add, edit and delete buttons are present but wired in T-32.
- **Done when:** the M-07 acceptance criteria pass.
- **Status: done (2026-11-09).** `IncomePanel` is opened from the Income card and the phone's Income figure; it is a 440px right sheet on desktop and a bottom sheet on the phone. Incomes are sorted salary first, then by received date (undated last) in `lib/month-incomes.ts`. The panel reads the summary's cached incomes, so opening it adds no request. Focus lands on the panel and returns to the opener on close. Add, Edit and Delete take optional handlers (wired in T-32); they show in every opened month, past ones included (since 2026-11-10).

#### T-24 Row details panel, read (M-08)
- **Includes:** the panel for expenses and envelopes:
  - type chip, title, category, amount and status pill;
  - Payment, Dates and Recurring bill sections;
  - for installments, the plan section (`n of N`, interval, first purchase, end date); a **View plan** button below the plan tab (dropped 2026-11-09, brought back 2026-11-16 as the entry point of T-31) opens the plan dialog; the plan's amount per payment is not on the expense, so only that dialog reads it;
  - the selected row highlighted;
  - actions hidden in past months only for envelopes (`canEditEnvelopes`); expense actions work in every opened month.
  Action buttons are wired in T-25, T-29 and T-30.
- **Done when:** the M-08 acceptance criteria pass and the panel matches the "Expense details open" frame.
- **Backend:** G-12 (envelopes carry no category name): an envelope whose category was deleted shows "(deleted)".
- Months running, plan interval and end date come from the expense; the panel never reads the installment group.
- **Status: done (2026-11-09).** The open expense or envelope is in the address (`?expense=<id>` or `?envelope=<id>`, `useLinkedSelection`, pure helpers in `lib/selection-link.ts`), so a link opens it and only one panel is open at a time. Opening adds a history entry and closing goes back to it (a pasted link just loses the param); changing month drops it. A link to a row on another month or page is read by id (`useExpense`, `useBudgetEnvelope`) and `useLinkedSelectionSync` switches the screen to that row's month; a missing or malformed id shows a toast and drops the param. Two arrows beside Close step to the previous and next expense of the page on screen (`link.show` replaces the address, so back still closes in one step). At the edge of a page they continue onto the neighbouring page (the panel reads that page only when standing on the edge, and sets `?page=` and `?expense=` together); a count (`(11/36)`) beside them shows the place in the month; they stop at the first and last expense of the month and don't apply to envelopes. Rows opened on screen are cached under their id, so no by-id request is made. `ExpenseDetailsPanel` and `EnvelopeDetailsPanel` (shared frame in `DetailsSheet`) read the page and envelopes already loaded; a recurring row also reads its bill (`useRecurringExpense`) for the month it started. The panel closes by itself if the expense leaves the page on screen. Action buttons (paid, Edit, Delete) take optional handlers and do nothing until T-25, T-29, T-30 and T-33; they show in every opened month, past ones included (since 2026-11-10). G-12: an envelope whose category is gone now shows "(deleted)" instead of being left out of the card.

### Phase 4 — Actions

#### T-25 Mark paid / unpaid (M-12)
- **Includes:** the row checkbox and the details panel's "Mark as paid today"; `PATCH /expenses/:id` with `paidAt` today or `null`; an optimistic update with rollback and the error toast.
- **Done when:** the M-12 acceptance criteria pass, including the failure case.
- **Backend:** none. Past-month expenses are fully editable (BE-3 resolved 2026-11-10), so the control works in every opened month.
- **Status: done (2026-11-10).** `MonthScreen` holds one `useUpdateExpense({ optimistic: true })` and passes `onTogglePaid` to the table, the phone list and the details panel. Ticking sends `paidAt` as today in UTC (`todayIso`), unticking sends `null`; the row stays in place. On failure the change rolls back and a toast says "Couldn't update the paid status. Try again." (every failure shows that text; expenses no longer return 422). Past months work the same way (updated 2026-11-10): the checkbox and the panel button are active whenever the month is opened.

#### T-26 Expense form: shared fields and one-time (M-14)
- **Includes:**
  - **+ Add** menu: Expense, Income, Envelope (each with a hint line). Desktop: a dropdown on the header's Add button; phone: the floating add button opens it above itself, over a dimmed page, and turns into a close button. Income and Envelope appear when T-32 and T-33 add their handlers; Envelope stays hidden in past months;
  - the form is a **side panel** on desktop (the shell of the expense details) and a **full-height sheet** on the phone, react-hook-form + Zod, on **one page: no type tabs yet** (the type choice arrives with T-27 and T-28);
  - fields: Description\*, Category\* and Payment type\*, Bank (\* only when the payment type has a statement) and Store, Amount\* (with a `$` icon), Purchased, Due, Paid. Required fields carry a red asterisk; an invalid field gets a red border and no visible message (the reason stays in the page for screen readers), and errors only the server can find also show as a toast;
  - shared money validation (`checkMoney`, `parseMoney`): above 0, at most 2 decimals, at most 99,999,999.99; the Amount field formats as typed (`formatMoneyInput`: `10050` reads `100.50`);
  - the Purchased date can't be after today (UTC): the picker stops at today, the schema rejects a later date, and the API's 400 "Date cannot be in the future" marks the field (`describeApiError` kind `futureDate`; `api.ts` now keeps a list of validation issues as JSON text so the mapper can read it);
  - three buttons: **Save**, **Finish & add another** (saves, keeps the panel open, clears the fields except category, payment type and bank, focuses Description) and **Cancel**;
  - the form always opens empty; remembering the payment type, bank and category (M-26) was built and then dropped on 2026-11-12.
- **Done when:** the M-14 acceptance criteria pass, and backend errors use T-07's messages.
- **Design:** `design.pen`, frames "Month — Add menu", "Month — Add expense" (dark, errors, light) and the Mobile 390 versions. **The frames are behind the shipped form** (the pen.dev tool was unavailable for the last round of changes). Still to update: the panel header (20px title with the month beside it on the same baseline, and a separator under the header); labels at 14px; the form opening empty (placeholders "Select a category", "Select type", "Select bank" instead of the remembered Grocery, Credit Card and CIBC, and Bank's asterisk only once a payment type with a statement is chosen); the "errors" frames without the red message rows (red borders only, Bank included); and more space around the vertical separator in the header's Add button, with its arrow shifted right.
- **Backend:** none for T-26. The dev database's payment types, banks and stores briefly had ids the backend's own UUID check rejected (for example `c3d4e5f6-0001-0000-0000-000000000000`), so `POST /expenses` answered 400; the backend fixed it on 2026-11-11. The API also rejects a future `purchasedAt` (docs/APIs/expense.md), which the form mirrors.
- **Status: done (2026-11-12).** `ExpenseFormPanel` (built on `DetailsSheet`, which gained `fullHeight`, `initialFocus`, `titleAside`, `titleClassName` and `separated`), `AddMenu` / `AddFabMenu`, `FormField` (14px labels, hidden reason text for screen readers) and `SelectMenu` with `invalid` and `clearLabel`. Logic in `lib/expense-form.ts` and `lib/money.ts`. Saving goes back to page 1; the form closes when the month changes and only one panel is open at a time. Checked in the browser against the real API (create with Save and with Finish & add another: 201, table, totals and focus as specified; test rows removed afterwards), on desktop, at 390px, in light and dark and in a past month.

#### T-27 Expense form: installments (M-15)
- **Includes:** amount per payment, number of payments (at least 2), interval presets (30 / 14 / custom), first purchase date; (not in the future, like the purchase date in T-26: reuse `todayIso` and the `futureDate` message); the live plan preview; the toast saying which months received payments.
- **Done when:** the M-15 acceptance criteria pass.
- **Status: built (2026-11-12), browser QA done (2026-12-08, partly).** A type control (One-time / Installments) tops the form and keeps the shared fields when switched. Plan fields: amount per payment, number of payments (at least 2), interval (Monthly 30, Bi-weekly 14, Custom days), first purchase date (not after today). A live summary line shows the plan; the toast names the months that received payments (`lib/installment-plan.ts`, worked out from the plan dates and the opened months, because the response is only one expense). A plan with no payment in an opened month is stopped before sending; the server's future-date 400 marks the first purchase date. Finish & add another keeps the type, category, payment type and bank. Backend: nothing blocks; optionally ask for the count and months of the created payments in the response. **Browser QA (2026-12-08, Chrome, real API):** the form renders at 390px in light; an empty category and payment type, one payment and a missing first purchase date are each marked and announced, and nothing is sent. Not submitted: installment plans can't be deleted through the API, so a test plan would stay in the real data.

#### T-28 Expense form: recurring (M-16)
- **Includes:** the explanatory note; `type: "recurring"`.
- **Done when:** the M-16 acceptance criteria pass.
- **Backend:** none. G-4 is resolved (2026-11-13): the backend also adds the bill to later months that are already open (checked by creating a bill in October and reading the opened November). No code change was needed, because `useCreateExpense` already refreshes every month's expenses, and the note says so ("Added to this month and any later months that are already open, and copied into every month you open from now on.").
- **Status: done (2026-11-13).** A third **Recurring** tab on the form (`FormExpenseType` gained `"recurring"`), with the M-16 note under the tabs. A recurring bill shows Amount, Due and Paid and no Purchased date; `buildCreateExpenseInput` sends `type: "recurring"` without `purchasedAt` (a purchase date typed before switching is dropped) and doesn't send `monthsAlreadyPaid` (R-04). Shared fields stay when the type changes; Finish & add another keeps the type. Checked in the browser against the real API: validation (red borders, bank required for a statement payment type), `POST /expenses` 201 with the expected body, the "Month 1" chip and totals, the 390px sheet in light theme with no horizontal scroll; test rows and bills removed afterwards. Not run in the browser: Finish & add another and the server-error toasts (covered by the component tests).

#### T-29 Edit expense (M-17)
- **Includes:** the form prefilled, type locked, clearable Bank and Store; notes for installment and recurring rows; deleted lookups kept selected with their name and a "(deleted)" mark (a lookup is deleted when its id is missing from the active list); only changed fields sent in the `PATCH`.
- **Done when:** the M-17 acceptance criteria pass.
- Prefill reads the ids from `expense.category.id`, `expense.paymentType.id`, `expense.bank?.id` and `expense.store?.id`; the request body still sends flat ids.
- **Backend:** none. `PATCH /expenses/:id` already changes one row only (installment and recurring rows included), clears bank, store and dates with `null`, and answers 400 for the bank rule and a future purchase date, 404 for a gone lookup. A deleted payment type's `hasStatement` is unknown to the client, so the server has the last word on the bank rule.
- **Status: done (2026-11-13).** `ExpenseFormPanel` takes an `expense` prop (edit mode): same panel and design as the add form, titled "Edit expense" with the month beside it, no type tabs, **Save** and **Cancel** only. `expenseToFormValues` and `buildUpdateExpenseInput` in `lib/expense-form.ts` prefill and send only the changed fields (cleared ones as `null`); saving with no change closes without a request. An installment row edits as one payment (no plan fields; Purchased stays editable) with a note that the other payments don't change; a recurring row has no Purchased date and a note linking to the Recurring screen. A deleted lookup stays selected as "Name (deleted)" only while it is still the chosen value. Edit opens from the details panel and from the row menu (desktop table; `MonthTable` takes `onEdit`, and the menu only exists when it is given and the month is editable); the form replaces the details panel, and saving keeps the table on its page. The installment note has no link to the plan yet (T-31 put View plan in the details panel only). The phone list has no row menu: Edit is reached through the details panel.

#### T-30 Delete expense (M-18)
- **Includes:** `ConfirmDeleteModal` asking "Are you sure you want to delete the {expense type} {item}?" (type: one-time expense, installment or recurring expense). Also available in past months.
- **Done when:** the M-18 acceptance criteria pass.
- **Backend:** none. Checked against the real API (2026-11-13): `DELETE /expenses/:id` answers 204 and removes that row only. Deleting a payment of an installment plan leaves the other payments' numbers and the plan (`totalInstallments`, amount, interval) unchanged, also for the first and last payment. Deleting a recurring row leaves the template untouched, the bill stays in the other months, and opening a new month still generates it. Past months work (no 422). A second delete answers 404 and a malformed id 400.
- **Status: done (2026-11-13).** `ConfirmDeleteModal` (the existing one) asks "Are you sure you want to delete the {type} {item}?" (`lib/expense-delete.ts`); `MonthScreen` holds the `deleting` expense and the `useDeleteExpense` call. Delete is in the desktop row menu (`MonthTable` `onDelete`) and in the details panel; the phone reaches it through the panel. A successful delete toasts "{item} deleted". A 404 counts as already deleted (no toast); other failures toast "Couldn't delete the expense. Try again.". Deleting from the panel hides it at once and clears `?expense=` (the open row would otherwise be read by id after the delete and report a 404); if the delete fails the panel comes back. Checked in the browser against the real API on desktop and at 390px, in light and dark, in the current and a past month: cancel sends nothing, one `DELETE` per confirm, the pending spinner, the failure toast, focus in the modal and Escape, and the last row of the last page falling back to the previous page. Test rows were removed afterwards.

#### T-31 Change an installment plan's amount (M-19)
- **Includes:** a **View plan** button in the details' Installment plan tab opens the plan dialog, driven by the address: `?plan=<id>` beside `?expense=` (`useLinkedPlan`, `parsePlanId` and `planHref` in `lib/selection-link.ts`), so the link can be shared, a pasted link opens the dialog over the month screen, and Back closes it leaving the row's details open. The dialog reads `GET /installment-groups/:id` (description, amount per payment, number of payments, interval, first purchase, last payment) and offers **Change amount**: a field, then a confirmation naming the **current calendar month** ("Payments in {month} and later will change to CAD {amount}. Earlier payments keep their amount."), then `PATCH /installment-groups/:id`. The backend changes only payments from the current UTC month onward, whichever month is on screen, so the wording is the same from a past month.
- **Done when:** the M-19 acceptance criteria pass.
- **Backend:** BE-6 pending (see [todo.md](../specs/todo.md)): the rule "a paid current-month payment keeps its amount, the change starts next month" is not implemented by the backend, which changes every payment from the current month on, paid or not. The screen can't apply it itself (the dialog doesn't know whether the current payment is paid), so until BE-6 lands the confirmation says "{current month} and later" and a paid payment is overwritten too. When it lands, update the confirmation wording (`planChangeMessage`, M-19) to the delivered rule. Optional: `amountPerInstallment` inside `expense.installment` (saves the plan read).
- **Status: done (2026-11-16).** `InstallmentPlanDialog` (view, amount and confirm steps) is rendered by `MonthScreen` while `?plan=` is set. It has no "n of N", because that belongs to one payment; the plan carries the total. A plan that doesn't exist (404) or an id that isn't a UUID (400) toasts "This plan no longer exists." and drops the param; `useInstallmentGroup` doesn't retry, so that happens at once. `planChangeApplies` and `planChangeMessage` in `lib/installment-plan.ts`; `describeApiError` gained the `changePlanAmount` context. A plan whose last payment is before the current month shows a note and the button is disabled, because nothing would change. Without edit access the dialog is read-only. Checked in the browser against the real API (desktop and 390px, dark): View plan adds `&plan=<id>`, Back closes the dialog and keeps the details, a pasted link opens it, Close on a pasted link drops the param, bad ids toast, one `PATCH` with `{"amountPerInstallment":120.5}`, the table refreshed and the earlier month kept its amount, a failing PATCH keeps the dialog open with the generic toast, no horizontal scroll, no console errors. Light theme not looked at. The edit form's installment note still has no link to the plan: it can use `useLinkedPlan` now.

#### T-32 Add, edit, delete income (M-20, M-21)
- **Includes:** the income form (Description, Amount, Salary switch, Received date) from **+ Add** and the income panel; edit and delete from each income's menu.
- **Done when:** the M-20 and M-21 acceptance criteria pass.
- **Backend:** none. `POST`, `PATCH` and `DELETE /incomes` are enough (checked against the real API); incomes have no future-date rule and no 422, so past months need no special handling. BE-1 (salary with the month) belongs to T-35 and T-37.
- **Status: done (2026-11-16).** `IncomeFormPanel` (same shell as the expense form: `DetailsSheet`, 14px labels, red borders with no visible message, **Save** and **Cancel**; no "Finish & add another", which the spec only asks for on expenses), a new `Switch` primitive (`components/ui/switch.tsx`) for Salary, and `lib/income-form.ts` (schema, create and update builders, `incomeDeleteMessage`). Edit sends only the changed fields (a cleared date goes as `null`); saving with no change closes without a request. `MonthScreen` wires `+ Add → Income` (header menu and phone button), the panel's Add button and each income's Edit and Delete (`ConfirmDeleteModal` naming the income; a 404 counts as already deleted). Opened from the income panel, the form gives the panel back when it closes so the change shows in the list; opened from `+ Add`, nothing reopens. One panel at a time, and the form closes when the month changes. Checked in the browser against the real API (create with Salary on and a received date: 201 and the expected body, Income card and balance up by the amount; edit: `PATCH` with `{"amount":6200}` only; delete: 204 and the row gone; desktop, 390px with no horizontal scroll, dark and light, no console errors); the test income was removed. Not run in the browser: a past month and a failing request (covered by the component tests). `design.pen` has no income form frame yet; the form was compared with the expense form frames.

#### T-33 Add, edit and delete envelopes (M-22, M-23, M-24)
- **Includes:** **+ Add → Category** (only categories that use envelopes and have none this month; the entry is disabled with a reason when none are left); **Edit budget** in the envelope's details, changing only the allocated amount (the category is read-only in the form); **Delete** from the details, behind a confirmation naming the category. Detailed plan: [t-33-envelopes.md](t-33-envelopes.md).
- **Done when:** the M-22, M-23 and M-24 acceptance criteria pass.
- **Decision (2026-11-16):** U-2 closed. Adding and deleting stay, and the budget can be edited (this reverses the old "budgets are read-only" rule).
- **Past months:** + Add → Category, Edit budget and Delete are hidden in past months (`canEditEnvelopes`, M-25).
- **Backend:** none. `POST`, `PATCH` (only `allocatedAmount`) and `DELETE /budget-envelopes` are enough. The `PATCH` response has no `spentAmount`, so the screen refetches the envelopes instead of writing the response to the cache.
- **Status: done (2026-11-16).** `EnvelopeFormPanel` (same shell as the income form; category select in add mode, read-only text in edit mode, the spend as a hint), `lib/envelope-form.ts`, `useUpdateEnvelope`, `AddMenu` entries that can be disabled with a reason, the Edit budget button in `EnvelopeDetailsPanel`, and the delete confirmation in `MonthScreen` (the details hide at once and come back if it fails; a 404 counts as already deleted). Saving a changed budget brings the details back; saving with the same budget closes with no request. `describeApiError` gained `updateEnvelope` and `deleteEnvelope` (404 gives "This envelope no longer exists."). Checked in the browser against the real API: Add menu with the Envelope entry disabled (all categories used) and enabled after a delete; one `DELETE` (204), then `POST` with the expected body (201); `PATCH` with `{"allocatedAmount":…}` only (200), spend intact and over-budget status updated; unchanged save sends nothing; past month has no Envelope entry, Edit budget or Delete; dark and light on desktop, 390px with no horizontal scroll. Not confirmed in the browser: a failing request (Chrome's offline mode didn't stop the request; covered by the component tests). The Parking envelope used for the test was recreated with the same budget (new id); Grocery's budget was restored. `design.pen` has no envelope form frames yet; the form was compared with the income form.

#### T-34 Past-month envelope guard (M-25)
- **Includes:** a 422 on creating, editing or deleting an envelope shows "Envelopes of past months can't be changed" (`errors.monthClosed`, `isMonthClosedError`) and refreshes the envelopes. It only happens when a month ends while the screen is open, since the screen already hides those actions in past months.
- **Done when:** simulating a 422 on an envelope mutation shows the message.
- **Status: done (2026-11-16).** Delete and the form's create path already showed the message (T-33 and `335a020`); this task made the envelope form refresh the envelopes after a 422 too, as it already did for 409 and 404, and added tests for create and edit-budget (the fields keep what was typed and the form stays open). Backend: none. The controls stay until the clock moves the screen into the next month, because `canEditEnvelopes` comes from the date, not from the API. Not checked in the browser: a real 422 can't be produced without a month ending; covered by the component tests.
- Expenses and incomes no longer return 422, so the read-only switch this task used to cover is gone (2026-11-10).

### Phase 5 — Month lifecycle

#### T-35 Open a month (M-02, step 1–2)
- **Includes:** the Open button in the empty state and in the month list; `POST /budget-periods`; a 409 loads the existing month; only current and future months can be opened.
- **Done when:** opening December shows its generated rows.
- **Backend:** BE-1 (salary with the month). If adopted, the Open request also carries the salary from T-37.
- **Status: done (2026-11-16).** `MonthScreen` calls `useCreateBudgetPeriod` and passes `onOpen` / `isOpening` to `MonthNotOpened` (the Open button first asks for confirmation in a dialog, "This creates {month} with its installments, recurring bills and envelopes."; the button is disabled while the request runs). 201 shows the new month through the invalidated periods query; 409 shows "{Month} is already open." (info toast) and refetches so the existing month loads; anything else shows the generic toast and the button stays usable. BE-1 is not adopted, so the request sends `{ year, month }` only (the backend has no other rules: past months and gaps are accepted, so the frontend state is the only guard). No separate "Open {next month}" menu item: the next chevron already reaches the unopened month and its Open button. Checked in the browser against the real API: `POST /budget-periods` `{"year":2027,"month":1}` → 201 with its generated rows; opening a month already created elsewhere → 409, the month loads. Test months were deleted afterwards. Not checked: 390px (the window could not be resized; no horizontal overflow measured at desktop width) and a real 5xx (covered by the component tests).

#### T-36 Open-month review: bills, installments, envelopes (M-02, step 3)
- **Includes:** the review sheet after opening; recurring bills with editable amounts; installments with `n of N` and a "Last payment" tag; envelopes read-only; Done saves the changed amounts; closing without Done keeps the month as generated; Retry per failed section.
- **Done when:** the first, second and fourth M-02 acceptance criteria pass.
- **Status: built (2026-11-17), browser QA done (2026-12-08, partly).** Detailed plan: [t-36-open-month-review.md](t-36-open-month-review.md). `OpenMonthReview` (a `DetailsSheet` with three `ReviewSection`s) opens from `MonthScreen` after a 201 on `POST /budget-periods`, never on a 409, and closes on a month change. Bills are the month's expenses with `recurringExpenseId`, installments those with `installment` (`lib/month-review.ts`); `useReviewExpenses` reads every page (100 per page) and `useSaveReviewBills` sends one `PATCH` per changed amount, keeping the saved rows and retrying only the failed ones. Done with no edits, Close, X and Escape send nothing. Covered by component, hook and lib tests. Browser checks of the plan's §7 were first not done (the dev server and API weren't running). **Browser QA (2026-12-08, Chrome, real API, throwaway month June 2027 deleted afterwards):** Open sent one `POST /budget-periods`, then the expenses (`limit=100`), envelopes and last month's incomes. Editing two bills and Done sent one `PATCH` each and one `POST /incomes` per salary; with one `PATCH` blocked the sheet stayed open, the section showed "Couldn't save 1 of the changes" with Retry, saved salary rows were locked, and Retry resent only the failed row, then closed. The recurring templates were unchanged. Escape closed with no request and the month kept its generated rows and no incomes. At 390px in light: no sideways scroll, Done and Close visible. Tap targets were 32 to 38px; fixed the same day (see T-39). Not checked: a blocked `GET /budget-envelopes` before opening, opening a month that already exists, and switching month with the review open (component tests only).

#### T-37 Open-month review: salary (M-02, step 3)
- **Includes:** the Income section starts with last month's salary incomes as rows (description and amount, editable, removable) plus **Add salary**; one `POST /incomes` per income on Done. Before any retry, re-read the month's incomes and skip salaries that already exist with the same description and amount, so a lost response doesn't create a duplicate. If a salary still fails, the month stays usable and the review says which salary is missing (it can be added from the income panel).
- **Done when:** the third M-02 acceptance criterion passes.
- **Status: built (2026-11-17), browser QA done (2026-12-08).** `ReviewSalarySection` is the review's fourth section (after Categories, as in the spec): it opens with last month's salary incomes as rows (description and amount, only when last month exists and has a salary), each editable and removable with an x button; **Add salary** adds an empty row (a description left empty reads "Salary"; a row with no amount is left out). A failed read of last month's incomes leaves Add salary available, with its own Retry. `OpenMonthReview`'s Done now saves the bills and the salaries together (`useSaveReviewSalaries`: one `POST /incomes` per salary with `isSalary: true`, in parallel); it closes and toasts only when nothing failed, and Done with no salary rows (or only empty ones) and no bill edits still sends nothing. A failed salary is named in the section with its own Retry; saved rows are locked and never resent, and on any attempt after the first the month's incomes are read again and salaries already there (same description and amount, one match per salary: `pendingSalaries` in `lib/review-salary.ts`) are skipped, matching a row also by what it was sent as before (so a row edited after a lost response updates its income instead of creating another) and never matching the incomes of rows already confirmed; if that read fails nothing is sent. Done waits until last month's salaries have loaded. Covered by lib, hook and component tests. Every section of the review has the Categories card's **Hide / Show** button (`CollapseHeader` and `CollapsibleBody`, now shared in `CollapsibleSection.tsx`; the choice is not remembered: every review starts from the defaults). A hidden section keeps its state and is out of the tab order, and it opens by itself when a load fails, a save fails or an amount in it is invalid. Sections are separated by a divider. Recurring bills, Installments and Categories start hidden and Income starts shown. The browser checks were first not done. **Browser QA (2026-12-08):** the salary rows were copied from last month, both were created with `isSalary: true` on Done, and saved rows locked after a partial failure (see T-36).
- **Backend:** BE-1 (salary with the month). For now, one `POST /incomes` per salary after the month is created. If the backend accepts incomes in `POST /budget-periods`, collect the salary before opening and send it with that request (this also changes T-35).

#### T-38 Delete an empty month (M-03)
- **Includes:** Delete month in the header menu, disabled with a reason when the month isn't empty; a confirmation; landing on the previous opened month.
- **Done when:** the M-03 acceptance criteria pass.
- **Backend:** none. `DELETE /budget-periods/:id` answers 204, 409 when the month still holds rows, 404 when gone.
- **Status: built (2026-11-17), browser QA done (2026-12-08).** The header’s ⋯ button (on the phone it sits left of the month arrows) opens a menu with **Delete month**, shown for every opened month (current, future and past). It is disabled with "Remove this month's expenses, incomes and envelopes first." while page 1 of the expenses (`total`), the incomes or the envelopes have rows, and while they load. `MonthScreen` asks with `ConfirmDeleteModal` ("Are you sure you want to delete {month}?"), calls `useDeleteBudgetPeriod`, then `router.replace`s to `previousOpenedMonth(periods, month)` (`lib/month.ts`; the current month when none is left), so Back doesn't return to the deleted month. A 409 toasts the not-empty message and refreshes the month's data; a 404 counts as already deleted; other failures toast "Couldn't delete the month. Try again.". Covered by lib, header and screen tests. The browser checks were first not done. **Browser QA (2026-12-08, Chrome, real API):** the menu entry is disabled with the reason while the month has rows; on an empty month it asks, deletes and goes to the previous opened month (May 2027). Dark theme not checked.

### Phase 6 — Polish

#### T-39 Final pass
- **Includes:**
  - (the `design.pen` frame-by-frame comparison was left out of this task on 2026-11-17);
  - keyboard paths: sort headers, checkboxes, panels with focus trap and Escape, the add menu;
  - contrast of dimmed rows;
  - unused translations and the old dashboard strings removed;
  - coverage thresholds raised if they went up.
- **Done when:** the checklist is complete and `check`, `build` and `test:cov` pass.
- **Status: built (2026-11-17), browser QA done (2026-12-08).** Dimmed rows: paid rows now use 70% opacity (50% gave 3.4:1 in light and 4.5:1 in dark) and their secondary text uses the foreground colour instead of muted (muted at 70% is 3.0:1 in light), giving at least 4.7:1 in both themes. Removed the unused `month.envelopes.ofAllocated` string, the `/dashboard` test case and the "Dashboard" metadata description. Thresholds raised to 95/93/94/96 (measured 97.5/95.4/96.1/98.2). Keyboard review of the code found sort headers, the item button, the row menu, the panels (Radix focus trap, focus return) and the Add menu already covered; the in-browser tab-through was first not done. **Browser QA (2026-12-08):** four findings fixed on branch `chore/browser-qa-pass`, one of them withdrawn after review. (1) Review tap targets: wherever the sheet uses its phone layout (`max-lg`, the same range as `PHONE_QUERY`, below 1024px) the review's buttons, inputs and section headers, and the close button of every `DetailsSheet`, are 44px; the shared `Input` now focuses its input when the frame around it is clicked, so the whole 44px frame is the target. (2) The review has no opener, so on close the focus now returns to the month switcher (`fallbackFocusRef`); it used to fall to the page body. (3) Withdrawn: I had removed the toast for a duplicate name in Management because the message also exists on the field, but that message is read by screen readers only (the add form's input shows it on hover), so sighted users saw just a red border. The toast stays as the visible message. (4) The page heading sat outside `<main>`: the app shell's content column is now the one `<main>` and the screens' own `<main>` became `div`s. Checked again in Chrome at 390px and in Management.

---

## 4. Waiting on the backend

These don't block any task, but each needs follow-up work once resolved (details in [todo.md](../specs/todo.md)). Each affected task also lists them in its own **Backend** line, with what to do now and what changes when the item lands.

Resolved on 2026-11-10: past-month expenses and incomes can be changed (BE-3, G-1). `docs/software_specification.md` line 141 still says an expense can't be updated in a past month and needs the same update.

Resolved on 2026-11-13: G-4 (recurring backfill). The backend also adds a new recurring bill to later months that are already opened; only the API docs still need to say so.

Delivered on 2026-11-03 and no longer waited on: envelope spend (G-5), plan size on expenses (G-2), names of deleted lookups (G-3), recurring months running (G-6) and sorting by category and payment type name (BE-4).

| Item | Affects | What changes when it lands |
|---|---|---|
| G-12 category name on envelopes | T-19, T-24 | Replace "(deleted)" with the real category name |
| BE-1 salary with the month | T-35, T-37 | Send the salary with `POST /budget-periods` |
| BE-6 keep paid payments when changing a plan's amount | T-31 | Reword the confirmation in `planChangeMessage` and M-19 to the delivered rule |

## 5. Open questions

None at the moment (U-2 was resolved on 2026-11-16).
