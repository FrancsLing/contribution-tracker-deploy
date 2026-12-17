import {
  decideOfficerRequest,
  listOfficerRequests,
  submitOfficerVerification,
} from "../services/collectionsService.js";
import { clearOfflineNotice, renderOfflineNotice } from "../components/load-components.js";
import { isOfficerOrAdmin } from "../services/sessionService.js";
import { escapeHtml, isOfflineError, waitForShell } from "./ui_helpers.js";

let requests = [];

function setVerifyStatus(message, isError = false) {
  const statusEl = document.getElementById("verifyOfficerStatus");
  if (!statusEl) return;
  statusEl.setAttribute("role", isError ? "alert" : "status");
  statusEl.setAttribute("aria-live", isError ? "assertive" : "polite");
  statusEl.className = isError ? "modal-status is-error" : "modal-status";
  statusEl.textContent = message;
  statusEl.hidden = false;
}

function renderCounts() {
  const pending = requests.filter(r => r.status === "pending");
  const approved = requests.filter(r => r.status === "approved");
  const rejected = requests.filter(r => r.status === "declined" || r.status === "rejected");
  const assignedSections = new Set(
    approved.map(r => String(r.section || "").trim()).filter(Boolean)
  );

  const pendingEl = document.getElementById("pendingCount");
  const authorizedEl = document.getElementById("authorizedCount");
  const sectionsEl = document.getElementById("sectionsCount");
  const rejectedEl = document.getElementById("rejectedCount");

  if (pendingEl) pendingEl.textContent = String(pending.length);
  if (authorizedEl) authorizedEl.textContent = String(approved.length);
  if (sectionsEl) sectionsEl.textContent = String(assignedSections.size);
  if (rejectedEl) rejectedEl.textContent = String(rejected.length);
}

function drawRequests() {
  const bodyEl = document.getElementById("officerRequestsBody");
  if (!bodyEl) return;

  const canManage = isOfficerOrAdmin();

  bodyEl.innerHTML =
    requests
      .map(item => {
        const status = String(item.status || "pending").toLowerCase();
        const statusClass =
          status === "approved" ? "paid" : status === "pending" ? "unpaid" : "late";
        const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

        let decisionCell = "—";
        if (status === "pending" && canManage) {
          decisionCell = `<div style="display:flex;gap:6px"><button type="button" class="btn primary small" data-request-id="${escapeHtml(item.id)}" data-decision="approved">Approve</button><button type="button" class="btn secondary small" data-request-id="${escapeHtml(item.id)}" data-decision="declined">Decline</button></div>`;
        }

        return `<tr><td><strong>${escapeHtml(item.fullName || "Applicant")}</strong></td><td>${escapeHtml(item.email)}</td><td>${escapeHtml(item.role || "Officer")}</td><td>${escapeHtml(item.section || "Department")}</td><td><span class="status ${statusClass}">${escapeHtml(statusLabel)}</span></td><td>${decisionCell}</td></tr>`;
      })
      .join("") || '<tr><td colspan="6" class="empty">No officer requests found.</td></tr>';
}

async function loadOfficerRequests() {
  try {
    const items = await listOfficerRequests();
    requests = Array.isArray(items) ? items : [];
    clearOfflineNotice();
  } catch (error) {
    requests = [];
    if (isOfflineError(error)) {
      renderOfflineNotice(loadOfficerRequests);
    }
  }

  renderCounts();
  drawRequests();
}

document.addEventListener("click", async event => {
  const element = event.target instanceof Element ? event.target : event.target?.parentElement;
  const button = element?.closest("button[data-request-id][data-decision]");
  if (!(button instanceof HTMLButtonElement) || button.disabled) return;

  const requestId = button.getAttribute("data-request-id");
  const decision = button.getAttribute("data-decision");
  if (!requestId || !decision) return;

  button.disabled = true;
  try {
    await decideOfficerRequest(requestId, decision);
    await loadOfficerRequests();
    window.dispatchEvent(new CustomEvent("psits:data-changed"));
  } catch (error) {
    setVerifyStatus(error?.message || "Unable to update officer request.", true);
    button.disabled = false;
  }
});

document.addEventListener("submit", async event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "verifyOfficerForm") return;

  event.preventDefault();
  if (!form.reportValidity()) return;

  const email = (document.getElementById("verifyEmail")?.value || "").trim();
  const verificationCode = (document.getElementById("verifyCode")?.value || "").trim();
  const role = document.getElementById("verifyRole")?.value || "Officer";

  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = true;

  try {
    await submitOfficerVerification({ email, verificationCode, role });
    setVerifyStatus("Officer verification request submitted.", false);
    form.reset();
    await loadOfficerRequests();
    window.dispatchEvent(new CustomEvent("psits:data-changed"));
  } catch (error) {
    setVerifyStatus(error?.message || "Unable to submit verification request.", true);
  } finally {
    if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = false;
  }
});

await waitForShell();
await loadOfficerRequests();

window.addEventListener("psits:data-changed", loadOfficerRequests);
window.addEventListener("psits:session-change", drawRequests);
