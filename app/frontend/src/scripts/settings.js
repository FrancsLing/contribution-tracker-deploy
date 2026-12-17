import { getCurrentRole, getSession } from "../services/sessionService.js";
import { escapeHtml, waitForShell } from "./ui_helpers.js";

const ROLE_TITLES = {
  admin: "PSITS Administrator",
  officer: "PSITS Officer",
  student: "Student viewer",
  guest: "Guest viewer",
};

function renderAccountSettings() {
  const session = getSession();
  const role = getCurrentRole();
  const user = session?.user;

  const roleEl = document.getElementById("settingRole");
  const sectionEl = document.getElementById("settingSection");
  const authEl = document.getElementById("settingAuth");

  if (roleEl) {
    roleEl.innerHTML = `<b>${ROLE_TITLES[role] || "Guest viewer"}</b>`;
  }

  if (sectionEl) {
    const sectionText = user?.section
      ? user.section
      : role === "admin" || role === "officer"
        ? "All sections"
        : "All sections · Read-only";
    sectionEl.innerHTML = `<b>${escapeHtml(sectionText)}</b>`;
  }

  if (authEl) {
    if (role === "admin" || role === "officer") {
      authEl.className = "status paid";
      authEl.textContent = user?.verified ? "Verified officer write access" : "Officer access";
    } else if (role === "student") {
      authEl.className = "status neutral";
      authEl.textContent = "Signed-in read-only access";
    } else {
      authEl.className = "status paid";
      authEl.textContent = "Public read-only access";
    }
  }
}

function updateThemeButtons() {
  const activeTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  document.querySelectorAll("[data-theme-choice]").forEach(btn => {
    const isActive = btn.dataset.themeChoice === activeTheme;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

await waitForShell();
renderAccountSettings();
updateThemeButtons();

window.addEventListener("psits:session-change", renderAccountSettings);
window.addEventListener("psits:theme-change", updateThemeButtons);
