// One compact navigation rail for the visual office and the command-centre dashboard.
// It deliberately stores only the display preference in this browser, never office data.
(() => {
  const bar = document.getElementById("appSidebar");
  const toggle = document.getElementById("sidebarToggle");
  if (!bar || !toggle) return;
  const office = new URLSearchParams(location.search).get("office") || window.PO?.defaultOffice || "main";
  const withOffice = (path, extra = "") => `${path}?office=${encodeURIComponent(office)}${extra ? `&${extra}` : ""}`;
  bar.querySelectorAll("[data-sidebar]").forEach((item) => {
    const kind = item.dataset.sidebar;
    if (kind === "office") item.href = withOffice("/");
    if (kind === "dashboard" || kind === "team") item.href = kind === "team" ? `dashboard.html?office=${encodeURIComponent(office)}#team` : `dashboard.html?office=${encodeURIComponent(office)}`;
    if (kind === "tasks") item.href = withOffice("/", "board=tasks");
    if (kind === "apps") item.href = withOffice("/", "integrations");
    if (kind === "hire") item.href = `onboarding.html?office=${encodeURIComponent(office)}`;
  });
  const set = (expanded) => {
    document.body.classList.toggle("sidebar-expanded", expanded);
    toggle.setAttribute("aria-label", expanded ? "Collapse navigation" : "Expand navigation");
    toggle.title = toggle.getAttribute("aria-label");
    localStorage.setItem("kubo.sidebar.expanded", expanded ? "1" : "0");
  };
  set(localStorage.getItem("kubo.sidebar.expanded") === "1");
  toggle.onclick = () => set(!document.body.classList.contains("sidebar-expanded"));
  const activity = document.getElementById("sidebarActivity");
  if (activity) activity.onclick = () => window.activityUI?.show();
  window.kuboSidebar = { update: (officeId) => {
    const suffix = `office=${encodeURIComponent(officeId)}`;
    const link = (kind, href) => { const el = bar.querySelector(`[data-sidebar="${kind}"]`); if (el) el.href = href; };
    link("office", `/?${suffix}`); link("dashboard", `dashboard.html?${suffix}`); link("team", `dashboard.html?${suffix}#team`);
    link("tasks", `/?${suffix}&board=tasks`); link("apps", `/?${suffix}&integrations`); link("hire", `onboarding.html?${suffix}`);
  }};
})();
