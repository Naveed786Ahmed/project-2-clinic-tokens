// ui.js: connects the page to logic.js. No clinic rules belong here.

const STORAGE_KEY = "clinicTokens";

function loadTokens() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveTokens() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clinic.getTokens()));
  } catch (error) {
    // Keep the page usable for this visit if storage is unavailable.
  }
}

const clinic = createClinic({ tokens: loadTokens() });

const bookForm = document.getElementById("book-form");
const nameInput = document.getElementById("patient-name");
const phoneInput = document.getElementById("patient-phone");
const callNextButton = document.getElementById("call-next");
const tokenList = document.getElementById("token-list");
const messageArea = document.getElementById("message");

function showMessage(text, type) {
  messageArea.textContent = text;
  messageArea.className = type ? "message message--" + type : "message";
}

function renderTokens() {
  const tokens = clinic.getTokens();
  tokenList.innerHTML = "";

  if (tokens.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "empty";
    cell.textContent = "No tokens booked yet.";
    row.appendChild(cell);
    tokenList.appendChild(row);
    return;
  }

  for (const item of tokens) {
    const row = document.createElement("tr");

    const numberCell = document.createElement("td");
    numberCell.textContent = item.token;

    const nameCell = document.createElement("td");
    nameCell.textContent = item.name;

    const phoneCell = document.createElement("td");
    phoneCell.textContent = item.phone;

    const statusCell = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.className = "status status--" + item.status;
    statusBadge.textContent = item.status;
    statusCell.appendChild(statusBadge);

    const actionCell = document.createElement("td");
    if (item.status === "waiting") {
      const cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.className = "button button--cancel";
      cancelButton.dataset.token = item.token;
      cancelButton.dataset.action = "cancel";
      cancelButton.textContent = "Cancel";
      actionCell.appendChild(cancelButton);
    } else if (item.status === "called") {
      const skipButton = document.createElement("button");
      skipButton.type = "button";
      skipButton.className = "button button--skip";
      skipButton.dataset.token = item.token;
      skipButton.dataset.action = "skip";
      skipButton.textContent = "Skip";
      actionCell.appendChild(skipButton);
    } else {
      actionCell.textContent = "-";
    }

    row.appendChild(numberCell);
    row.appendChild(nameCell);
    row.appendChild(phoneCell);
    row.appendChild(statusCell);
    row.appendChild(actionCell);
    tokenList.appendChild(row);
  }
}

bookForm.addEventListener("submit", event => {
  event.preventDefault();

  const result = clinic.book({
    name: nameInput.value,
    phone: phoneInput.value
  });

  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  showMessage("Token " + result.token + " booked for " + nameInput.value.trim() + ".", "success");
  saveTokens();
  bookForm.reset();
  nameInput.focus();
  renderTokens();
});

callNextButton.addEventListener("click", () => {
  const result = clinic.callNext();

  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  showMessage("Token " + result.token + " called.", "success");
  saveTokens();
  renderTokens();
});

tokenList.addEventListener("click", event => {
  const actionButton = event.target.closest("button[data-token]");
  if (!actionButton) return;

  const token = Number(actionButton.dataset.token);
  const isSkip = actionButton.dataset.action === "skip";
  const result = isSkip ? clinic.skip(token) : clinic.cancel(token);

  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  showMessage("Token " + token + (isSkip ? " skipped." : " cancelled."), "success");
  saveTokens();
  renderTokens();
});

showMessage("Enter a patient's name and phone number to book a token.");
renderTokens();
