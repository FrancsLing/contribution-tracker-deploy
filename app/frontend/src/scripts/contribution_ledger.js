import { listLedgerTransactions } from "../services/collectionsService.js";
import { clearOfflineNotice, renderOfflineNotice } from "../components/load-components.js";
import { escapeHtml, formatPeso, isOfflineError, waitForShell } from "./ui_helpers.js";

let transactions = [];

function renderProofCell(item) {
  if (item.proofUrl) {
    const label = escapeHtml(item.proofLabel || "Open proof");
    return `<a href="${escapeHtml(item.proofUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }
  if (item.proofLabel) {
    return escapeHtml(item.proofLabel);
  }
  return "—";
}

function drawLedger() {
  const rowsEl = document.getElementById("ledgerRows");
  if (!rowsEl) return;

  rowsEl.innerHTML =
    transactions
      .map(item => {
        const isContribution = item.type === "Contribution";
        const amount = Number(item.amount || 0);
        const prefix = isContribution ? "" : "−";
        return `<tr><td><strong>${escapeHtml(item.title)}</strong></td><td><span class="status ${isContribution ? "paid" : "unpaid"}">${escapeHtml(item.type)}</span></td><td>${escapeHtml(item.section)}</td><td>${escapeHtml(item.purpose)}</td><td>${escapeHtml(item.date)}</td><td class="money">${prefix}${formatPeso(amount)}</td><td>${renderProofCell(item)}</td></tr>`;
      })
      .join("") || '<tr><td colspan="7" class="empty">No transactions found.</td></tr>';
}

async function loadLedger() {
  const search = (document.getElementById("ledgerSearch")?.value || "").trim();
  const type = document.getElementById("ledgerType")?.value || "all";
  const section = document.getElementById("ledgerSection")?.value || "all";
  const dateFrom = document.getElementById("dateFrom")?.value || "";
  const dateTo = document.getElementById("dateTo")?.value || "";

  try {
    const items = await listLedgerTransactions({ search, type, section, dateFrom, dateTo });
    transactions = Array.isArray(items) ? items : [];
    clearOfflineNotice();
  } catch (error) {
    transactions = [];
    if (isOfflineError(error)) {
      renderOfflineNotice(loadLedger);
    }
  }

  drawLedger();
}

await waitForShell();
await loadLedger();

["ledgerSearch", "ledgerType", "ledgerSection", "dateFrom", "dateTo"].forEach(id => {
  const element = document.getElementById(id);
  if (!element) return;
  const eventName = element.tagName === "INPUT" && element.type !== "date" ? "input" : "change";
  element.addEventListener(eventName, loadLedger);
});

window.addEventListener("psits:data-changed", loadLedger);
