const officeId = new URLSearchParams(location.search).get("office") || PO.defaultOffice;
const API = `/api/offices/${encodeURIComponent(officeId)}`;
const categories = [
  ["marketing", "Marketing Assistant", "Ideas, posts and a clearer weekly marketing plan."],
  ["personal", "Personal Assistant", "Priorities, notes and the small things that keep work moving."],
  ["research", "Research Assistant", "Useful research and clear summaries when you need them."],
  ["sales", "Sales Assistant", "Prospects, outreach drafts and thoughtful follow-ups."],
  ["support", "Customer Support", "Helpful reply drafts and a better view of recurring questions."],
  ["content", "Content Creator", "Content ideas and strong first drafts for your channels."],
  ["custom", "Something else", "Tell KUBO what you need help with."],
];
const personalities = ["Friendly", "Professional", "Creative", "Proactive"];
const state = { category: "marketing", plan: null, personality: "Creative", requestId: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, employee: null, profile: null };
const $on = (id) => document.getElementById(id);

function showStep(step) {
  document.querySelectorAll(".on-step").forEach((el) => { el.hidden = Number(el.dataset.step) !== step; });
  document.querySelectorAll(".onboarding-steps li").forEach((el, i) => el.classList.toggle("active", i + 1 === Math.min(step, 3)));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function roleCards() {
  const host = $on("roleGrid");
  for (const [id, title, desc] of categories) {
    const b = document.createElement("button"); b.type = "button"; b.className = "role-card" + (state.category === id ? " on" : "");
    b.innerHTML = `<b>${escapeHtml(title)}</b><small>${escapeHtml(desc)}</small>`;
    b.onclick = () => { state.category = id; document.querySelectorAll(".role-card").forEach((x) => x.classList.remove("on")); b.classList.add("on"); if (id !== "custom" && !$on("description").value.trim()) $on("description").value = desc; };
    host.appendChild(b);
  }
}
function personalityCards() {
  const host = $on("personalityChoices");
  personalities.forEach((p) => { const b = document.createElement("button"); b.type = "button"; b.className = "personality-choice" + (p === state.personality ? " on" : ""); b.textContent = p; b.onclick = () => { state.personality = p; personalityCards(); }; host.appendChild(b); });
}
async function buildPlan() {
  $on("planNext").disabled = true;
  try {
    const description = $on("description").value.trim();
    if (!description) throw new Error("Tell KUBO the first job you want this employee to do.");
    state.plan = await api("POST", `${API}/onboarding/plan`, { category: state.category, description, business: $on("business").value.trim() });
    $on("employeeName").value = state.plan.suggestedName;
    state.personality = state.plan.personality.split(",")[0] || "Friendly";
    $on("meetTitle").textContent = `Meet ${state.plan.suggestedName}`;
    $on("meetSummary").textContent = `${state.plan.suggestedName} is a ${state.plan.role}. They’ll ${state.plan.summary}.`;
    personalityCards(); showStep(2);
  } catch (err) { toast(err.message || "We couldn’t prepare that employee. Please try again."); }
  finally { $on("planNext").disabled = false; }
}
async function loadBusinessProfile() {
  try {
    state.profile = await api("GET", `${API}/profile`);
    const parts = [state.profile.name, state.profile.industry, state.profile.location].filter(Boolean);
    if (parts.length) $on("profileHint").textContent = `Using your saved business profile: ${parts.join(" · ")}. You can add task-specific context above.`;
  } catch { /* Onboarding works without a saved profile. */ }
}
function review() {
  const name = $on("employeeName").value.trim() || state.plan.suggestedName;
  $on("readyTitle").textContent = `${name} is almost ready`;
  $on("readySummary").textContent = `${name} will ${state.plan.summary}.`;
  $on("modelSetup").innerHTML = state.plan.needsModelSetup ? "<i>!</i><span>Connect a model later before assigning their first task</span>" : "<i>✓</i><span>A model connection is ready to use</span>";
  $on("integrationNote").textContent = state.plan.integrationGuidance || "Connections can be added later when you want this employee to use them. KUBO never assumes access to your business accounts.";
  showStep(3);
}
async function hire() {
  const btn = $on("hireEmployee"); btn.disabled = true; $on("onError").textContent = "";
  try {
    const r = await api("POST", `${API}/onboarding/hire`, { category: state.plan.category, description: state.plan.description, business: state.plan.business, name: $on("employeeName").value.trim(), personality: state.personality, requestId: state.requestId });
    state.employee = r.employee;
    $on("doneTitle").textContent = `You’ve created ${r.employee.name}.`;
    $on("doneSummary").textContent = `${r.employee.name} has joined your KUBO office as your ${r.employee.role}.`;
    $on("doneStatus").textContent = r.needsModelSetup ? "Ready — connect a model before their first task" : "Online and ready to work";
    $on("meetOffice").href = `/?office=${encodeURIComponent(officeId)}&hired=${encodeURIComponent(r.employee.id)}&open=${encodeURIComponent(r.employee.id)}`;
    $on("meetDashboard").href = `dashboard.html?office=${encodeURIComponent(officeId)}`;
    showStep(4);
  } catch (err) { $on("onError").textContent = err.message || "Something went wrong while setting up this employee. Let’s try again."; btn.disabled = false; }
}
async function starterTeam() {
  const btn = $on("quickTeam"); btn.disabled = true;
  try {
    const r = await api("POST", `${API}/onboarding/starter-team`, { requestId: crypto.randomUUID?.() || `${Date.now()}-team` });
    const last = r.employees[r.employees.length - 1];
    location.href = `/?office=${encodeURIComponent(officeId)}&hired=${encodeURIComponent(last.id)}`;
  } catch (err) { toast(err.message || "We couldn’t create the starter team."); btn.disabled = false; }
}
$on("planNext").onclick = buildPlan;
$on("reviewNext").onclick = review;
$on("hireEmployee").onclick = hire;
$on("quickTeam").onclick = starterTeam;
document.querySelectorAll("[data-back]").forEach((b) => b.onclick = () => showStep(Number(b.closest(".on-step").dataset.step) - 1));
roleCards();
loadBusinessProfile();
