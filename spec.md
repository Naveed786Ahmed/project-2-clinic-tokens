# spec.md: WHAT we are building

## Goal
Build a simple one-day Clinic Tokens web page for a small clinic so staff can give patients token numbers and call them in order. This reduces crowding and arguments at the desk.

## Features
- Book a token by entering a patient's name and phone number.
- Show a clear message when a booking or action is accepted or refused.
- Cancel a token.
- Skip an absent patient after calling them.
- Call the next patient.
- Show all tokens with their status: `waiting`, `called`, `cancelled`, or `skipped`.
- Keep token data after refreshing the page (same day).
- Use a simple, clean interface with a booking form, a Call Next button, a token list, status indicators, and a message area.

## Rules
(Use the same numbers as client-brief.md.)
- R1: A booking needs a name and a phone number. Both are required and must not be empty after trimming leading/trailing whitespace. No strict phone format validation is added. Tokens start at 1 and go up by 1.
- R2: One phone number cannot have two waiting tokens. Phone comparison uses the trimmed phone value (internal spaces/dashes are not removed). After a token is called, cancelled, or skipped, that phone number can book again.
- R3: The daily limit is 20 patients. The limit counts all non-cancelled tokens (`waiting` + `called` + `skipped`). Cancelled tokens do not count. Called and skipped patients do count.
- R4: Only a waiting token can be cancelled. A cancelled token stays cancelled and its number is never used again.
- R5: “Call next” picks the lowest waiting token number and marks it `called`. Called, cancelled, and skipped tokens are ignored.
- R6: If something is refused, or nobody is waiting, nothing changes and the page shows a clear message. Specific messages include: `No patients waiting.` when calling next with no waiting tokens; `Only a called patient can be skipped.` when skipping a waiting token; and clear messages for token not found, already called, already cancelled, and already skipped.
- R7: The data is still there after refreshing the page. The complete token list is stored in `localStorage` and restored when the page loads.
- R8: Only a token with status `called` can be skipped. Skipping changes its status to `skipped` and leaves its token number, patient name and phone unchanged. `Call next` ignores skipped tokens. Skipped tokens cannot be cancelled or called again. Skipped tokens count toward the daily limit (R3), and their phone number can book again (R2).

## Edge cases
(What can go wrong? What should the app do then?)
- Name or phone is missing, or only whitespace: refuse the booking, keep state unchanged, show a clear message.
- Name/phone have surrounding spaces (e.g. `"  Ali  "` / `" 0300 "`): trim leading/trailing whitespace before validation, storage, and duplicate checks.
- Phone has internal spaces/dashes (e.g. `0300-123 45`): keep them as entered after trimming ends; duplicate check uses this trimmed value.
- Same trimmed phone already has a `waiting` token: refuse the new booking, keep state unchanged, show a clear message.
- Limit reached (20 non-cancelled tokens total: `waiting`, `called` and `skipped`): refuse booking, keep state unchanged, show a clear message. A cancelled token frees capacity but does not reuse its number.
- Booking after cancelled tokens exist (e.g. token 2 cancelled, limit was reached): next booking gets a new number (next in sequence, never the cancelled number).
- Booking after a token is skipped: the same phone can book again, and the next booking gets a new number (next in sequence, never the skipped number).
- Cancel a token that does not exist: refuse with a clear “token not found” message, no state change.
- Cancel a token that is already called: refuse with a clear “already called” message, no state change.
- Cancel a token that is already cancelled: refuse with a clear “already cancelled” message, no state change.
- Cancel a token that is already skipped: refuse with `Token already skipped.`, no state change.
- Skip a token that does not exist: refuse with `Token not found.`, no state change.
- Skip a token that is waiting: refuse with `Only a called patient can be skipped.`, no state change.
- Skip a token that is already cancelled: refuse with `Token already cancelled.`, no state change.
- Skip a token that is already skipped: refuse with `Token already skipped.`, no state change.
- Skip a called token: change its status to `skipped`; its token number, patient name and phone stay unchanged.
- A skipped token cannot be cancelled and is ignored by `Call next`, so it cannot be called again.
- Call next when no tokens are waiting (empty list or all called/cancelled/skipped): refuse with `No patients waiting.`, no state change.
- Call next with gaps in waiting tokens (e.g. 1 cancelled, 2 waiting, 3 skipped, 4 waiting): pick token 2 (lowest waiting number).
- After page refresh: restored token list shows the same tokens/statuses (including `skipped`) and the next new booking continues from the highest issued token + 1.
- `localStorage` is missing/corrupted/unreadable: app starts safely with an empty token list (no crash) and shows the normal interface.

## Not included
(What are we NOT building?)
- Login, accounts, or staff roles.
- SMS/WhatsApp or any automatic notifications.
- Automatic new day reset, date tracking, or scheduling.
- Multi-day history or appointment management.
- Strict phone-number format validation.
- Removing internal spaces or dashes from phone numbers.
- Any backend, database, build step, or external library.

## Change log
- Version 1: first version based on client brief and agreed decisions.
- Version 2: added R8 (skip an absent patient), the `skipped` status, and its limit, rebooking and cancellation rules.
