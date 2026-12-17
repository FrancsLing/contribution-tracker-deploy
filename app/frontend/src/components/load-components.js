import { logoutUser } from "../services/authService.js";
import {
  deleteCollectionDrive,
  getSelectedDriveId,
  listCollectionDrives,
  setSelectedDriveId,
} from "../services/collectionsService.js";
import { getCurrentRole, getSession, isOfficerOrAdmin } from "../services/sessionService.js";
import { injectActionModals } from "./modals.js";

const ROLE_LABELS = {
  admin: "PSITS Admin",
  officer: "PSITS Officer",
  student: "Student viewer",
  guest: "Guest viewer",
};

function findPlaceholder(name) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue.trim() === name) {
      return walker.currentNode;
    }
  }
  return null;
}

function createFragment(markup) {
  const template = document.createElement("template");
  template.innerHTML = markup;
  return template.content;
}

export function clearOfflineNotice() {
  document.getElementById("offlineBanner")?.remove();
}

export function renderOfflineNotice(onRetry) {
  const content = document.querySelector(".content");
  if (!content) return;

  let banner = document.getElementById("offlineBanner");
  if (!banner) {
    banner = document.createElement("div");
    banner.className = "offline-banner";
    banner.id = "offlineBanner";
    banner.setAttribute("role", "alert");
    banner.innerHTML =
      '<span>Unable to reach the PSITS server. Showing offline state until connection returns.</span><button type="button" class="btn secondary small" id="offlineRetryBtn">Retry</button>';
    content.prepend(banner);
  }

  const retryBtn = banner.querySelector("#offlineRetryBtn");
  if (retryBtn instanceof HTMLButtonElement) {
    retryBtn.onclick = typeof onRetry === "function" ? onRetry : () => window.location.reload();
  }
}

export function applyRoleUi() {
  const session = getSession();
  const role = getCurrentRole();
  const canManage = isOfficerOrAdmin();

  const rolePill = document.getElementById("topbarRolePill");
  if (rolePill) {
    rolePill.textContent = ROLE_LABELS[role] || "Guest viewer";
  }

  const authAction = document.getElementById("topbarAuthAction");
  if (authAction instanceof HTMLAnchorElement) {
    if (role !== "guest" && session?.user) {
      authAction.textContent = "Sign out";
      authAction.href = "#signout";
      authAction.dataset.authState = "signed-in";
    } else {
      authAction.textContent = "Sign in";
      authAction.href = "registration_login.html#signin";
      authAction.dataset.authState = "guest";
    }
  }

  document.querySelectorAll(".admin-only").forEach(element => {
    element.classList.toggle("hidden", !canManage);
  });
}

let authActionBound = false;
let driveSelectorBound = false;

export async function refreshDriveSelector() {
  const select = document.getElementById("topbarDriveSelect");
  if (!(select instanceof HTMLSelectElement)) return;
  const deleteBtn = document.getElementById("topbarDeleteDriveBtn");

  let drives = [];
  try {
    drives = await listCollectionDrives();
  } catch {
    drives = [];
  }

  if (!Array.isArray(drives) || drives.length === 0) {
    select.innerHTML = '<option value="">No collection period</option>';
    select.disabled = true;
    if (deleteBtn instanceof HTMLButtonElement) {
      deleteBtn.disabled = true;
    }
    setSelectedDriveId("", { silent: true });
    return;
  }

  select.disabled = false;
  if (deleteBtn instanceof HTMLButtonElement) {
    deleteBtn.disabled = false;
  }
  select.innerHTML = drives
    .map(drive => {
      const label = drive.deadline
        ? `${drive.title} (Due ${drive.deadline})`
        : drive.title || "Collection period";
      return `<option value="${String(drive.id).replace(/"/g, "&quot;")}">${label.replace(/</g, "&lt;")}</option>`;
    })
    .join("");

  const currentId = getSelectedDriveId();
  const hasCurrent = drives.some(d => String(d.id) === String(currentId));
  const resolvedId = hasCurrent ? currentId : String(drives[0].id);
  select.value = resolvedId;
  if (!hasCurrent) {
    setSelectedDriveId(resolvedId, { silent: true });
  }
}

function bindDriveSelector() {
  if (driveSelectorBound) return;
  driveSelectorBound = true;

  document.addEventListener("change", event => {
    const target = event.target;
    if (target instanceof HTMLSelectElement && target.id === "topbarDriveSelect") {
      setSelectedDriveId(target.value);
    }
  });

  document.addEventListener("click", async event => {
    const element = event.target instanceof Element ? event.target : event.target?.parentElement;
    const deleteBtn = element?.closest("#topbarDeleteDriveBtn");
    if (!(deleteBtn instanceof HTMLButtonElement) || deleteBtn.disabled) return;

    const driveId = getSelectedDriveId();
    if (!driveId) return;

    const select = document.getElementById("topbarDriveSelect");
    const selectedOption =
      select instanceof HTMLSelectElement ? select.options[select.selectedIndex] : null;
    const label = selectedOption?.textContent?.trim() || "this collection period";

    const confirmed = window.confirm(
      `Remove collection period "${label}" and all its contributions and expenses? (The shared student roster will be kept.)`
    );
    if (!confirmed) return;

    deleteBtn.disabled = true;
    try {
      await deleteCollectionDrive(driveId);
      setSelectedDriveId("", { silent: true });
      await refreshDriveSelector();
      window.dispatchEvent(new CustomEvent("psits:data-changed"));
    } catch (error) {
      deleteBtn.disabled = false;
      window.alert(error?.message || "Unable to remove collection period.");
    }
  });
}

function bindTopbarAuthAction() {
  if (authActionBound) return;
  authActionBound = true;

  document.addEventListener("click", async event => {
    const element = event.target instanceof Element ? event.target : event.target?.parentElement;
    const authAction = element?.closest("#topbarAuthAction");
    if (!(authAction instanceof HTMLAnchorElement)) return;
    if (authAction.dataset.authState !== "signed-in") return;

    event.preventDefault();
    await logoutUser();
    window.location.href = "registration_login.html#signin";
  });
}

async function loadPageComponents() {
  const [sidebarResponse, topbarResponse] = await Promise.all([
    fetch("../components/sidebar.html"),
    fetch("../components/topbar.html"),
  ]);
  if (!sidebarResponse.ok || !topbarResponse.ok) {
    throw new Error("Unable to fetch shared page components");
  }

  const [sidebarMarkup, topbarMarkup] = await Promise.all([
    sidebarResponse.text(),
    topbarResponse.text(),
  ]);
  const sidebarFragment = createFragment(sidebarMarkup);
  const topbarFragment = createFragment(topbarMarkup);
  const sidebar = sidebarFragment.querySelector(".sidebar");
  const topbarTitle = topbarFragment.querySelector(".top-title");
  const sidebarPlaceholder = findPlaceholder("sidebar");
  const topbarPlaceholder = findPlaceholder("topbar");

  if (!sidebar || !topbarTitle || !sidebarPlaceholder || !topbarPlaceholder) {
    throw new Error("Shared page component markup or placeholder is missing");
  }

  const pageTitle = document.title.split("|").pop().trim();
  topbarTitle.textContent = pageTitle;
  sidebar.querySelectorAll(".navlink").forEach(link => {
    if (
      new URL(link.getAttribute("href"), window.location.href).pathname === window.location.pathname
    ) {
      link.classList.add("active");
    }
  });

  sidebarPlaceholder.replaceWith(sidebarFragment);
  topbarPlaceholder.replaceWith(topbarFragment);

  injectActionModals();
  await refreshDriveSelector();
  applyRoleUi();
  bindTopbarAuthAction();
  bindDriveSelector();
  window.addEventListener("psits:session-change", applyRoleUi);
  window.addEventListener("psits:data-changed", refreshDriveSelector);
}

window.__psitsShellReady = loadPageComponents().catch(error => {
  console.error("Failed to load shared page components:", error);
});
