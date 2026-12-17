(() => {
  function setVisibility(button, input, visible) {
    input.type = visible ? "text" : "password";
    button.setAttribute("aria-pressed", String(visible));
    button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    button.textContent = visible ? "Hide" : "Show";
  }

  function findPasswordInput(button) {
    const targetId = button.dataset.passwordToggle;
    if (targetId) {
      const target = document.getElementById(targetId);
      if (target instanceof HTMLInputElement) return target;
    }
    const wrap = button.closest(".auth-password-wrap");
    const input = wrap?.querySelector("input");
    return input instanceof HTMLInputElement ? input : null;
  }

  document.addEventListener("click", event => {
    const element = event.target instanceof Element ? event.target : event.target?.parentElement;
    const button = element?.closest("[data-password-toggle]");
    if (!(button instanceof HTMLButtonElement)) return;

    event.preventDefault();
    event.stopPropagation();

    const input = findPasswordInput(button);
    if (!input) return;

    setVisibility(button, input, input.type === "password");
  });

  document.addEventListener("reset", event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    form.querySelectorAll("[data-password-toggle]").forEach(button => {
      if (!(button instanceof HTMLButtonElement)) return;
      const input = findPasswordInput(button);
      if (!input) return;
      setVisibility(button, input, false);
    });
  });
})();
