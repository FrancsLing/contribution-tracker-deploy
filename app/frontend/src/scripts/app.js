const modalTriggers = new Map();

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("psits-theme", theme);
  } catch (error) {
    console.error("Failed to save the theme preference to localStorage.", error);
  }
  window.dispatchEvent(new CustomEvent("psits:theme-change", { detail: theme }));
}

function clearModalStatus(backdrop) {
  const status = backdrop?.querySelector(".modal-status");
  if (!status) return;
  status.textContent = "";
  status.hidden = true;
  status.className = "modal-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
}

function openModal(id, trigger = document.activeElement) {
  const backdrop = document.getElementById(id);
  if (!backdrop) return;

  if (trigger instanceof HTMLElement && !backdrop.contains(trigger)) {
    modalTriggers.set(id, trigger);
  }

  clearModalStatus(backdrop);
  backdrop.classList.add("open");

  const modal = backdrop.querySelector(".modal");
  const focusTarget =
    modal?.querySelector(
      "input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])"
    ) || modal;
  if (focusTarget instanceof HTMLElement) {
    focusTarget.focus();
  }
}

function closeModal(id) {
  const backdrop = document.getElementById(id);
  if (!backdrop || !backdrop.classList.contains("open")) return;

  backdrop.classList.remove("open");

  const trigger = modalTriggers.get(id);
  modalTriggers.delete(id);
  if (trigger && trigger.isConnected) {
    trigger.focus();
  }
}

window.openModal = openModal;
window.closeModal = closeModal;

function toggleMenu() {
  document.getElementById("sidebar")?.classList.toggle("open");
}

function toggleSidebar() {
  const app = document.querySelector(".app");
  const button = document.getElementById("sidebarToggle");
  if (!app || !button) return;

  app.classList.toggle("sidebar-collapsed");
  button.textContent = app.classList.contains("sidebar-collapsed") ? "›" : "‹";
}

function previewUpload(input, targetId) {
  const file = input.files?.[0];
  const preview = document.getElementById(targetId);
  if (!file || !preview) return;

  if (file.type.startsWith("image/")) {
    preview.innerHTML = `<img alt="Receipt preview" style="max-width:100%;max-height:240px;border-radius:10px" src="${URL.createObjectURL(file)}">`;
  } else {
    preview.textContent = `Selected file: ${file.name}`;
  }
}

try {
  const savedTheme = localStorage.getItem("psits-theme");
  if (savedTheme) setTheme(savedTheme);
} catch (error) {
  console.error("Failed to load the saved theme from localStorage.", error);
}

document.addEventListener("click", event => {
  const rawTarget = event.target;
  if (
    rawTarget instanceof Element &&
    rawTarget.classList.contains("modal-backdrop") &&
    rawTarget.classList.contains("open") &&
    rawTarget.id
  ) {
    closeModal(rawTarget.id);
    return;
  }

  const element = rawTarget instanceof Element ? rawTarget : rawTarget?.parentElement;
  const target = element?.closest(
    "[data-action], [data-modal-open], [data-modal-close], [data-theme-choice]"
  );
  if (!target) return;

  if (target.dataset.modalOpen) {
    openModal(target.dataset.modalOpen, target);
    return;
  }
  if (target.dataset.modalClose) {
    closeModal(target.dataset.modalClose);
    return;
  }
  if (target.dataset.themeChoice) {
    setTheme(target.dataset.themeChoice);
    return;
  }

  switch (target.dataset.action) {
    case "toggle-theme":
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
      break;
    case "toggle-menu":
      toggleMenu();
      break;
    case "toggle-sidebar":
      toggleSidebar();
      break;
    case "print":
      window.print();
      break;
    case "navigate-sections":
      window.location.href = "section_remittance.html";
      break;
  }
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const openBackdrop = document.querySelector(".modal-backdrop.open");
  if (openBackdrop?.id) {
    event.preventDefault();
    closeModal(openBackdrop.id);
  }
});

document.addEventListener("change", event => {
  const input = event.target;
  if (input instanceof HTMLInputElement && input.dataset.previewTarget) {
    previewUpload(input, input.dataset.previewTarget);
  }
});
