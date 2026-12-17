import { logoutUser } from "../services/authService.js";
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
  applyRoleUi();
  bindTopbarAuthAction();
  window.addEventListener("psits:session-change", applyRoleUi);
}

window.__psitsShellReady = loadPageComponents().catch(error => {
  console.error("Failed to load shared page components:", error);
});
