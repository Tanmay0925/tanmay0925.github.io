function analyze(
  rows,
  lead,
  z,
  policy = "boost",
  stockAdjust = 0,
  packOverride = 0,
  lifeOverride = 0,
) {
  const groups = new Map();
  for (const { date, item, units, stock, pack, shelf_days } of rows) {
    const t = Date.parse(date + "T00:00Z");
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      isNaN(t) ||
      new Date(t).toISOString().slice(0, 10) !== date ||
      !item.trim() ||
      !/^\d+(?:\.\d+)?$/.test(units) ||
      +units > 1000000 ||
      [stock, pack, shelf_days].some((v) => !/^\d+$/.test(v) || +v > 1000000) ||
      +pack < 1 ||
      +shelf_days < 1
    )
      throw Error(
        "Use a date, item and non-negative sales and whole stock, pack and shelf values. Pack and shelf life must be positive.",
      );
    if (!groups.has(item)) groups.set(item, []);
    const records = groups.get(item);
    if (records.length && t - records.at(-1).t !== 86400000)
      throw Error("Include each day once in ascending order for " + item);
    records.push({
      t,
      date,
      sales: +units,
      stock: +stock,
      pack: +pack,
      life: +shelf_days,
    });
  }
  if (!groups.size) throw Error("No sales rows found.");
  const items = [];
  for (const [name, all] of groups) {
    if (all.length < 28) throw Error("Need 28 days or more for " + name);
    const last = all.at(-1),
      date = last.date;
    const stock = Math.max(0, last.stock + stockAdjust),
      pack = packOverride || last.pack,
      life = lifeOverride || last.life;
    const history = all.slice(-56);
    const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const mean = avg(history.map((x) => x.sales));
    const sigma = Math.sqrt(avg(history.map((x) => (x.sales - mean) ** 2)));
    const h = history.map((x) => x.sales);
    const boost = weekly(h),
      prior = h.slice(-7).reduce((s, v) => s + v, 0);
    const total = policy === "boost" ? boost : prior;
    // Repeat the observed weekday mix, scaled to the selected weekly forecast.
    const mix = h
      .slice(-7)
      .map((v) => (prior ? (total * v) / prior : total / 7));
    function forecast(days) {
      return (
        Math.floor(days / 7) * total +
        mix.slice(0, days % 7).reduce((s, v) => s + v, 0)
      );
    }
    const before = forecast(lead),
      target = forecast(lead + 7) + z * sigma * Math.sqrt(lead + 7);
    // Unfulfilled pre-delivery sales are lost, not a backlog for the next truck.
    const lostSales = Math.max(0, before - stock);
    const need = Math.max(
      0,
      Math.ceil((target - stock - lostSales - 1e-8) / pack),
    );
    const capacity = Math.max(
      0,
      Math.floor(
        (forecast(lead + life) - before - Math.max(0, stock - before) + 1e-7) /
          pack,
      ),
    );
    const order = Math.min(need, capacity) * pack;
    items.push({
      recent: h.slice(-14),
      name,
      date,
      stock,
      pack,
      order,
      boost,
      prior,
      weekly: forecast(7),
      risk: stock < before,
      limited: capacity < need,
    });
  }
  if (new Set(items.map((x) => x.date)).size > 1)
    throw Error("Use the same final date for all items.");
  return items.sort((a, b) => b.risk - a.risk || b.order - a.order);
}
