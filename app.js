const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = s => document.querySelector(s);
const M = "January February March April May June July August September October November December".split(" ");
const TABS = ["Savings","Skills","Growth","Goals","Academic","Battle"];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const pct = a => a.length ? Math.round(a.filter(x => x.done).length / a.length * 100) : 0;
const bar = p => `<div class="bar"><i style="width:${p}%"></i></div>`;
const rs = n => "Rs. " + Number(n).toLocaleString();
const dayDate = d => new Date(Date.UTC(2027, 0, d)).toISOString().slice(0, 10);
let me, tab = "Savings", month = 1, items = [], days = {}, common = {};

async function run(q) {
  $("#status").textContent = "Saving…";
  const { data, error } = await q;
  $("#status").textContent = error ? "Not saved: " + error.message : "Saved ✓";
  if (error) throw error;
  return data;
}
async function load() {
  const [i, s, c] = await Promise.all([
    run(db.from("items").select().order("id")), run(db.from("savings").select()), run(db.from("common").select())]);
  items = i; days = Object.fromEntries(s.map(x => [x.day, x])); common = Object.fromEntries(c.map(x => [x.month, x.title]));
  render();
}
function list(kind, m, title) {
  const a = items.filter(x => x.kind === kind && x.month === m);
  return `<div class="card"><h3>${title} · ${pct(a)}%</h3>${bar(pct(a))}
  ${a.map(x => `<div class="row"><button data-tick="${x.id}" class="${x.done ? "on" : ""}" aria-label="Complete">${x.done ? "✓" : "○"}</button><span>${esc(x.title)}</span>
  <button data-edit="${x.id}">Edit</button><button data-del="${x.id}">✕</button></div>`).join("") || "<p>Nothing yet. Add your first task.</p>"}
  <form class="row" data-kind="${kind}" data-month="${m}"><input name="t" placeholder="New task" required><button>Add</button></form></div>`;
}
const picker = () => `<p><select id="month" aria-label="Month">${M.map((n, i) => `<option value="${i + 1}" ${i + 1 === month ? "selected" : ""}>${n}</option>`).join("")}</select></p>`;

function savings() {
  const all = Object.values(days), done = all.filter(x => x.done);
  const total = done.reduce((t, x) => t + +x.amount, 0), p = Math.round(done.length / 365 * 100);
  const monthly = M.map((_, i) => done.filter(x => +x.dep.slice(5, 7) === i + 1).reduce((t, x) => t + +x.amount, 0));
  const top = Math.max(1, ...monthly);
  return `<h2>My 365 Days Savings Challenge</h2><p>A little progress every day.</p>
  <div class="card"><b>${done.length}/365 days · ${p}% · ${rs(total)}</b>${bar(p)}
  Remaining ${365 - done.length} · Average ${rs(done.length ? Math.round(total / done.length) : 0)} · Highest ${rs(Math.max(0, ...done.map(x => +x.amount)))}</div>
  <div class="card"><h3>Monthly report</h3>${monthly.map((v, i) => `${M[i]}: ${rs(v)}${bar(v / top * 100)}`).join("")}</div>
  <div class="grid">${Array.from({ length: 365 }, (_, i) => {
    const d = i + 1, x = days[d] || {};
    return `<div class="day ${x.done ? "done" : ""}"><button data-day="${d}">${x.done ? "✓ " : ""}Day ${d}</button>
    <input type="number" min="0" data-amt="${d}" value="${x.amount || ""}" placeholder="Rs." aria-label="Amount day ${d}">
    <input type="date" data-dep="${d}" min="2027-01-01" max="2027-12-31" value="${x.dep || dayDate(d)}" aria-label="Deposit date day ${d}"></div>`;
  }).join("")}</div>`;
}
async function battle() {
  const rows = await run(db.rpc("battle", { m: month }));
  const score = r => +(r.skill * .5 + r.goal * .3 + r.growth * .2).toFixed(1);
  const s = rows.map(score), winner = s[0] === s[1] ? (s[0] ? "Tie" : "No points yet") : rows[s[0] > s[1] ? 0 : 1].name + " is leading ⭐";
  $("#view").innerHTML = `<h2>2027 Growth Battle 🏆</h2>${picker()}<h3>${esc(winner)}</h3><div class="two">${rows.map((r, i) =>
    `<div class="card"><h3>${esc(r.name)}: ${s[i]}/100</h3>Skills ${r.skill}% × 0.5${bar(r.skill)}Goals ${r.goal}% × 0.3${bar(r.goal)}Growth ${r.growth}% × 0.2${bar(r.growth)}</div>`).join("")}</div>
  <div class="card"><h3>Savings (points mein shamil nahi)</h3>${rows.map(r => `<p>${esc(r.name)}: ${rs(r.saved)} total, ${rs(r.month_saved)} in ${M[month - 1]}</p>`).join("")}
  <b>Difference: ${rs(Math.abs(rows[0].saved - rows[1].saved))}</b></div>`;
}
function render() {
  $("#nav").innerHTML = TABS.map(t => `<button data-tab="${t}" class="${t === tab ? "on" : ""}">${t}</button>`).join("");
  if (tab === "Battle") return battle();
  const views = {
    Savings: savings,
    Skills: () => picker() + `<div class="card">Common skill: <b>${esc(common[month] || "")}</b> <button data-common>Change</button></div>`
      + list("skill", month, "Monthly skill tasks (common + apni)")
      + ["English Communication", "AI Literacy", "Coding", "Reading"].map(k => list(k, 0, k)).join(""),
    Growth: () => ["Fitness", "Skincare", "Hobbies", "Self-Development"].map(k => list(k, 0, k)).join(""),
    Goals: () => picker() + `<div class="card">${esc(common[month] || "")}: ${pct(items.filter(x => x.kind === "skill" && x.month === month))}% (Skills se linked)</div>` + list("goal", month, M[month - 1] + " goals"),
    Academic: () => ["FA1", "MA1", "My subjects"].map(k => list(k, 0, k)).join("")
  };
  $("#view").innerHTML = views[tab]();
}
async function saveDay(d, change) {
  const x = { day: d, amount: 0, done: false, dep: dayDate(d), ...days[d], ...change, owner: me.id };
  await run(db.from("savings").upsert(x)); days[d] = x; render();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.tab) { tab = d.tab; render(); }
  if (d.day) saveDay(+d.day, { done: !days[d.day]?.done });
  if (d.tick) { await run(db.from("items").update({ done: !items.find(x => x.id == d.tick).done }).eq("id", d.tick)); load(); }
  if (d.edit) { const t = prompt("Edit task", items.find(x => x.id == d.edit).title); if (t) { await run(db.from("items").update({ title: t }).eq("id", d.edit)); load(); } }
  if (d.del && confirm("Delete this task?")) { await run(db.from("items").delete().eq("id", d.del)); load(); }
  if ("common" in d) { const t = prompt("Common skill", common[month]); if (t) { await run(db.from("common").upsert({ month, title: t })); load(); } }
});
document.addEventListener("change", e => {
  const { id, value, dataset: d } = e.target;
  if (id === "month") { month = +value; render(); }
  if (d.amt) saveDay(+d.amt, { amount: +value || 0 });
  if (d.dep && value) saveDay(+d.dep, { dep: value });
});
document.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "f") {
    const { error } = await db.auth.signInWithPassword({
      email: $("#u").value.trim().toLowerCase(),
      password: $("#p").value
    });
    if (error) $("#err").textContent = "Login nahi hua: " + error.message;
    else start();
  } else {
    await run(db.from("items").insert({ kind: f.dataset.kind, month: +f.dataset.month, title: f.t.value }));
    load();
  }
});
 $("#out").onclick= async () => { await db.auth.signOut(); location.reload(); };
async function start() {
  const { data } = await db.auth.getSession(); if (!data.session) return;
  me = data.session.user; $("#login").hidden = true; $("#app").hidden = false;
  $("#who").textContent = "Hi " + me.email.split("@")[0] + " 🌸";
  load();
}
start();
