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

async function loadPageComponents() {
  const [sidebarResponse, topbarResponse] = await Promise.all([
    fetch("../components/sidebar.html"),
    fetch("../components/topbar.html")
  ]);
  if (!sidebarResponse.ok || !topbarResponse.ok) {
    throw new Error("Unable to fetch shared page components");
  }

  const [sidebarMarkup, topbarMarkup] = await Promise.all([
    sidebarResponse.text(),
    topbarResponse.text()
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
    if (new URL(link.getAttribute("href"), window.location.href).pathname === window.location.pathname) {
      link.classList.add("active");
    }
  });

  sidebarPlaceholder.replaceWith(sidebarFragment);
  topbarPlaceholder.replaceWith(topbarFragment);
}

loadPageComponents().catch(error => {
  console.error("Failed to load shared page components:", error);
});
