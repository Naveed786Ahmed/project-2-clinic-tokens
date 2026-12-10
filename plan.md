# plan.md: HOW we will build it

## Files
(What does each file do?)
- `index.html`: the page structure only. Contains the booking form (name, phone), a Call Next button, a message area, and a token list area. Loads scripts with normal `<script>` tags (not modules) in order: `logic.js`, then `ui.js` (for the app page). `tests.html` loads `test-tool.js`, `logic.js`, `tests.js`.
- `logic.js`: the rules only. No DOM access, no `localStorage`, no alerts. Exposes `createClinic(...)` and the required methods used by tests/UI.
- `ui.js` (to be created during implementation): connects the page to `logic.js`. Handles button/form events (including skip), renders tokens/statuses/messages, and saves/loads the complete token list in `localStorage`.
- `style` (inside `index.html` or a small CSS section/file if needed later, but keep it simple): simple, clean layout and status indicators. No build tools or libraries.
- `tests.js`: given tests T1-T8 (do not touch) plus our own tests added at the bottom when needed.
- `test-tool.js` / `tests.html`: test runner files; do not touch.

## Data
(What do we save, and what does it look like?)
- In memory (inside `createClinic`): an array of token objects in creation order.
- Token object shape: `{ token: 1, name: "Ali", phone: "0300-123", status: "waiting" }`
- Allowed statuses: `"waiting"`, `"called"`, `"cancelled"`, `"skipped"`.
- `limit`: number, default `20` (tests may pass a smaller limit, e.g. 3).
- Token counter: derived so the next token is always `max(existing token numbers) + 1` (or 1 if none). This prevents reusing cancelled or skipped numbers after refresh or gaps.
- `localStorage` (handled by `ui.js`, not `logic.js`): store the complete token list as JSON under a single key (planned key name: `clinicTokens`).
- On page load, `ui.js` reads and parses `clinicTokens`; if valid array data exists, pass it to `createClinic({ tokens })`; if missing/corrupted, start with an empty list.

## Functions
(Which function follows which rule?)
- `createClinic({ limit, tokens } = {})` (R1-R8 support)
  - Sets default limit to 20 when not provided.
  - Restores from `tokens` when provided (used for R7 persistence restore), including tokens with status `skipped`.
  - Keeps internal state private and returns the API below.
- `book({ name, phone })` (R1, R2, R3, R4, R6, R7 support)
  - Trims `name` and `phone` (leading/trailing only).
  - Validates required non-empty name/phone (R1). If invalid: `{ ok: false, error: "..." }`, no change.
  - Checks duplicate waiting token for same trimmed phone (R2). If found: refused, no change. A called, cancelled or skipped token does not block rebooking.
  - Counts non-cancelled tokens (`waiting` + `called` + `skipped`) against limit (R3). If at/over limit: refused, no change.
  - Creates next token number (`max + 1`) and stores `{ token, name, phone, status: "waiting" }` (R1, R4 number never reused; cancelled and skipped numbers are never reused).
  - Returns `{ ok: true, token: <number> }`.
- `cancel(token)` (R4, R6, R8)
  - Finds token by number.
  - If not found: `{ ok: false, error: "Token not found." }` (clear message), no change.
  - If already called: `{ ok: false, error: "Token already called." }`, no change.
  - If already cancelled: `{ ok: false, error: "Token already cancelled." }`, no change.
  - If already skipped: `{ ok: false, error: "Token already skipped." }`, no change.
  - If waiting: mark `cancelled`, return `{ ok: true }`. Number is never reused.
- `callNext()` (R5, R6, R8)
  - Finds waiting tokens and selects the one with the lowest token number (R5). Called, cancelled and skipped tokens are ignored.
  - If none waiting: `{ ok: false, error: "No patients waiting." }`, no change (R6).
  - Marks selected token as `called` and returns `{ ok: true, token: <number> }`.
- `skip(token)` (R8, R6)
  - Finds token by number.
  - If not found: `{ ok: false, error: "Token not found." }`, no change.
  - If waiting: `{ ok: false, error: "Only a called patient can be skipped." }`, no change.
  - If already cancelled: `{ ok: false, error: "Token already cancelled." }`, no change.
  - If already skipped: `{ ok: false, error: "Token already skipped." }`, no change.
  - If called: mark `skipped`, return `{ ok: true }`. Token number, patient name and phone stay unchanged.
- `getTokens()` (supports UI/tests, reflects R1-R8 state)
  - Returns a copy of the token list (array of token objects) so outside code cannot mutate internal state directly.
- `ui.js` functions (planned, R6, R7, R8 and UI behavior)
  - Load/save helpers: read complete token list from `localStorage`, write after every successful state change, including a successful skip.
  - Render helpers: show message area text and token list with visible status indicators, including a `skipped` badge.
  - Event handlers: book form submit, cancel action, skip action, call next button. Cancel is shown only for waiting tokens; Skip is shown only for called tokens. On refused result, show `result.error` and do not alter stored state.

## How we will test
- Run the provided tests by opening `tests.html` in a browser (uses `test-tool.js`, `logic.js`, `tests.js`).
- Automated/given tests (must pass, unchanged): T1-T8 cover R1-R6 core behavior and key edge cases (token numbering, duplicate waiting phone, limit, cancel, cancelled-number-not-reused, call-next lowest waiting, no-patients-waiting message presence).
- Add our own R8 tests in `tests.js` (bottom, "MY TESTS") when implementing the client change stage; keep them compatible with the existing test tool. Planned R8 tests T9-T16 cover skip success, skip refusals with no state change, call-next ignoring skipped tokens, skipped tokens not cancellable, skipped tokens counting toward the limit, and restoring skipped tokens with numbering continuing at highest + 1.
- Manual checks (browser, `index.html`):
  - R1: book with valid name/phone -> token appears as waiting; empty/whitespace name or phone -> clear error, no new token.
  - R2: same trimmed phone cannot book twice while waiting; after call/cancel/skip, same phone can book again.
  - R3: after 20 non-cancelled tokens (including skipped), booking is refused with clear message; cancelling one waiting token allows a new booking.
  - R4: cancel waiting token works; cancelling missing/already called/already cancelled/already skipped shows the correct clear message; cancelled number is not reused.
  - R5: call next marks the lowest waiting token as called (including gaps); skipped tokens are ignored.
  - R6: refused actions and “no patients waiting” show clear messages and do not alter the list/status counts.
  - R7: create/cancel/skip/call tokens, refresh page, confirm the complete token list and statuses (including skipped) restore; then book again and confirm numbering continues (no reuse).
  - R8: skip only a called token; skipping waiting/cancelled/skipped/missing is refused with the correct message and no state change; skipped tokens keep their number/name/phone, cannot be cancelled or called again, count toward the limit, and allow the same phone to book again.
- Rule-to-check coverage (every rule covered): R1 -> T1,T2 + manual booking validation; R2 -> T3 + manual rebook-after-called/cancelled/skipped; R3 -> T4,T6 + manual limit check including skipped; R4 -> T5,T6 + manual invalid-cancel messages including skipped; R5 -> T7 + manual gap/skipped case; R6 -> T8 + manual refused-message/no-state-change checks including skip refusals; R7 -> manual refresh/restore/localStorage check including skipped tokens; R8 -> T9-T16 + manual skip checks.