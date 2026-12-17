function decision(name, status) {
  alert(`${name} request marked ${status} in this front-end demo. A real system must save this decision on the server.`);
}

document.addEventListener("click", event => {
  const element = event.target instanceof Element ? event.target : event.target.parentElement;
  const button = element?.closest("[data-decision-status]");
  if (button) decision(button.dataset.decisionName, button.dataset.decisionStatus);
});
