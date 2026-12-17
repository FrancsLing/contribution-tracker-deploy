import { ApiOfflineError, ApiHttpError } from "../services/apiClient.js";
import { isOfficerOrAdmin } from "../services/sessionService.js";
import {
  createCollectionDrive,
  createContribution,
  createExpense,
  createMember,
  deleteCollectionDrive,
  getCollectionDrive,
  getSelectedDriveId,
  setSelectedDriveId,
  updateCollectionDrive,
} from "../services/collectionsService.js";

const SECTION_GROUPS = [
  ["1st Year", ["BSIT-1A", "BSIT-1B", "BSIT-1C", "BSIT-1D", "BSIT-1E", "BSIT-1TAB"]],
  ["2nd Year", ["BSIT-2A", "BSIT-2B", "BSIT-2C", "BSIT-2D", "BSIT-2E", "BSIT-2F", "BSIT-2TAB"]],
  ["3rd Year", ["BSIT-3A", "BSIT-3B", "BSIT-3TAB"]],
  ["4th Year", ["BSIT-4A", "BSIT-4B", "BSIT-4TAB"]],
];

function sectionOptionsMarkup(includeDepartment = true) {
  const groups = SECTION_GROUPS.map(
    ([label, sections]) =>
      `<optgroup label="${label}">${sections
        .map(sec => `<option value="${sec}">${sec}</option>`)
        .join("")}</optgroup>`
  ).join("");
  return includeDepartment ? `${groups}<option value="Department">Department</option>` : groups;
}

function getModalsMarkup() {
  const today = new Date().toISOString().slice(0, 10);
  return `
<div class="modal-backdrop" id="contributionModal">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="contributionModalTitle" tabindex="-1">
    <div class="modal-head">
      <h3 id="contributionModalTitle">Record contribution</h3>
      <button type="button" class="close" data-modal-close="contributionModal" aria-label="Close">×</button>
    </div>
    <form id="contributionForm">
      <div class="modal-status" role="status" aria-live="polite" hidden></div>
      <div class="form-grid">
        <div class="form-group">
          <label for="contribStudentName">Student name</label>
          <input id="contribStudentName" name="studentName" required placeholder="e.g. Maria Santos">
        </div>
        <div class="form-group">
          <label for="contribStudentId">Student ID</label>
          <input id="contribStudentId" name="studentId" placeholder="e.g. 2024-01428">
        </div>
        <div class="form-group">
          <label for="contribSection">Section</label>
          <select id="contribSection" name="section">${sectionOptionsMarkup(true)}</select>
        </div>
        <div class="form-group">
          <label for="contribAmount">Amount (₱)</label>
          <input id="contribAmount" name="amount" type="number" min="1" step="0.01" required placeholder="250">
        </div>
        <div class="form-group">
          <label for="contribPurpose">Purpose</label>
          <input id="contribPurpose" name="purpose" required placeholder="e.g. Departmental shirt">
        </div>
        <div class="form-group">
          <label for="contribDate">Date</label>
          <input id="contribDate" name="date" type="date" required value="${today}">
        </div>
        <div class="form-group full">
          <label for="contribProof">Receipt / reference note (optional)</label>
          <input id="contribProof" name="proofLabel" placeholder="e.g. OR #1042">
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-modal-close="contributionModal">Cancel</button>
        <button type="submit" class="btn primary">Save contribution</button>
      </div>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="expenseModal">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="expenseModalTitle" tabindex="-1">
    <div class="modal-head">
      <h3 id="expenseModalTitle">Log expense / liquidation</h3>
      <button type="button" class="close" data-modal-close="expenseModal" aria-label="Close">×</button>
    </div>
    <form id="expenseForm">
      <div class="modal-status" role="status" aria-live="polite" hidden></div>
      <div class="form-grid">
        <div class="form-group full">
          <label for="expenseTitle">Expense / item</label>
          <input id="expenseTitle" name="title" required placeholder="e.g. Sound system rental">
        </div>
        <div class="form-group">
          <label for="expensePurpose">Purpose</label>
          <input id="expensePurpose" name="purpose" required placeholder="e.g. IT Week event">
        </div>
        <div class="form-group">
          <label for="expenseSection">Tagged to</label>
          <select id="expenseSection" name="section"><option value="Department">Department</option>${sectionOptionsMarkup(false)}</select>
        </div>
        <div class="form-group">
          <label for="expenseAmount">Amount spent (₱)</label>
          <input id="expenseAmount" name="amount" type="number" min="1" step="0.01" required placeholder="1500">
        </div>
        <div class="form-group">
          <label for="expenseDate">Date</label>
          <input id="expenseDate" name="date" type="date" required value="${today}">
        </div>
        <div class="form-group full">
          <label for="expenseProofLabel">Receipt reference (optional)</label>
          <input id="expenseProofLabel" name="proofLabel" placeholder="e.g. Official Receipt #882">
        </div>
        <div class="form-group full">
          <label for="expenseProofFile">Receipt attachment (optional)</label>
          <input id="expenseProofFile" name="proofFile" type="file" accept="image/*,.pdf">
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-modal-close="expenseModal">Cancel</button>
        <button type="submit" class="btn primary">Save expense</button>
      </div>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="memberModal">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="memberModalTitle" tabindex="-1">
    <div class="modal-head">
      <h3 id="memberModalTitle">Add member</h3>
      <button type="button" class="close" data-modal-close="memberModal" aria-label="Close">×</button>
    </div>
    <form id="memberForm">
      <div class="modal-status" role="status" aria-live="polite" hidden></div>
      <div class="form-grid">
        <div class="form-group full">
          <label for="memberFullName">Full name</label>
          <input id="memberFullName" name="fullName" required placeholder="e.g. Juan Dela Cruz">
        </div>
        <div class="form-group">
          <label for="memberStudentId">Student ID</label>
          <input id="memberStudentId" name="studentId" required placeholder="e.g. 2024-01428">
        </div>
        <div class="form-group">
          <label for="memberSection">Section</label>
          <select id="memberSection" name="section">${sectionOptionsMarkup(false)}</select>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-modal-close="memberModal">Cancel</button>
        <button type="submit" class="btn primary">Add member</button>
      </div>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="targetModal">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="targetModalTitle" tabindex="-1">
    <div class="modal-head">
      <h3 id="targetModalTitle">Configure target &amp; deadline</h3>
      <button type="button" class="close" data-modal-close="targetModal" aria-label="Close">×</button>
    </div>
    <form id="targetForm">
      <div class="modal-status" role="status" aria-live="polite" hidden></div>
      <div class="form-grid">
        <div class="form-group full">
          <label for="driveTitleInput">Drive title</label>
          <input id="driveTitleInput" name="title" required placeholder="e.g. BSIT Department Contributions">
        </div>
        <div class="form-group full">
          <label for="drivePurposeInput">Purpose</label>
          <input id="drivePurposeInput" name="purpose" required placeholder="e.g. Departmental shirt &amp; event dues">
        </div>
        <div class="form-group">
          <label for="driveTargetAmount">Target amount (₱)</label>
          <input id="driveTargetAmount" name="targetAmount" type="number" min="1" step="0.01" required placeholder="500">
        </div>
        <div class="form-group">
          <label for="driveDeadlineInput">Deadline</label>
          <input id="driveDeadlineInput" name="deadline" type="date" required value="${today}">
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn danger" id="deleteDriveBtn" style="margin-right:auto" hidden>Delete period</button>
        <button type="button" class="btn secondary" data-modal-close="targetModal">Cancel</button>
        <button type="submit" class="btn primary">Save target</button>
      </div>
    </form>
  </div>
</div>

<div class="modal-backdrop" id="newDriveModal">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="newDriveModalTitle" tabindex="-1">
    <div class="modal-head">
      <h3 id="newDriveModalTitle">New collection period</h3>
      <button type="button" class="close" data-modal-close="newDriveModal" aria-label="Close">×</button>
    </div>
    <form id="newDriveForm">
      <div class="modal-status" role="status" aria-live="polite" hidden></div>
      <div class="form-grid">
        <div class="form-group full">
          <label for="newDriveTitleInput">Period / drive title</label>
          <input id="newDriveTitleInput" name="title" required placeholder="e.g. Departmental Shirt Collection">
        </div>
        <div class="form-group full">
          <label for="newDrivePurposeInput">Purpose</label>
          <input id="newDrivePurposeInput" name="purpose" required placeholder="e.g. Departmental shirt &amp; membership dues">
        </div>
        <div class="form-group">
          <label for="newDriveTargetAmount">Target amount (₱)</label>
          <input id="newDriveTargetAmount" name="targetAmount" type="number" min="1" step="0.01" required placeholder="500">
        </div>
        <div class="form-group">
          <label for="newDriveStartDate">Start date (optional)</label>
          <input id="newDriveStartDate" name="startDate" type="date" value="${today}">
        </div>
        <div class="form-group full">
          <label for="newDriveDeadlineInput">Deadline</label>
          <input id="newDriveDeadlineInput" name="deadline" type="date" required value="${today}">
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn secondary" data-modal-close="newDriveModal">Cancel</button>
        <button type="submit" class="btn primary">Create period</button>
      </div>
    </form>
  </div>
</div>
`;
}

function setModalStatus(form, message, isError = true) {
  const status = form.querySelector(".modal-status");
  if (!status) return;
  status.setAttribute("role", isError ? "alert" : "status");
  status.setAttribute("aria-live", isError ? "assertive" : "polite");
  status.className = isError ? "modal-status is-error" : "modal-status";
  status.textContent = message;
  status.hidden = false;
}

function closeModalElement(modalId) {
  if (typeof window.closeModal === "function") {
    window.closeModal(modalId);
  } else {
    document.getElementById(modalId)?.classList.remove("open");
  }
}

const MODAL_HANDLERS = {
  contributionForm: {
    modalId: "contributionModal",
    submit(form) {
      const data = new FormData(form);
      return createContribution({
        studentName: String(data.get("studentName") || "").trim(),
        studentId: String(data.get("studentId") || "").trim(),
        section: String(data.get("section") || "").trim(),
        purpose: String(data.get("purpose") || "").trim(),
        amount: Number(data.get("amount")),
        date: String(data.get("date") || ""),
        proofLabel: String(data.get("proofLabel") || "").trim(),
      });
    },
  },
  expenseForm: {
    modalId: "expenseModal",
    submit(form) {
      const data = new FormData(form);
      const fileInput = form.querySelector('input[type="file"]');
      const hasFile = fileInput instanceof HTMLInputElement && Boolean(fileInput.files?.[0]);
      if (hasFile) {
        return createExpense(data);
      }
      return createExpense({
        title: String(data.get("title") || "").trim(),
        purpose: String(data.get("purpose") || "").trim(),
        section: String(data.get("section") || "").trim(),
        amount: Number(data.get("amount")),
        date: String(data.get("date") || ""),
        proofLabel: String(data.get("proofLabel") || "").trim(),
      });
    },
  },
  memberForm: {
    modalId: "memberModal",
    submit(form) {
      const data = new FormData(form);
      return createMember({
        fullName: String(data.get("fullName") || "").trim(),
        studentId: String(data.get("studentId") || "").trim(),
        section: String(data.get("section") || "").trim(),
      });
    },
  },
  targetForm: {
    modalId: "targetModal",
    submit(form) {
      const data = new FormData(form);
      return updateCollectionDrive({
        title: String(data.get("title") || "").trim(),
        purpose: String(data.get("purpose") || "").trim(),
        targetAmount: Number(data.get("targetAmount")),
        deadline: String(data.get("deadline") || ""),
      });
    },
  },
  newDriveForm: {
    modalId: "newDriveModal",
    async submit(form) {
      const data = new FormData(form);
      const created = await createCollectionDrive({
        title: String(data.get("title") || "").trim(),
        purpose: String(data.get("purpose") || "").trim(),
        targetAmount: Number(data.get("targetAmount")),
        startDate: String(data.get("startDate") || ""),
        deadline: String(data.get("deadline") || ""),
      });
      if (created?.id) {
        setSelectedDriveId(created.id, { silent: true });
      }
      return created;
    },
  },
};

let listenersBound = false;

function bindModalSubmitHandlers() {
  if (listenersBound) return;
  listenersBound = true;

  document.addEventListener("click", async event => {
    const deleteDriveBtn =
      event.target instanceof Element ? event.target.closest("#deleteDriveBtn") : null;
    if (deleteDriveBtn instanceof HTMLButtonElement && !deleteDriveBtn.disabled) {
      const driveId = getSelectedDriveId();
      if (!driveId) return;
      if (
        !window.confirm(
          "Delete this collection period and all its contributions and expenses? (The shared student roster will be kept.)"
        )
      ) {
        return;
      }
      deleteDriveBtn.disabled = true;
      try {
        await deleteCollectionDrive(driveId);
        setSelectedDriveId("", { silent: true });
        closeModalElement("targetModal");
        window.dispatchEvent(new CustomEvent("psits:data-changed"));
      } catch (error) {
        const form = document.getElementById("targetForm");
        if (form instanceof HTMLFormElement) {
          setModalStatus(form, error?.message || "Unable to delete collection period.", true);
        }
      } finally {
        deleteDriveBtn.disabled = false;
      }
      return;
    }

    const targetTrigger =
      event.target instanceof Element
        ? event.target.closest('[data-modal-open="targetModal"]')
        : null;
    if (targetTrigger) {
      const selectedId = getSelectedDriveId();
      const deleteBtn = document.getElementById("deleteDriveBtn");
      if (deleteBtn instanceof HTMLButtonElement) {
        deleteBtn.hidden = !selectedId;
      }
      try {
        const drive = await getCollectionDrive(selectedId);
        if (drive && drive.id) {
          const titleInput = document.getElementById("driveTitleInput");
          const purposeInput = document.getElementById("drivePurposeInput");
          const targetInput = document.getElementById("driveTargetAmount");
          const deadlineInput = document.getElementById("driveDeadlineInput");
          if (titleInput instanceof HTMLInputElement) titleInput.value = drive.title || "";
          if (purposeInput instanceof HTMLInputElement) purposeInput.value = drive.purpose || "";
          if (targetInput instanceof HTMLInputElement && drive.targetAmount) {
            targetInput.value = String(drive.targetAmount);
          }
          if (deadlineInput instanceof HTMLInputElement && drive.deadline) {
            deadlineInput.value = String(drive.deadline).slice(0, 10);
          }
        }
      } catch {
        // Keep existing form values if drive fetch fails.
      }
      return;
    }

    const trigger =
      event.target instanceof Element
        ? event.target.closest('[data-modal-open="contributionModal"]')
        : null;
    if (!trigger || trigger.hasAttribute("data-member-id")) return;

    const form = document.getElementById("contributionForm");
    if (form instanceof HTMLFormElement) {
      form.reset();
      const dateInput = document.getElementById("contribDate");
      if (dateInput instanceof HTMLInputElement) {
        dateInput.value = new Date().toISOString().slice(0, 10);
      }
    }
  });

  document.addEventListener("submit", async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !(form.id in MODAL_HANDLERS)) return;

    event.preventDefault();
    if (!isOfficerOrAdmin()) {
      setModalStatus(form, "Only authorized PSITS officers can save records.", true);
      return;
    }

    if (!form.reportValidity()) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    if (!(submitBtn instanceof HTMLButtonElement) || submitBtn.disabled) return;

    const handler = MODAL_HANDLERS[form.id];
    submitBtn.disabled = true;
    submitBtn.setAttribute("aria-busy", "true");

    try {
      await handler.submit(form);
      form.reset();
      closeModalElement(handler.modalId);
      window.dispatchEvent(new CustomEvent("psits:data-changed"));
    } catch (error) {
      if (error instanceof ApiOfflineError || error?.isOffline || error?.name === "ApiOfflineError") {
        setModalStatus(form, "Server not connected — record was not saved.", true);
      } else if (error instanceof ApiHttpError || error?.name === "ApiHttpError") {
        setModalStatus(form, error.message, true);
      } else {
        setModalStatus(form, error?.message || "Unable to save record.", true);
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.removeAttribute("aria-busy");
    }
  });
}

export function injectActionModals() {
  if (!document.getElementById("contributionModal")) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = getModalsMarkup();
    while (wrapper.firstElementChild) {
      document.body.appendChild(wrapper.firstElementChild);
    }
  }
  bindModalSubmitHandlers();
}
