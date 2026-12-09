# To Do — Specs Backlog

Last updated: 2026-11-17

What's left to specify, decide or ask the backend for. Current focus is the [Month screen](month-screen.md); the screens below are picked up once it's implemented.

---

## 1. Functional specification: other screens

Feature maps only. Each screen gets a full spec (user stories, rules, errors, acceptance criteria) in the format of [month-screen.md](month-screen.md) when it's picked up.

Priority: **Must** = needed to replace the spreadsheet. **Should** = valuable, can follow shortly after.
Status: **Ready** = the backend supports it today. **Placeholder** = shown, waiting on the backend. **Gap** = needs a backend change (section 2.3).

### 1.1 App shell

Needed alongside the Month screen, since the Month screen lives inside it.

| ID | Feature | Priority | Status |
|---|---|---|---|
| A-01 | Navigation: sidebar on desktop, tab bar on the phone, with Month, Recurring and Management | Must | Ready |
| A-02 | Page title in the top bar for each screen | Must | Ready |
| A-03 | ~~Remove the More sheet; move the theme switch to Management~~ | — | Dropped (2026-11-24): the theme switch stays at the bottom of the sidebar and in the More sheet |

### 1.2 Recurring screen

Full spec: [recurring-screen.md](recurring-screen.md) (draft 1, 2026-11-26). Plan: [recurring-screen-implementation.md](../plans/recurring-screen-implementation.md).

| ID | Feature | Priority | Status |
|---|---|---|---|
| R-01 | List recurring bills: description, amount, category, payment type, bank, start month and months running (the store is in the edit panel) | Must | Ready (G-16: names resolved from the lookups) |
| R-02 | Show active and cancelled bills separately (filter or sections) | Should | Ready |
| R-03 | Months running for each bill ("Month 11") | Should | Ready |
| R-04 | "Months already paid" starting count on the bill form (`monthsAlreadyPaid`) | Should | Ready |
| R-05 | Edit a bill's description and amount; applies to months opened afterwards only | Must | Ready |
| R-06 | Cancel a bill: choose the last month it appears in (current month or later) | Must | Ready (verify Q-1) |
| R-07 | Reactivate a cancelled or ending bill | Should | Ready |
| R-08 | Delete a bill (also cancels it; rows already generated stay) | Must | Ready |
| R-09 | Add a recurring bill: opens the expense form of the Month screen (M-16) on the current month | Should | Ready |
| R-10 | Empty, loading and error states | Must | Ready |

### 1.3 Management screen

One sidebar submenu entry per lookup (one page each). Lists are short and not paginated. Full spec: [settings-screen.md](settings-screen.md) (draft 2, 2026-11-24).

| ID | Feature | Priority | Status |
|---|---|---|---|
| S-01 | Categories: list, with "Uses envelopes" shown per category | Must | Ready |
| S-02 | Categories: add and rename | Must | Ready |
| S-03 | Categories: turn envelopes on or off (affects months opened afterwards) | Must | Ready |
| S-04 | Categories: delete, blocked while in use with the reason shown | Must | Ready |
| S-05 | Payment types: list, with "Has statement" shown per type | Must | Ready |
| S-06 | Payment types: add and rename | Must | Ready |
| S-07 | Payment types: turn "Has statement" on or off | Must | Ready |
| S-08 | Payment types: delete, blocked while in use | Must | Ready |
| S-09 | Banks: list, add, rename | Must | Ready |
| S-10 | Banks: delete, blocked while in use | Must | Ready |
| S-11 | Stores: list, add, rename | Must | Ready |
| S-12 | Stores: delete, blocked while in use | Must | Ready |
| S-13 | ~~Appearance: light or dark theme~~ | — | Dropped (2026-11-24) |
| S-14 | Duplicate names rejected with a clear message | Must | Ready |

---

## 2. Open items

### 2.1 Out of scope for now

| Item | Decided in | Notes |
|---|---|---|
| History screen: totals over time, envelope spend over time, an item over time, same month last year | UX brief §12 | First candidate for a later phase. Needs per-month totals from the backend (G-10) |
| Migrating past months from the spreadsheet: opening a past month that was never opened | Month spec §7 (Q-2) | Only past months that were never opened can't be opened. Opened past months accept new expenses and incomes and are editable, except envelopes (M-25) |
| Multiple users, sharing, authentication | UX brief §12 | |
| Push or email notifications | UX brief §12 | Warnings are in-app only |
| Currencies other than CAD | UX brief §12 | |
| Budget forecasting and goals | UX brief §12 | |
| Installment deferral (move a payment to the end of the plan) | UX brief §12 | Planned backend feature; design when it exists |
| Recurring bills that start in a future month | UX brief §12 | Planned backend feature; design when it exists |
| Remembering values in the expense form (store, payment type, bank, category) | Month spec §7 (Q-4, M-26) | Dropped on 2026-11-12: the form always opens empty |
| % of salary (per row, on the total row and in the summary) | Design review 2026-10-28 | Removed from the Month screen for now; to be addressed later. Salary is still flagged on incomes and the salary base is shown in the income footer |
| Summary cards for Unpaid and Envelopes | Design review 2026-10-28 | Removed; overdue bills are flagged on their rows only. Envelope spend lives in the Envelopes card |
| Sorting on the phone | Design review 2026-10-28 | The phone list has no headers and no sort control, so it always shows order of entry |

### 2.2 Unresolved questions

| ID | Question | Current behaviour | Blocks |
|---|---|---|---|

U-2 (do adding and deleting envelopes stay?) was resolved on 2026-11-16: they stay, and an envelope's budget can be edited from its details (M-22, M-23, T-33).

U-1 (marking a bill paid after its month ends) and BE-3 were resolved on 2026-11-10: the backend now lets expenses and incomes of past months be changed, so past months are edited like the current one (envelopes excepted, M-25). G-1 (undocumented 422 for past-month expenses) is resolved with it. U-3 (envelope rows in the table) was resolved on 2026-11-02: with server-side pagination, envelopes live only in the Envelopes card.

### 2.3 Backend gaps

| ID | Gap | Affects | Suggested fix |
|---|---|---|---|
| G-4 | ~~Does a new recurring expense also reach later months that are already opened?~~ **Resolved 2026-11-13:** yes, verified against the backend (a bill created in October appeared in the opened November) | M-16 | Align `docs/APIs/expense.md`, `recurring-expense.md` and `software_specification.md` (the spec is right; the API docs omit the backfill) |
| G-7 | ~~Lookup names: unique ignoring case or exact match?~~ **Resolved 2026-11-26:** ignoring case ("Food" and "food" are duplicates). The software specification and the API docs now say so | S-02, S-06, S-09, S-11, S-14 | None |
| G-9 | No endpoint lists installment plans, so plans can only be reached from their expense rows | M-19 | `GET /installment-groups`, if a list of plans is ever wanted |
| G-12 | `BudgetEnvelope` carries only `categoryId`, so the name of a category deleted after the envelope's month can't be shown (the same problem G-3 had for expenses) | M-04, M-08 | Return `category: { id, name }` on envelopes |
| G-13 | No way to tell whether a lookup is in use, so a delete is refused (409) only after the user confirms | S-04, S-08, S-10, S-12 | Return an `inUse` flag, or the count of active references, on each lookup |
| G-14 | ~~Unclear whether turning "Uses envelopes" off leaves existing envelopes alone~~ Resolved 2026-11-25: it does (checked against the real API) | S-03 | None |
| G-15 | No maximum length documented for lookup names | S-02, S-06, S-09, S-11 | State the limit in the API docs |
| G-16 | `GET /recurring-expenses` returns ids only (no nested `{ id, name }`) and no `monthsRunning` | R-01, R-03 | Return the nested objects and `monthsRunning` on templates, like on expenses. Until then the screen resolves names from the lookups and computes the count |

G-8 moved to BE-2, G-10 to BE-5, G-11 to BE-3. G-2 (plan size on expenses), G-3 (names of deleted lookups), G-5 (envelope spend) and G-6 (months running) were delivered by the backend on 2026-11-03: see [expense.md](../APIs/expense.md), [budget-envelope.md](../APIs/budget-envelope.md) and [recurring-expense.md](../APIs/recurring-expense.md).

### 2.4 BE API review

Backend API changes to review with the backend before or during the Month screen implementation.

| ID | Item | Today | Proposed change | Affects |
|---|---|---|---|---|
| BE-1 | Create the salary together with the month | `POST /budget-periods` creates the month and generates rows and envelopes, but not incomes. The frontend then sends one `POST /incomes` per salary, outside the backend's transaction | Accept the month's salary incomes in the `POST /budget-periods` body (for example `incomes: [{ description, amount, isSalary }]`) and create them in the same transaction. One request opens the month, and it never ends up opened without its salary | M-02 |
| BE-2 | Reactivate a cancelled recurring bill | The software specification says `cancelledAt` can be cleared to reactivate a bill; `PATCH /recurring-expenses/:id` doesn't allow setting it back to `null` | Allow `cancelledAt: null` on the PATCH (or add a reactivate action), and align the specification and the API docs. **Delivered 2026-12-08**: `cancelledAt: null` reactivates the bill, and a bill with a soft-deleted category, payment type, bank or store (or a soft-deleted bill) answers 404. Documented in [recurring-expense.md](../APIs/recurring-expense.md) | R-07 |
| BE-4 | Sort expenses by category and payment type | `GET /expenses` now sorts across pages by `description`, `amount`, `purchasedAt`, `dueAt`, `paidAt`, `installmentNumber`, `createdAt`, `updatedAt`. It has no key for the category and payment type **names** (expenses only carry their ids) | Add `sortBy` values for the category and payment type names. **Delivered 2026-11-03** as `categoryName` and `paymentTypeName`, documented in [expense.md](../APIs/expense.md); the same change made the `description` sort case-insensitive. Details: [t-06-backend-requirements.md](t-06-backend-requirements.md) | M-06 (Category and Payment headers) |
| BE-5 | Totals across months | `GET /expenses` returns `totalAmount` for the month, which covers the Month screen's Expenses card. Comparing months (History) would still need one request per month | A summary endpoint for a range of months, when History is picked up | History |
| BE-6 | Don't change paid payments when changing a plan's amount (requested 2026-11-16) | `PATCH /installment-groups/:id` rewrites `amount` on every payment whose month is the current UTC month or later, paid or not (`updateMany` in `prisma-installment-group.repository.ts` filters only on the group and the month) | If the current month's payment is already paid, change only the next month onwards; if it isn't paid, change from the current month onwards. **To decide:** (a) never change a paid payment, which gives that rule for monthly plans and also covers two payments in one month (14-day interval) and payments paid in advance (recommended), or (b) the literal rule, skipping the current month only when its payment is paid. Also worth returning which months changed, so the toast can name them. Update `docs/APIs/installment-group.md` | M-19, T-31 (confirmation wording, which today says "{current month} and later") |
