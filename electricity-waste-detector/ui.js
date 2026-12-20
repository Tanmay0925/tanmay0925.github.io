const $ = (id) => document.getElementById(id);
const fields = ["timestamp", "kwh"],
  days = Object.keys(readings).reverse();
const demo =
  days.find((day) => analyze(sample(day), 1, 8).alerts.length >= 2) || days[0];
let data = sample(demo),
  report = [],
  profile = [],
  selected = 0;
const m = model.metrics;
$("results").textContent =
  m.test +
  " test hours · Mean absolute error " +
  m.mae +
  " kWh vs " +
  m.weekly_mae +
  " using last week’s reading. Standard mode flagged " +
  m.alerts +
  " real hours. True false-alarm rate unknown. A separate test caught " +
  m.detected +
  " of " +
  m.events +
  " artificial 2 kWh spikes (" +
  (100 * m.recall).toFixed(1) +
  "%).";
days.forEach((day) =>
  $("day").add(
    new Option(
      new Date(day + "T00:00Z").toLocaleDateString("en-GB", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      day,
    ),
  ),
);
$("day").value = demo;
$("badge").textContent = "Household meter · France";
const plot = $("plot");
function inspectHour(index) {
  if (!profile.length) return;
  selected = Math.max(0, Math.min(23, index));
  const p = profile[selected];
  const text =
    p.timestamp.slice(11) +
    "   Measured " +
    p.v.toFixed(2) +
    " kWh   /   Forecast " +
    p.expected.toFixed(2) +
    " kWh" +
    (p.flagged ? " · Flagged" : "");
  $("probe").textContent = text;
  plot.setAttribute("aria-valuenow", selected);
  plot.setAttribute("aria-valuetext", text);
  plot
    .querySelectorAll("g")
    .forEach((g, i) => g.setAttribute("opacity", i === selected ? "1" : ".84"));
  $("cursor").setAttribute("x", selected * plot.step + plot.left);
}
function draw() {
  if (!profile.length) return;
  const width = plot.clientWidth;
  const left = 40,
    step = (width - left) / 24;
  plot.step = step;
  plot.left = left;
  const peak = Math.max(...profile.flatMap((p) => [p.v, p.expected]));
  const ceiling = Math.max(1, Math.ceil(peak));
  const y = (v) => 225 - (205 * v) / ceiling;
  const grid = Array.from({ length: 5 }, (_, i) => {
    const tick = (ceiling * i) / 4;
    return `<path stroke="#d6dad2" d="M${left} ${y(tick)}H${width}"/><text y="${y(tick) + 4}">${tick.toFixed(2)}</text>`;
  }).join("");
  const bars = profile
    .map((p, i) => {
      const x = left + step * i,
        fill = p.flagged ? "#e74816" : "#466557";
      const hour =
        i % (width < 600 ? 4 : 2) === 0
          ? `<text x="${x + step / 2}" y="249" text-anchor="middle">${p.timestamp.slice(11, 13)}h</text>`
          : "";
      return `<g><rect x="${x + step * 0.12}" y="${y(p.v)}" width="${step * 0.76}" height="${225 - y(p.v)}" fill="${fill}"/>
 <path d="M${x + 1} ${y(p.expected)}h${step - 2}" stroke="#fafaf6" stroke-width="5"/>
 <path d="M${x + 1} ${y(p.expected)}h${step - 2}" stroke="#141b17" stroke-width="2.5"/>${hour}</g>`;
    })
    .join("");
  plot.innerHTML = `<svg aria-hidden="true" height="265"><rect id="cursor" width="${step}" height="225" fill="#e5e6da"/>${grid}${bars}</svg>`;
  inspectHour(selected);
}
plot.onpointermove = (e) =>
  inspectHour(
    Math.floor(
      (e.clientX - plot.getBoundingClientRect().left - plot.left) / plot.step,
    ),
  );
plot.onkeydown = (e) => {
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    inspectHour(selected + (e.key === "ArrowLeft" ? -1 : 1));
  }
};
new ResizeObserver(draw).observe(plot);
function render() {
  const rate = $("rate").valueAsNumber;
  const index = days.indexOf($("day").value);
  $("older").disabled = $("day").disabled || index >= days.length - 1;
  $("newer").disabled = $("day").disabled || index === 0;
  $("error").textContent = "";
  if (!Number.isFinite(rate) || rate < 0) {
    $("error").textContent =
      "Enter a non-negative tariff. Showing previous results.";
    return;
  }
  const { points, alerts, actual, cost, excess } = analyze(
    data,
    +$("param").value,
    rate,
  );
  profile = points;
  selected = points.findIndex((p) => p.flagged);
  if (selected < 0)
    selected = points.findIndex(
      (p) => p.v === Math.max(...points.map((p) => p.v)),
    );
  $("headline").innerHTML = actual.toFixed(2) + " <span>kWh</span>";
  $("stats").innerHTML = [
    ["Flagged hours", alerts.length + " / 24"],
    ["Flagged excess", excess.toFixed(2) + " kWh"],
    ["Cost to review", "₹" + cost.toFixed(2)],
  ]
    .map(([k, v]) => "<div>" + k + "<b>" + v + "</b></div>")
    .join("");
  draw();
  report = alerts.map((p) => [
    p.timestamp,
    p.v.toFixed(2),
    p.expected.toFixed(2),
    p.extra.toFixed(2),
    p.score.toFixed(3),
    (rate * p.extra).toFixed(2),
  ]);
  $("body").replaceChildren();
  for (const row of report) {
    const tr = $("body").insertRow();
    row.forEach(
      (v, i) =>
        (tr.insertCell().textContent =
          i === 0 ? v.slice(11) : i === 5 ? "₹" + v : v),
    );
    tr.onpointerenter = () => inspectHour(Number(row[0].slice(11, 13)));
  }
  if (!alerts.length) {
    const cell = $("body").insertRow().insertCell();
    cell.colSpan = 6;
    cell.textContent = "No hours crossed the selected threshold.";
  }
  $("save").disabled = !alerts.length;
}
function loadRows(rows, name) {
  analyze(rows, 1, 8);
  data = rows;
  $("badge").textContent = name || "Household meter · France";
  $("day").disabled = !!name;
  render();
}
$("reset").onclick = () => loadRows(sample($("day").value));
$("day").onchange = $("reset").onclick;
function stepBy(offset) {
  $("day").selectedIndex += offset;
  $("reset").click();
}
$("older").onclick = () => stepBy(1);
$("newer").onclick = () => stepBy(-1);
$("param").onchange = $("rate").oninput = render;
$("template").onclick = () =>
  download([fields, ...sample(demo).map(Object.values)], "meter-example.csv");
$("save").onclick = () =>
  download(
    [["timestamp", "kwh", "forecast", "extra", "score", "cost_inr"], ...report],
    "gridwatch-alerts.csv",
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
render();
