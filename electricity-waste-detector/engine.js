function walk(tree, x) {
  while (Array.isArray(tree))
    tree = tree[Math.fround(x[tree[0]]) <= tree[1] ? 2 : 3];
  return tree;
}
function predict(x) {
  let v = model.initial;
  for (const tree of model.reg) v += model.rate * walk(tree, x);
  return Math.max(v, 0);
}
function anomaly(v, p) {
  if (v <= p) return 0;
  const x = [v - p, (v - p) / (0.35 + p), v, p];
  return (
    2 **
    (-model.forest.reduce((s, t) => s + walk(t, x), 0) /
      model.forest.length /
      model.normalizer)
  );
}
function analyze(rows, mode, rate) {
  if (rows.length < 192 || rows.length % 24)
    throw Error("Include at least eight complete days.");
  let prev;
  const values = rows.map(({ timestamp, kwh }, i) => {
    const d = new Date(timestamp + ":00Z");
    if (
      !/^\d{4}-\d\d-\d\dT\d\d:00$/.test(timestamp) ||
      isNaN(d) ||
      d.toISOString().slice(0, 16) !== timestamp ||
      !kwh.trim() ||
      !Number.isFinite(+kwh) ||
      +kwh < 0
    )
      throw Error("Invalid timestamp or kWh reading.");
    if ((!i && d.getUTCHours()) || (prev && d - prev !== 3600000))
      throw Error("Hours must start at midnight and be consecutive.");
    prev = d;
    return +kwh;
  });
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const points = rows.slice(-24).map(({ timestamp }, h) => {
    const d = new Date(timestamp + ":00Z"),
      dow = (d.getUTCDay() + 6) % 7;
    const end = values.length - 24 + h,
      past = values.slice(end - 168, end),
      v = values[end];
    const expected = predict([
      h,
      dow,
      d.getUTCMonth() + 1,
      Number(dow >= 5),
      past.at(-24),
      past[0],
      mean(past.filter((_, i) => i % 24 === 0)),
      mean(past),
      mean(past.slice(-24)),
    ]);
    const score = anomaly(v, expected),
      flagged = score > model.cuts[mode];
    return {
      timestamp,
      v,
      expected,
      score,
      flagged,
      extra: flagged ? v - expected : 0,
    };
  });
  const alerts = points.filter((x) => x.flagged),
    sum = (k) => points.reduce((s, p) => s + p[k], 0);
  return {
    points,
    alerts,
    actual: sum("v"),
    excess: sum("extra"),
    cost: sum("extra") * rate,
  };
}
function sample(day) {
  const start = Date.parse(day + "T00:00Z") - 168 * 3600000;
  return readings[day].map((v, i) => ({
    timestamp: new Date(start + i * 3600000).toISOString().slice(0, 16),
    kwh: String(v),
  }));
}
