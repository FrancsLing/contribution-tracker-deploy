import { getDashboardSummary } from "../services/collectionsService.js";
import { clearOfflineNotice, renderOfflineNotice } from "../components/load-components.js";
import {
  escapeHtml,
  formatPeso,
  isOfflineError,
  renderBarChart,
  renderSectionCards,
  waitForShell,
} from "./ui_helpers.js";

const EMPTY_SUMMARY = {
  drive: {
    title: "BSIT Department Contributions",
    subtitle: "No active collection period loaded",
    status: "Offline",
  },
  totals: {
    totalCollected: 0,
    totalExpenses: 0,
    remainingBalance: 0,
    studentsPaid: 0,
    totalStudents: 0,
    participationRate: 0,
    paidCount: 0,
    partialCount: 0,
    unpaidCount: 0,
  },
  sections: [],
};

function renderSummary(summary) {
  const drive = summary?.drive || EMPTY_SUMMARY.drive;
  const totals = summary?.totals || EMPTY_SUMMARY.totals;
  const sections = Array.isArray(summary?.sections) ? summary.sections : [];

  const driveTitle = document.getElementById("driveTitle");
  const driveMeta = document.getElementById("driveMeta");
  const driveStatusPill = document.getElementById("driveStatusPill");
  if (driveTitle) driveTitle.textContent = drive.title || "BSIT Department Contributions";
  if (driveMeta) {
    driveMeta.textContent =
      drive.subtitle ||
      [drive.period, drive.deadline ? `Deadline: ${drive.deadline}` : ""].filter(Boolean).join(" · ") ||
      "Collection period not configured";
  }
  if (driveStatusPill) {
    driveStatusPill.textContent = drive.status ? `● ${drive.status}` : "● Collection status";
  }

  const statCollected = document.getElementById("statCollected");
  const statExpenses = document.getElementById("statExpenses");
  const statBalance = document.getElementById("statBalance");
  const statStudentsPaid = document.getElementById("statStudentsPaid");
  const statParticipation = document.getElementById("statParticipation");

  if (statCollected) statCollected.textContent = formatPeso(totals.totalCollected);
  if (statExpenses) statExpenses.textContent = formatPeso(totals.totalExpenses);
  if (statBalance) statBalance.textContent = formatPeso(totals.remainingBalance);
  if (statStudentsPaid) {
    const paid = Number(totals.studentsPaid || 0);
    const total = Number(totals.totalStudents || 0);
    statStudentsPaid.innerHTML = `${paid} <small style="font-size:14px;color:var(--muted)">/ ${total}</small>`;
  }

  const rate = Math.max(0, Math.min(100, Math.round(Number(totals.participationRate || 0))));
  if (statParticipation) statParticipation.textContent = `${rate}% overall participation`;

  renderSectionCards(document.getElementById("sectionCards"), sections);
  renderBarChart(document.getElementById("dashboardBarChart"), sections);

  const overdueAlert = document.getElementById("overdueAlert");
  const overdueAlertText = document.getElementById("overdueAlertText");
  const overdueSections = sections.filter(sec => sec.overdue);
  if (overdueAlert) {
    if (overdueSections.length > 0 && overdueAlertText) {
      const names = overdueSections.map(sec => escapeHtml(sec.section)).join(", ");
      overdueAlertText.innerHTML = `<b>Needs attention:</b> ${names} ${overdueSections.length === 1 ? "has" : "have"} outstanding balances past deadline. Review unpaid records before the collection deadline.`;
      overdueAlert.hidden = false;
    } else {
      overdueAlert.hidden = true;
    }
  }

  const donutVisual = document.getElementById("donutVisual");
  const donutPercent = document.getElementById("donutPercent");
  const paidCountText = document.getElementById("paidCountText");
  const partialCountText = document.getElementById("partialCountText");
  const unpaidCountText = document.getElementById("unpaidCountText");

  if (donutVisual) {
    const totalStudents = Number(totals.totalStudents || 0);
    donutVisual.style.background =
      totalStudents === 0
        ? "var(--surface-2)"
        : rate > 0
          ? `conic-gradient(var(--blue) 0 ${rate}%,#f2ae58 ${rate}% 100%)`
          : "#f2ae58";
  }
  if (donutPercent) donutPercent.innerHTML = `${rate}%<small>paid</small>`;
  if (paidCountText) paidCountText.textContent = `${Number(totals.paidCount || 0)} students`;
  if (partialCountText) partialCountText.textContent = `${Number(totals.partialCount || 0)} students`;
  if (unpaidCountText) unpaidCountText.textContent = `${Number(totals.unpaidCount || 0)} students`;
}

async function loadDashboard() {
  try {
    const summary = await getDashboardSummary();
    clearOfflineNotice();
    renderSummary(summary);
  } catch (error) {
    renderSummary(EMPTY_SUMMARY);
    if (isOfflineError(error)) {
      renderOfflineNotice(loadDashboard);
    }
  }
}

await waitForShell();
await loadDashboard();
window.addEventListener("psits:data-changed", loadDashboard);
