import { getDashboardSummary, listExpenses } from "../services/collectionsService.js";
import { clearOfflineNotice, renderOfflineNotice } from "../components/load-components.js";
import { escapeHtml, formatPeso, isOfflineError, waitForShell } from "./ui_helpers.js";

let expenses = [];

function renderReceiptCell(item) {
  if (item.proofUrl) {
    const label = escapeHtml(item.proofLabel || "Open receipt");
    return `<a href="${escapeHtml(item.proofUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }
  if (item.proofLabel) {
    return escapeHtml(item.proofLabel);
  }
  return "—";
}

function drawExpenses() {
  const rowsEl = document.getElementById("expenseRows");
  const gridEl = document.getElementById("receiptGrid");
  const section = document.getElementById("expenseFilter")?.value || "all";

  const filtered = expenses.filter(item => section === "all" || item.section === section);

  if (rowsEl) {
    rowsEl.innerHTML =
      filtered
        .map(
          item =>
            `<tr><td><strong>${escapeHtml(item.title)}</strong></td><td>${escapeHtml(item.purpose)}</td><td>${escapeHtml(item.section)}</td><td>${escapeHtml(item.date)}</td><td class="money">${formatPeso(item.amount)}</td><td>${renderReceiptCell(item)}</td></tr>`
        )
        .join("") || '<tr><td colspan="6" class="empty">No liquidation records found.</td></tr>';
  }

  if (gridEl) {
    const withProof = filtered.filter(item => item.proofUrl || item.proofLabel);
    gridEl.innerHTML =
      withProof
        .map(item => {
          const isImage =
            item.proofUrl &&
            (item.proofType?.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(item.proofUrl));
          const preview = isImage
            ? `<img src="${escapeHtml(item.proofUrl)}" alt="${escapeHtml(item.proofLabel || item.title)}">`
            : "🧾";
          const linkOrLabel = item.proofUrl
            ? `<a href="${escapeHtml(item.proofUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.proofLabel || "Open attachment")}</a>`
            : escapeHtml(item.proofLabel || "Attached reference");
          return `<div class="receipt"><div class="receipt-preview">${preview}</div><div class="receipt-info"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.date)} · ${formatPeso(item.amount)}</small><small>${linkOrLabel}</small></div></div>`;
        })
        .join("") || '<div class="card empty" style="grid-column:1/-1">No uploaded purchase evidence yet.</div>';
  }
}

function renderTotals(totals, expenseList) {
  const fundsReceived = document.getElementById("fundsReceived");
  const liquidatedExpenses = document.getElementById("liquidatedExpenses");
  const unliquidatedBalance = document.getElementById("unliquidatedBalance");
  const proofCount = document.getElementById("proofCount");

  const collected = Number(totals?.totalCollected || 0);
  const spent = Number(totals?.totalExpenses || 0);
  const balance = Number(totals?.remainingBalance ?? Math.max(0, collected - spent));
  const proofs = Number(
    totals?.proofCount ?? expenseList.filter(item => item.proofUrl || item.proofLabel).length
  );

  if (fundsReceived) fundsReceived.textContent = formatPeso(collected);
  if (liquidatedExpenses) liquidatedExpenses.textContent = formatPeso(spent);
  if (unliquidatedBalance) unliquidatedBalance.textContent = formatPeso(balance);
  if (proofCount) proofCount.textContent = String(proofs);
}

async function loadLiquidation() {
  try {
    const [expenseList, summary] = await Promise.all([listExpenses(), getDashboardSummary()]);
    expenses = Array.isArray(expenseList) ? expenseList : [];
    renderTotals(summary?.totals, expenses);
    clearOfflineNotice();
  } catch (error) {
    expenses = [];
    renderTotals(null, []);
    if (isOfflineError(error)) {
      renderOfflineNotice(loadLiquidation);
    }
  }
  drawExpenses();
}

await waitForShell();
await loadLiquidation();

document.getElementById("expenseFilter")?.addEventListener("change", drawExpenses);
window.addEventListener("psits:data-changed", loadLiquidation);
