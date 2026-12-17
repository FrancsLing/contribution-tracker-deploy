import { deleteMember, getDashboardSummary, listMembers } from "../services/collectionsService.js";
import { clearOfflineNotice, renderOfflineNotice } from "../components/load-components.js";
import { isOfficerOrAdmin } from "../services/sessionService.js";
import {
  escapeHtml,
  formatPeso,
  isOfflineError,
  renderSectionCards,
  waitForShell,
} from "./ui_helpers.js";

let members = [];

function prefillContributionModal(member) {
  if (!member) return;
  const nameInput = document.getElementById("contribStudentName");
  const idInput = document.getElementById("contribStudentId");
  const sectionSelect = document.getElementById("contribSection");
  const amountInput = document.getElementById("contribAmount");
  const dateInput = document.getElementById("contribDate");

  if (nameInput instanceof HTMLInputElement) nameInput.value = member.fullName || "";
  if (idInput instanceof HTMLInputElement) idInput.value = member.studentId || "";
  if (sectionSelect instanceof HTMLSelectElement && member.section) {
    sectionSelect.value = member.section;
  }
  if (amountInput instanceof HTMLInputElement) {
    const remaining = Number(member.remainingAmount || 0);
    amountInput.value = remaining > 0 ? String(remaining) : "";
  }
  if (dateInput instanceof HTMLInputElement) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }
}

function drawMembers() {
  const rowsEl = document.getElementById("memberRows");
  if (!rowsEl) return;

  const canManage = isOfficerOrAdmin();

  rowsEl.innerHTML =
    members
      .map(member => {
        const target = Number(member.targetAmount || 0);
        const paid = Number(member.paidAmount || 0);
        const remaining = Number(member.remainingAmount ?? Math.max(0, target - paid));
        const status = member.status || (paid >= target && target > 0 ? "Paid" : paid > 0 ? "Partial" : "Unpaid");

        let statusClass = "unpaid";
        let statusLabel = status === "Partial" ? "Kulang / Partial" : status;
        if (member.overdue) {
          statusClass = "late";
          statusLabel = "Overdue";
        } else if (status === "Paid") {
          statusClass = "paid";
        } else if (status === "Unpaid") {
          statusClass = "late";
        }

        const rowClass = member.overdue ? ' class="row-overdue"' : "";
        const actionCell = `<td class="admin-only${canManage ? "" : " hidden"}"><div style="display:flex;gap:6px"><button type="button" class="btn secondary small" data-modal-open="contributionModal" data-member-id="${escapeHtml(member.id)}">Record</button><button type="button" class="btn danger small" data-delete-member-id="${escapeHtml(member.id)}" data-delete-label="${escapeHtml(member.fullName)}">Delete</button></div></td>`;

        return `<tr${rowClass}><td><strong>${escapeHtml(member.fullName)}</strong><div class="muted">${escapeHtml(member.studentId)}</div></td><td>${escapeHtml(member.section)}</td><td>${formatPeso(target)}</td><td class="money">${formatPeso(paid)}</td><td class="money">${formatPeso(remaining)}</td><td><span class="status ${statusClass}">${escapeHtml(statusLabel)}</span></td>${actionCell}</tr>`;
      })
      .join("") || `<tr><td colspan="${canManage ? 7 : 6}" class="empty">No students match your filters.</td></tr>`;
}

async function loadMembers() {
  const search = (document.getElementById("memberSearch")?.value || "").trim();
  const section = document.getElementById("sectionFilter")?.value || "all";
  const status = document.getElementById("statusFilter")?.value || "all";
  const sort = document.getElementById("sortFilter")?.value || "name";

  try {
    const [memberList, summary] = await Promise.all([
      listMembers({ search, section, status, sort }),
      getDashboardSummary(),
    ]);
    members = Array.isArray(memberList) ? memberList : [];
    renderSectionCards(document.getElementById("sectionCards2"), summary?.sections || []);
    clearOfflineNotice();
  } catch (error) {
    members = [];
    renderSectionCards(document.getElementById("sectionCards2"), []);
    if (isOfflineError(error)) {
      renderOfflineNotice(loadMembers);
    }
  }

  drawMembers();
}

document.addEventListener("click", async event => {
  const deleteBtn =
    event.target instanceof Element
      ? event.target.closest("button[data-delete-member-id]")
      : null;
  if (deleteBtn instanceof HTMLButtonElement) {
    if (deleteBtn.disabled) return;
    const memberId = deleteBtn.getAttribute("data-delete-member-id");
    const label = deleteBtn.getAttribute("data-delete-label") || "this member";
    if (!memberId || !window.confirm(`Delete member record for "${label}"?`)) return;

    deleteBtn.disabled = true;
    try {
      await deleteMember(memberId);
      window.dispatchEvent(new CustomEvent("psits:data-changed"));
    } catch (error) {
      window.alert(error?.message || "Unable to delete member record.");
      deleteBtn.disabled = false;
    }
    return;
  }

  const trigger =
    event.target instanceof Element
      ? event.target.closest('[data-modal-open="contributionModal"][data-member-id]')
      : null;
  if (!trigger) return;

  const memberId = trigger.getAttribute("data-member-id");
  const member = members.find(item => String(item.id) === String(memberId));
  prefillContributionModal(member);
});

await waitForShell();
await loadMembers();

document.getElementById("memberSearch")?.addEventListener("input", loadMembers);
["sectionFilter", "statusFilter", "sortFilter"].forEach(id => {
  document.getElementById(id)?.addEventListener("change", loadMembers);
});

window.addEventListener("psits:data-changed", loadMembers);
window.addEventListener("psits:session-change", drawMembers);
