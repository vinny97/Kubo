const dashboardParams = new URLSearchParams(location.search);
const dashboardOffice = dashboardParams.get("office") || PO.defaultOffice;
const dashboardApi = `/api/offices/${encodeURIComponent(dashboardOffice)}`;
const de = (id) => document.getElementById(id);
const esc = (value) => escapeHtml(String(value ?? ""));
const relative = (ts) => {
  const min = Math.max(0, Math.round((Date.now() - Number(ts || Date.now())) / 60000));
  return min < 1 ? "just now" : min < 60 ? `${min}m ago` : min < 1440 ? `${Math.round(min / 60)}h ago` : `${Math.round(min / 1440)}d ago`;
};
const statusLabel = (e) => e.availability === false ? "Offline" : ({ working: "Working", waiting: "Needs attention", error: "Offline", sick: "Away", idle: "Ready" }[e.status] || e.status);
const statusClass = (e) => e.availability === false ? "error" : e.status;

function officeUrl(query = "") { return `/?office=${encodeURIComponent(dashboardOffice)}${query ? `&${query}` : ""}`; }
function linkAll() {
  de("officeLink").href = officeUrl(); de("officeTeamLink").href = officeUrl();
  de("dashboardHire").href = `onboarding.html?office=${encodeURIComponent(dashboardOffice)}`;
  de("newEmployee").href = `onboarding.html?office=${encodeURIComponent(dashboardOffice)}`;
  de("appsLink").href = officeUrl("integrations");
  de("appsLinkSmall").href = de("appsLink").href;
  de("boardLink").href = officeUrl("board=tasks");
}
function renderMetrics(employees, board, integrations) {
  const online = employees.filter((e) => e.availability !== false && e.status !== "error" && e.status !== "sick").length;
  const active = employees.filter((e) => e.status === "working").length;
  const review = board.tasks.filter((t) => t.status === "review").length;
  const connected = integrations.filter((i) => i.added && i.ok !== false).length;
  de("metrics").innerHTML = [["Team online", `${online}/${employees.length}`, "Available to help now"], ["Active work", active, active ? "Tasks currently in progress" : "Nothing running right now"], ["Needs review", review, review ? "Your approval is waiting" : "Nothing waiting for approval"], ["Connected apps", connected, "Only apps you have authorised"]].map(([label, value, hint]) => `<article class="metric"><span>${esc(label)}</span><b>${esc(value)}</b><small>${esc(hint)}</small></article>`).join("");
}
function renderTeam(employees) {
  if (!employees.length) { de("teamList").innerHTML = `<div class="dashboard-empty"><b>Your team starts with one useful job.</b><span>Describe what you need, and KUBO will prepare the employee.</span><a class="btn primary small" href="onboarding.html?office=${encodeURIComponent(dashboardOffice)}">Create your first employee</a></div>`; return; }
  de("teamList").innerHTML = employees.map((e) => `<a class="team-row" href="employee.html?office=${encodeURIComponent(dashboardOffice)}&id=${encodeURIComponent(e.id)}"><i class="team-avatar" style="--employee:${esc(e.color)}">${esc(e.name.slice(0, 1))}</i><span class="team-copy"><b>${esc(e.name)}</b><small>${esc(e.role)}</small></span><span class="team-state ${esc(statusClass(e))}"><i></i>${esc(statusLabel(e))}</span></a>`).join("");
}
function renderWork(tasks, employees) {
  const names = new Map(employees.map((e) => [e.id, e.name]));
  const relevant = tasks.filter((t) => t.status !== "done").sort((a, b) => (a.status === "review" ? -1 : 0) - (b.status === "review" ? -1 : 0)).slice(0, 5);
  de("workList").innerHTML = relevant.length ? relevant.map((t) => `<div class="dashboard-row"><span class="work-status ${esc(t.status)}">${esc(t.status === "review" ? "Review" : t.status === "doing" ? "In progress" : t.status === "blocked" ? "Blocked" : "Planned")}</span><b>${esc(t.title)}</b><small>${esc(names.get(t.owner) || "Unassigned")}</small></div>`).join("") : `<div class="dashboard-empty compact"><b>Your work queue is clear.</b><span>Add work from the Office board when you’re ready.</span></div>`;
}
function renderActivity(events) {
  const list = events.slice(-6).reverse();
  de("activityList").innerHTML = list.length ? list.map((e) => `<div class="dashboard-row activity"><b>${esc(e.data?.title || e.kind.replaceAll("_", " "))}</b><small>${esc(e.by === "user" ? "You" : e.by || "KUBO")} · ${relative(e.ts)}</small></div>`).join("") : `<div class="dashboard-empty compact"><b>No activity yet.</b><span>Your team’s work will appear here.</span></div>`;
}
function renderApps(integrations) {
  const connected = integrations.filter((i) => i.added);
  de("appsList").innerHTML = connected.length ? connected.slice(0, 5).map((i) => `<div class="dashboard-row"><b>${esc(i.name)}</b><small>${i.ok === false ? "Needs reconnection" : "Connected"}</small></div>`).join("") : `<div class="dashboard-empty compact"><b>No apps connected yet.</b><span>Employees only access apps you explicitly authorise.</span><a class="btn ghost small" href="/?integrations">Manage apps</a></div>`;
}
async function loadDashboard() {
  linkAll();
  try {
    const [employees, board, activity, apps, options] = await Promise.all([
      api("GET", `${dashboardApi}/employees`), api("GET", `${dashboardApi}/board`), api("GET", `${dashboardApi}/activity?limit=12`), api("GET", "/api/integrations"), api("GET", "/api/options"),
    ]);
    const info = (options.offices || []).find((o) => o.id === dashboardOffice);
    de("dashboardOffice").textContent = info?.name || "Your KUBO workspace";
    de("dashboardSub").textContent = employees.length ? "Here’s what your team is doing." : "Start with the first job you want KUBO to own.";
    renderMetrics(employees, board, apps.integrations || []); renderTeam(employees); renderWork(board.tasks || [], employees); renderActivity(activity.events || []); renderApps(apps.integrations || []);
  } catch (err) { de("dashboardSub").textContent = `Couldn’t load your dashboard: ${err.message || "please try again"}`; }
}
loadDashboard();
