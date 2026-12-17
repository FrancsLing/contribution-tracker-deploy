import { ApiOfflineError } from "../services/apiClient.js";

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatPeso(amount) {
  const num = Number(amount || 0);
  const abs = Number.isFinite(num) ? Math.abs(num) : 0;
  return "₱" + abs.toLocaleString("en-PH");
}

export function isOfflineError(error) {
  return error instanceof ApiOfflineError || Boolean(error?.isOffline) || error?.name === "ApiOfflineError";
}

export function waitForShell() {
  return window.__psitsShellReady
    ? window.__psitsShellReady.catch(() => {})
    : Promise.resolve();
}

export function renderSectionCards(container, sections) {
  if (!container) return;
  if (!Array.isArray(sections) || sections.length === 0) {
    container.innerHTML =
      '<div class="card empty" style="grid-column:1/-1">No section collection targets recorded yet.</div>';
    return;
  }

  container.innerHTML = sections
    .map(sec => {
      const target = Number(sec.target || 0);
      const collected = Number(sec.collected || 0);
      const unpaid = Number(sec.unpaid ?? Math.max(0, target - collected));
      const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
      const paidCount = Number(sec.paidCount || 0);
      const totalCount = Number(sec.totalCount || 0);
      const statusBadge = sec.overdue
        ? '<span class="status late">Overdue</span>'
        : pct >= 100
          ? '<span class="status paid">Complete</span>'
          : '<span class="status neutral">In progress</span>';

      return `<div class="card section-card"><div class="section-card-top"><h3>${escapeHtml(sec.section)}</h3>${statusBadge}</div><p>${paidCount} of ${totalCount} students paid</p><div class="progress"><span style="width:${pct}%"></span></div><div class="progress-meta"><span>Collected: <b>${formatPeso(collected)}</b></span><span>Unpaid: <b>${formatPeso(unpaid)}</b></span></div></div>`;
    })
    .join("");
}

export function renderBarChart(container, sections) {
  if (!container) return;
  const list = Array.isArray(sections) && sections.length > 0
    ? sections
    : ["2A", "2B", "2C", "2D", "2E"].map(label => ({ section: label, collected: 0, unpaid: 0 }));

  const maxAmount = Math.max(
    1,
    ...list.map(item => Math.max(Number(item.collected || 0), Number(item.unpaid || 0)))
  );

  container.innerHTML = list
    .map(item => {
      const collected = Number(item.collected || 0);
      const unpaid = Number(item.unpaid || 0);
      const collectedPct = collected > 0 ? Math.max(4, Math.round((collected / maxAmount) * 100)) : 0;
      const unpaidPct = unpaid > 0 ? Math.max(4, Math.round((unpaid / maxAmount) * 100)) : 0;
      const shortLabel = String(item.section || "").replace(/^BSIT[\s-]+/i, "");

      return `<div class="bar-group"><div class="bar-pair"><div class="bar" style="height:${collectedPct}%" title="Collected: ${formatPeso(collected)}"></div><div class="bar alt" style="height:${unpaidPct}%" title="Unpaid: ${formatPeso(unpaid)}"></div></div><span class="bar-label">${escapeHtml(shortLabel)}</span></div>`;
    })
    .join("");
}
