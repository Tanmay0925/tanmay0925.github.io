function weekly(history) {
  const a = history.slice(-28),
    sum = (a) => a.reduce((s, v) => s + v, 0);
  const avg = sum(a) / 28,
    scale = avg || 1;
  const x = [3, 7, 14, 21].map((k) => sum(a.slice(-k)) / k / scale);
  for (const k of [1, 2, 7, 14]) x.push(a.at(-k) / scale);
  x.push(
    a.filter((n) => n === 0).length / 28,
    Math.sqrt(sum(a.map((n) => (n - avg) ** 2)) / 28) / scale,
  );
  let v = model.initial;
  for (let node of model.trees) {
    while (Array.isArray(node))
      node = node[Math.fround(x[node[0]]) <= node[1] ? 2 : 3];
    v += model.rate * node;
  }
  return Math.max(0, v * scale * 7);
}
function sample() {
  const rows = [];
  let i = 0;
  for (const [item, h] of Object.entries(series)) {
    const stock = Math.ceil(
      (h.slice(-7).reduce((a, b) => a + b, 0) * (1 + (i % 12))) / 7,
    );
    h.forEach((value, j) =>
      rows.push({
        date: new Date(Date.UTC(2024, 2, 28 + j)).toISOString().slice(0, 10),
        item,
        units: String(value),
        stock: String(stock),
        pack: String([1, 3, 6][i % 3]),
        shelf_days: String([4, 7, 14, 10][i % 4]),
      }),
    );
    i++;
  }
  return rows;
}
