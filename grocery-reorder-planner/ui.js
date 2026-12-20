const $ = (id) => document.getElementById(id);
const fields = Object.keys(sample()[0]);
let data = sample(),
  items = [],
  filter = "all";
const m = model.metrics;
$("results").textContent =
  "On the June 26–July 2, 2024 holdout, weekly sales error (WAPE) was " +
  m.final_last +
  "% for last week and " +
  m.final_boost +
  "% for gradient boosting. Lower is better. The default was chosen on " +
  m.test +
  " earlier forecasts. These results describe the sample dataset only.";
$("policy").value = m.policy;
const filters = {
  all: (x) => true,
  rush: (x) => x.risk,
  cap: (x) => x.limited,
  hold: (x) => x.order === 0 && !x.risk,
};
function rowFor(x) {
  const action =
    [x.risk ? "Expedite" : "", x.limited ? "Shelf cap" : ""]
      .filter(Boolean)
      .join(" · ") || (x.order ? "Order" : "Hold");
  return [
    x.name,
    x.stock,
    x.prior.toFixed(1),
    x.boost.toFixed(1),
    x.pack,
    x.order,
    action,
  ];
}
let sortDirection = 0;
$("sort").onclick = () => {
  sortDirection = sortDirection === -1 ? 1 : -1;
  $("sort").textContent = sortDirection === 1 ? "Order ↑" : "Order ↓";
  showItems();
};
function salesStrip(cell, item) {
  const label = document.createElement("span");
  label.textContent = item.name;
  cell.appendChild(label);
  const peak = Math.max(...item.recent, 1);
  const heights = item.recent.map((v) => (v * 22) / peak);
  const bars = heights
    .map(
      (height, i) =>
        `<rect x="${i * 5}" y="${23 - height}" height="${height}" width="3.6" fill="${i < 7 ? "#b8a7d8" : "#584193"}"/>`,
    )
    .join("");
  cell.insertAdjacentHTML(
    "beforeend",
    `<svg viewBox="0 0 70 24" role="img" aria-label="Daily sales for the last two weeks"><title>${item.recent.join(", ")}</title>${bars}</svg>`,
  );
}
function showItems() {
  const term = $("search").value.trim().toLowerCase();
  const matched = items.filter((x) => x.name.toLowerCase().includes(term));
  for (const button of document.querySelectorAll("[data-filter]")) {
    const mode = button.dataset.filter;
    button.setAttribute("aria-pressed", filter === mode);
    button.textContent =
      button.dataset.label + " " + matched.filter(filters[mode]).length;
  }
  const column = $("policy").value === "boost" ? 3 : 2;
  document
    .querySelectorAll("th")
    .forEach((th, i) => th.classList.toggle("active", i === column));
  $("body").replaceChildren();
  const visible = matched.filter(filters[filter]);
  if (sortDirection)
    visible.sort((a, b) => sortDirection * (a.order - b.order));
  for (const x of visible) {
    const row = $("body").insertRow();
    rowFor(x).forEach((v, i) => {
      const cell = row.insertCell();
      if (i === 0) salesStrip(cell, x);
      else cell.textContent = v;
      if (i === column) cell.className = "active";
      if (i === 6 && x.risk) cell.className = "rush";
    });
  }
  if (!$("body").rows.length) {
    const cell = $("body").insertRow().insertCell();
    cell.colSpan = 7;
    cell.textContent = "No matching items. Try another filter.";
  }
}
function plan(rows) {
  const settings = ["rate", "stock", "pack", "life"].map((id) =>
    $(id).value === "" && ["pack", "life"].includes(id)
      ? 0
      : $(id).valueAsNumber,
  );
  if (
    settings.some(
      (v, i) =>
        !Number.isInteger(v) || Math.abs(v) > 1000000 || (i > 1 && v < 0),
    ) ||
    settings[0] < 0 ||
    settings[0] > 30 ||
    ["pack", "life"].some((id) => $(id).value === "0")
  )
    throw Error(
      "Use 0–30 delivery days, whole stock changes, and positive packs and shelf days.",
    );
  const [lead, stock, pack, life] = settings;
  return analyze(
    rows,
    lead,
    +$("param").value,
    $("policy").value,
    stock,
    pack,
    life,
  );
}
function render() {
  try {
    items = plan(data);
    $("error").textContent = "";
    $("save").disabled = false;
    $("date").textContent =
      "Stock as of " +
      new Date(items[0].date + "T00:00Z").toLocaleDateString("en-GB", {
        dateStyle: "long",
        timeZone: "UTC",
      });
    $("total").textContent =
      items.reduce((n, x) => n + x.order, 0).toLocaleString("en-GB") + " units";
    $("counts").textContent =
      items.filter((x) => x.order > 0).length +
      " of " +
      items.length +
      " items to order · " +
      items.filter(filters.rush).length +
      " urgent";
    showItems();
  } catch (e) {
    $("error").textContent = e.message + " Showing last valid plan.";
    $("save").disabled = true;
  }
}
function loadRows(rows, name) {
  plan(rows);
  data = rows;
  filter = "all";
  $("search").value = "";
  $("badge").textContent = name || "FreshRetailNet · Sample store";
  $("note").textContent = name
    ? "Local sales file · Inventory overrides apply to every product."
    : "Real sales scaled ×10 for display. Stock, pack sizes and shelf life are scenario inputs.";
  render();
}
for (const b of document.querySelectorAll("[data-filter]")) {
  b.dataset.label = b.textContent;
  b.onclick = () => {
    filter = b.dataset.filter;
    showItems();
  };
}
$("search").oninput = showItems;
for (const id of ["policy", "stock", "pack", "life", "param", "rate"])
  $(id).oninput = render;
$("reset").onclick = () => {
  for (const [id, value] of Object.entries({
    policy: m.policy,
    rate: 2,
    stock: 0,
    pack: "",
    life: "",
    param: 1.28,
  }))
    $(id).value = value;
  loadRows(sample());
};
$("template").onclick = () =>
  download([fields, ...sample().map(Object.values)], "sales-example.csv");
$("save").onclick = () =>
  download(
    [
      ["item", "stock", "last_7_days", "ml_7_days", "pack", "order", "action"],
      ...items.map(rowFor),
    ],
    "purchase-plan.csv",
  );
function download(rows, name) {
  const csv = rows
    .map((row) =>
      row.map((v) => (/^[=+@-]/.test(String(v)) ? "'" + v : v)).join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("load").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0];
  if (!f) return;
  $("file").value = "";
  try {
    if (f.size > 5000000) throw Error("CSV limit is 5 MB.");
    const [header, ...lines] = (await f.text()).trim().split(/\r?\n/);
    if (header !== fields.join(","))
      throw Error("Expected " + fields.join(","));
    const incoming = lines.map((line) => {
      const values = line.split(",").map((v) => v.trim());
      if (values.length !== fields.length)
        throw Error("Unexpected column count.");
      return Object.fromEntries(fields.map((k, i) => [k, values[i]]));
    });
    loadRows(incoming, f.name);
  } catch (e) {
    $("error").textContent = "Import failed. " + e.message;
  }
};
loadRows(data);
