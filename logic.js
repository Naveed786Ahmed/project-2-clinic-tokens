// logic.js: clinic rules only. No DOM or localStorage access.

function createClinic({ limit = 20, tokens = [] } = {}) {
  const allowedStatuses = ["waiting", "called", "cancelled", "skipped"];
  const seenNumbers = new Set();
  const savedTokens = Array.isArray(tokens) ? tokens : null;
  const isValidToken = item => {
    const valid =
      item !== null &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      Number.isInteger(item.token) &&
      item.token > 0 &&
      typeof item.name === "string" &&
      item.name.trim() !== "" &&
      typeof item.phone === "string" &&
      item.phone.trim() !== "" &&
      allowedStatuses.includes(item.status) &&
      !seenNumbers.has(item.token);

    if (valid) seenNumbers.add(item.token);
    return valid;
  };

  const canRestore = savedTokens !== null && savedTokens.every(isValidToken);
  const restoredTokens = canRestore
    ? savedTokens.map(item => ({
        token: item.token,
        name: item.name,
        phone: item.phone,
        status: item.status
      }))
    : [];

  const state = {
    limit: limit,
    tokens: restoredTokens
  };

  function nextTokenNumber() {
    let highest = 0;
    for (const item of state.tokens) {
      if (item.token > highest) highest = item.token;
    }
    return highest + 1;
  }

  function book({ name, phone } = {}) {
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanPhone = typeof phone === "string" ? phone.trim() : "";

    if (!cleanName) {
      return { ok: false, error: "Patient name is required." };
    }
    if (!cleanPhone) {
      return { ok: false, error: "Phone number is required." };
    }

    const hasWaitingToken = state.tokens.some(
      item => item.phone === cleanPhone && item.status === "waiting"
    );
    if (hasWaitingToken) {
      return { ok: false, error: "This phone number already has a waiting token." };
    }

    const activeCount = state.tokens.filter(item => item.status !== "cancelled").length;
    if (activeCount >= state.limit) {
      return { ok: false, error: "Daily limit reached. No more tokens can be booked today." };
    }

    const token = nextTokenNumber();
    state.tokens.push({
      token: token,
      name: cleanName,
      phone: cleanPhone,
      status: "waiting"
    });

    return { ok: true, token: token };
  }

  function cancel(token) {
    const item = state.tokens.find(entry => entry.token === token);
    if (!item) {
      return { ok: false, error: "Token not found." };
    }
    if (item.status === "called") {
      return { ok: false, error: "Token already called." };
    }
    if (item.status === "cancelled") {
      return { ok: false, error: "Token already cancelled." };
    }
    if (item.status === "skipped") {
      return { ok: false, error: "Token already skipped." };
    }

    item.status = "cancelled";
    return { ok: true };
  }

  function skip(token) {
    const item = state.tokens.find(entry => entry.token === token);
    if (!item) {
      return { ok: false, error: "Token not found." };
    }
    if (item.status === "waiting") {
      return { ok: false, error: "Only a called patient can be skipped." };
    }
    if (item.status === "cancelled") {
      return { ok: false, error: "Token already cancelled." };
    }
    if (item.status === "skipped") {
      return { ok: false, error: "Token already skipped." };
    }

    item.status = "skipped";
    return { ok: true };
  }

  function callNext() {
    let next = null;
    for (const item of state.tokens) {
      if (item.status === "waiting" && (next === null || item.token < next.token)) {
        next = item;
      }
    }

    if (next === null) {
      return { ok: false, error: "No patients waiting." };
    }

    next.status = "called";
    return { ok: true, token: next.token };
  }

  function getTokens() {
    return state.tokens.map(item => ({ ...item }));
  }

  return { book, cancel, skip, callNext, getTokens };
}
