import { getDashboardSummary } from "../services/collectionsService.js";
import { clearOfflineNotice, renderOfflineNotice } from "../components/load-components.js";
import {
  escapeHtml,
  formatPeso,
  isOfflineError,
  renderBarChart,
  waitForShell,
} from "./ui_helpers.js";

function renderReports(summary) {
  const totals = summary?.totals || {};
  const sections = Array.isArray(summary?.sections) ? summary.sections : [];
  const purposes = Array.isArray(summary?.purposes) ? summary.purposes : [];

  renderBarChart(document.getElementById("reportBarChart"), sections);

  const collected = Number(totals.totalCollected || 0);
  const spent = Number(totals.totalExpenses || 0);
  const balance = Number(totals.remainingBalance ?? Math.max(0, collected - spent));
  const spentPct = collected > 0 ? Math.min(100, Math.round((spent / collected) * 100)) : 0;

  const donut = document.getElementById("reportDonut");
  const donutPercent = document.getElementById("reportDonutPercent");
  const totalExpenses = document.getElementById("reportTotalExpenses");
  const remainingBalance = document.getElementById("reportRemainingBalance");

  if (donut) {
    donut.style.background =
      collected === 0
        ? "var(--surface-2)"
        : spentPct > 0
          ? `conic-gradient(var(--blue) 0 ${spentPct}%,#f2ae58 ${spentPct}% 100%)`
          : "#f2ae58";
  }
  if (donutPercent) donutPercent.innerHTML = `${spentPct}%<small>spent</small>`;
  if (totalExpenses) totalExpenses.textContent = formatPeso(spent);
  if (remainingBalance) remainingBalance.textContent = formatPeso(balance);

  const purposeRows = document.getElementById("purposeRows");
  if (purposeRows) {
    purposeRows.innerHTML =
      purposes
        .map(item => {
          const itemCollected = Number(item.collected || 0);
          const itemSpent = Number(item.spent || 0);
          const itemRemaining = Number(item.remaining ?? Math.max(0, itemCollected - itemSpent));
          const util = Math.max(
            0,
            Math.min(
              100,
              Math.round(
                Number(
                  item.utilization ?? (itemCollected > 0 ? (itemSpent / itemCollected) * 100 : 0)
                )
              )
            )
          );
          return `<tr><td><strong>${escapeHtml(item.purpose)}</strong></td><td>${formatPeso(itemCollected)}</td><td>${formatPeso(itemSpent)}</td><td>${formatPeso(itemRemaining)}</td><td>${util}%</td></tr>`;
        })
        .join("") || '<tr><td colspan="5" class="empty">No collection breakdown data yet.</td></tr>';
  }
}

async function loadReports() {
  try {
    const summary = await getDashboardSummary();
    clearOfflineNotice();
    renderReports(summary);
  } catch (error) {
    renderReports(null);
    if (isOfflineError(error)) {
      renderOfflineNotice(loadReports);
    }
  }
}

await waitForShell();
await loadReports();
window.addEventListener("psits:data-changed", loadReports);
