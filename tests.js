// The 8 given tests. Do not change them. Add your own at the bottom.
function p(n) { return { name: "Patient " + n, phone: "0300-" + n }; }
function clinic(n) { const c = createClinic({ limit: 3 }); for (let i = 1; i <= n; i++) accepted(c.book(p(i)), "Booking " + i); return c; }
function statusOf(c, token) { const t = c.getTokens().find(x => x.token === token); return t ? t.status : "missing"; }

test("T1 (R1) The first patient gets token 1", () => {
  const r = clinic(0).book(p(1)); accepted(r); equal(r.token, 1, "Token");
});
test("T2 (R1) The second patient gets token 2", () => {
  const r = clinic(1).book(p(2)); accepted(r); equal(r.token, 2, "Token");
});
test("T3 (R2) The same phone cannot have two waiting tokens", () => {
  const c = clinic(1); refused(c.book(p(1))); equal(c.getTokens().length, 1, "Number of tokens");
});
test("T4 (R3) With a limit of 3, the fourth booking is refused", () => {
  const c = clinic(3); refused(c.book(p(4))); equal(c.getTokens().length, 3, "Number of tokens");
});
test("T5 (R4) Token 2 can be cancelled", () => {
  const c = clinic(3); accepted(c.cancel(2)); equal(statusOf(c, 2), "cancelled", "Status");
});
test("T6 (R3, R4) After token 2 is cancelled, the next booking gets token 4, not 2", () => {
  const c = clinic(3); refused(c.book(p(4)), "Booking when full"); c.cancel(2); const r = c.book(p(4)); accepted(r); equal(r.token, 4, "Token");
});
test("T7 (R5) Call next picks the lowest waiting token", () => {
  const c = clinic(3); c.cancel(1); const r = c.callNext(); accepted(r); equal(r.token, 2, "Token"); equal(statusOf(c, 2), "called", "Status");
});
test("T8 (R6) Nobody waiting gives a clear message", () => {
  refused(clinic(0).callNext());
});

// MY TESTS (write these after the client change)

test("T9 (R8) Skipping a called token marks it skipped and keeps its details", () => {
  const c = clinic(2); c.callNext(); const before = c.getTokens().find(x => x.token === 1);
  accepted(c.skip(1)); const after = c.getTokens().find(x => x.token === 1);
  equal(after.status, "skipped", "Status"); equal(after.token, before.token, "Token"); equal(after.name, before.name, "Name"); equal(after.phone, before.phone, "Phone");
});
test("T10 (R8, R6) Skipping a waiting token is refused with a clear message", () => {
  const c = clinic(2); const before = JSON.stringify(c.getTokens());
  const r = c.skip(1); refused(r); equal(r.error, "Only a called patient can be skipped.", "Error");
  equal(JSON.stringify(c.getTokens()), before, "Tokens unchanged");
});
test("T11 (R8, R6) Skipping a cancelled token is refused and changes nothing", () => {
  const c = clinic(2); c.cancel(1); const before = JSON.stringify(c.getTokens());
  const r = c.skip(1); refused(r); equal(r.error, "Token already cancelled.", "Error");
  equal(JSON.stringify(c.getTokens()), before, "Tokens unchanged");
});
test("T12 (R8, R6) Skipping a missing token is refused and changes nothing", () => {
  const c = clinic(2); const before = JSON.stringify(c.getTokens());
  const r = c.skip(99); refused(r); equal(r.error, "Token not found.", "Error");
  equal(JSON.stringify(c.getTokens()), before, "Tokens unchanged");
});
test("T13 (R8, R6) Skipping an already skipped token is refused", () => {
  const c = clinic(2); c.callNext(); accepted(c.skip(1)); const before = JSON.stringify(c.getTokens());
  const r = c.skip(1); refused(r); equal(r.error, "Token already skipped.", "Error");
  equal(JSON.stringify(c.getTokens()), before, "Tokens unchanged");
});
test("T14 (R5, R8) Call next ignores skipped tokens", () => {
  const c = clinic(3); c.callNext(); accepted(c.skip(1));
  const r = c.callNext(); accepted(r); equal(r.token, 2, "Token");
  equal(statusOf(c, 1), "skipped", "Skipped status"); equal(statusOf(c, 2), "called", "Status");
});
test("T15 (R2, R3, R8) A skipped phone can book again and skipped tokens count toward the limit", () => {
  const c = clinic(2); c.callNext(); accepted(c.skip(1));
  const again = c.book(p(1)); accepted(again); equal(again.token, 3, "Token");
  refused(c.book(p(4)), "Booking when full"); equal(c.getTokens().length, 3, "Number of tokens");
});
test("T16 (R7, R8) Restored skipped tokens keep their status and numbering continues", () => {
  const c = createClinic({ limit: 3, tokens: [
    { token: 1, name: "Gone", phone: "0300-1", status: "skipped" },
    { token: 2, name: "Here", phone: "0300-2", status: "waiting" }
  ] });
  equal(statusOf(c, 1), "skipped", "Restored status");
  const r = c.book({ name: "Next", phone: "0300-3" }); accepted(r); equal(r.token, 3, "Token");
});
