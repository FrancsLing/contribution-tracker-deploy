import { ApiOfflineError, ApiHttpError } from "../services/apiClient.js";
import { registerUser, loginUser } from "../services/authService.js";

const MODE_CONFIG = {
  register: {
    title: "Create your account",
    sub: "Create your account to get started.",
    submitText: "Create account →",
    topPrompt: "Already registered? ",
    linkText: "Sign in →",
    linkHref: "#signin",
    passwordPlaceholder: "Create a password",
    passwordAutocomplete: "new-password",
  },
  signin: {
    title: "Sign in to PSITS",
    sub: "Welcome back. Sign in to continue.",
    submitText: "Sign in →",
    topPrompt: "New here? ",
    linkText: "Create an account →",
    linkHref: "#register",
    passwordPlaceholder: "Enter your password",
    passwordAutocomplete: "current-password",
  },
};

const PASSWORD_RULES = [
  { key: "length", test: value => value.length >= 8 },
  { key: "uppercase", test: value => /[A-Z]/.test(value) },
  { key: "lowercase", test: value => /[a-z]/.test(value) },
  { key: "number", test: value => /\d/.test(value) },
];

const CONTROL_SELECTOR = "input, select, textarea, button";
let isSubmitting = false;

function getElements() {
  return {
    form: document.getElementById("authForm"),
    modeInput: document.getElementById("mode"),
    title: document.getElementById("formTitle"),
    sub: document.getElementById("formSub"),
    submitBtn: document.getElementById("authSubmitBtn"),
    topPrompt: document.getElementById("authTopPrompt"),
    modeLink: document.getElementById("modeToggleLink"),
    statusBox: document.getElementById("authStatus"),
    fullNameInput: document.getElementById("fullName"),
    emailInput: document.getElementById("email"),
    studentIdInput: document.querySelector("#studentId input"),
    sectionSelect: document.querySelector("#sectionField select"),
    signinInput: document.getElementById("signinIdentifier"),
    passwordInput: document.getElementById("password"),
    confirmInput: document.getElementById("confirmPassword"),
    confirmMsg: document.getElementById("confirmPasswordMsg"),
    rulesList: document.getElementById("passwordRules"),
  };
}

function clearStatus(statusBox) {
  if (!statusBox) return;
  statusBox.hidden = true;
  statusBox.textContent = "";
  statusBox.className = "auth-status";
  statusBox.setAttribute("role", "status");
  statusBox.setAttribute("aria-live", "polite");
}

function showStatus(statusBox, message, kind = "info") {
  if (!statusBox) return;
  const isError = kind === "error";
  statusBox.setAttribute("role", isError ? "alert" : "status");
  statusBox.setAttribute("aria-live", isError ? "assertive" : "polite");
  statusBox.className = isError ? "auth-status is-error" : "auth-status";
  statusBox.textContent = message;
  statusBox.hidden = false;
}

function remaskPasswordField(input, defaultAriaLabel) {
  if (!input) return;
  input.type = "password";
  const toggle = document.querySelector(`[data-password-toggle="${input.id}"]`);
  if (toggle) {
    toggle.setAttribute("aria-pressed", "false");
    toggle.setAttribute("aria-label", defaultAriaLabel);
    toggle.textContent = "Show";
  }
}

function updatePasswordRules(value, rulesList, passwordInput, enforce) {
  let allPassed = true;
  for (const rule of PASSWORD_RULES) {
    const passed = rule.test(value);
    if (!passed) allPassed = false;

    const item = rulesList?.querySelector(`[data-rule="${rule.key}"]`);
    if (item) {
      item.classList.toggle("is-met", passed);
      const icon = item.querySelector(".auth-rule-icon");
      const srStatus = item.querySelector("[data-rule-status]");
      if (icon) icon.textContent = passed ? "✓" : "○";
      if (srStatus) srStatus.textContent = passed ? "met" : "not met";
    }
  }

  if (passwordInput) {
    if (!enforce || value.length === 0 || allPassed) {
      passwordInput.setCustomValidity("");
    } else {
      passwordInput.setCustomValidity(
        "Password must have at least 8 characters, an uppercase letter, a lowercase letter, and a number."
      );
    }
  }

  return allPassed;
}

function updateConfirmPassword(passwordValue, confirmValue, confirmInput, confirmMsg, enforce) {
  if (!confirmInput || !confirmMsg) return true;

  if (!enforce) {
    confirmInput.setCustomValidity("");
    confirmMsg.textContent = "";
    confirmMsg.className = "auth-field-msg";
    return true;
  }

  if (!confirmValue) {
    confirmInput.setCustomValidity("");
    confirmMsg.textContent = "";
    confirmMsg.className = "auth-field-msg";
    return false;
  }

  const matches = passwordValue === confirmValue;
  if (matches) {
    confirmInput.setCustomValidity("");
    confirmMsg.textContent = "Passwords match.";
    confirmMsg.className = "auth-field-msg is-ok";
  } else {
    confirmInput.setCustomValidity("Passwords do not match.");
    confirmMsg.textContent = "Passwords do not match.";
    confirmMsg.className = "auth-field-msg is-error";
  }
  return matches;
}

function setMode(mode) {
  const activeMode = mode === "register" ? "register" : "signin";
  const isRegister = activeMode === "register";
  const config = MODE_CONFIG[activeMode];
  const els = getElements();

  if (els.modeInput) els.modeInput.value = activeMode;
  if (els.title) els.title.textContent = config.title;
  if (els.sub) els.sub.textContent = config.sub;
  if (els.submitBtn) els.submitBtn.textContent = config.submitText;
  if (els.topPrompt) els.topPrompt.textContent = config.topPrompt;
  if (els.modeLink) {
    els.modeLink.textContent = config.linkText;
    els.modeLink.setAttribute("href", config.linkHref);
  }

  if (els.passwordInput) {
    els.passwordInput.placeholder = config.passwordPlaceholder;
    els.passwordInput.autocomplete = config.passwordAutocomplete;
    els.passwordInput.value = "";
  }
  if (els.confirmInput) {
    els.confirmInput.value = "";
  }
  remaskPasswordField(els.passwordInput, "Show password");
  remaskPasswordField(els.confirmInput, "Show confirmation password");

  document.querySelectorAll("[data-mode-only]").forEach(group => {
    const visible = group.dataset.modeOnly === activeMode;
    group.hidden = !visible;
    group.querySelectorAll(CONTROL_SELECTOR).forEach(control => {
      control.disabled = !visible;
    });
  });

  clearStatus(els.statusBox);
  updatePasswordRules("", els.rulesList, els.passwordInput, isRegister);
  updateConfirmPassword("", "", els.confirmInput, els.confirmMsg, isRegister);
}

function getModeFromHash() {
  return window.location.hash === "#register" ? "register" : "signin";
}

function redirectForRole(role) {
  if (role === "officer" || role === "admin") {
    window.location.href = "psits_dashboard.html";
    return true;
  }
  if (role === "student") {
    window.location.href = "student_dashboard.html";
    return true;
  }
  return false;
}

document.addEventListener("click", event => {
  const element = event.target instanceof Element ? event.target : event.target?.parentElement;
  const link = element?.closest('[data-action="signin-mode"]');
  if (!link) return;

  event.preventDefault();
  const targetMode = link.getAttribute("href") === "#register" ? "register" : "signin";
  setMode(targetMode);
  if (window.location.hash !== `#${targetMode}`) {
    window.location.hash = `#${targetMode}`;
  }
});

document.addEventListener("input", event => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.id !== "password" && target.id !== "confirmPassword") return;

  const els = getElements();
  const isRegister = (els.modeInput?.value ?? "signin") === "register";
  updatePasswordRules(els.passwordInput?.value ?? "", els.rulesList, els.passwordInput, isRegister);
  updateConfirmPassword(
    els.passwordInput?.value ?? "",
    els.confirmInput?.value ?? "",
    els.confirmInput,
    els.confirmMsg,
    isRegister
  );
});

document.addEventListener("reset", event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "authForm") return;

  const els = getElements();
  const isRegister = (els.modeInput?.value ?? "signin") === "register";
  clearStatus(els.statusBox);
  updatePasswordRules("", els.rulesList, els.passwordInput, isRegister);
  updateConfirmPassword("", "", els.confirmInput, els.confirmMsg, isRegister);
});

document.addEventListener("submit", async event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "authForm") return;

  event.preventDefault();
  const els = getElements();
  if (!els.submitBtn || isSubmitting || els.submitBtn.disabled) return;

  const activeMode = els.modeInput?.value === "register" ? "register" : "signin";
  const isRegister = activeMode === "register";

  clearStatus(els.statusBox);
  updatePasswordRules(els.passwordInput?.value ?? "", els.rulesList, els.passwordInput, isRegister);
  updateConfirmPassword(
    els.passwordInput?.value ?? "",
    els.confirmInput?.value ?? "",
    els.confirmInput,
    els.confirmMsg,
    isRegister
  );

  if (!form.reportValidity()) return;

  isSubmitting = true;
  els.submitBtn.disabled = true;
  els.submitBtn.setAttribute("aria-busy", "true");

  try {
    if (activeMode === "signin") {
      const result = await loginUser({
        identifier: (els.signinInput?.value || "").trim(),
        password: els.passwordInput?.value || "",
      });
      if (!redirectForRole(result?.user?.role)) {
        showStatus(els.statusBox, result?.message || "Signed in.", "info");
      }
    } else {
      const result = await registerUser({
        fullName: (els.fullNameInput?.value || "").trim(),
        email: (els.emailInput?.value || "").trim(),
        studentId: (els.studentIdInput?.value || "").trim(),
        section: els.sectionSelect?.value || "",
        password: els.passwordInput?.value || "",
      });
      if (result?.token && result?.user) {
        if (!redirectForRole(result.user.role)) {
          window.location.href = "student_dashboard.html";
        }
      } else {
        showStatus(els.statusBox, result?.message || "Registration submitted.", "info");
      }
    }
  } catch (error) {
    if (error instanceof ApiOfflineError || error?.isOffline || error?.name === "ApiOfflineError") {
      const offlineMessage =
        activeMode === "signin"
          ? "Sign-in isn't connected to a server yet — you have not been signed in."
          : "Registration isn't connected to a server yet — no account was created.";
      showStatus(els.statusBox, offlineMessage, "info");
    } else if (error instanceof ApiHttpError || error?.name === "ApiHttpError") {
      showStatus(els.statusBox, error.message, "error");
    } else {
      showStatus(els.statusBox, error?.message || "Unable to complete request.", "error");
    }
  } finally {
    isSubmitting = false;
    els.submitBtn.disabled = false;
    els.submitBtn.removeAttribute("aria-busy");
  }
});

window.addEventListener("hashchange", () => {
  const els = getElements();
  const hashMode = getModeFromHash();
  if (els.modeInput?.value !== hashMode) {
    setMode(hashMode);
  }
});

setMode(getModeFromHash());
