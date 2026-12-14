// CUTWISE cutting-stock solver.
//
// Baseline: first-fit-decreasing, one order at a time, new stock only.
// Optimised: remnants packed first, best-fit-decreasing over all stock lengths,
//            then a bounded local-search / backtracking pass that tries to
//            eliminate whole bars.
//
// Determinism: every decision is made by comparing numbers and stable string
// keys; the search is bounded by a fixed node budget, never by randomness, so
// the same input always produces the same plan.

const EPS = 1e-6;
const NODE_BUDGET = 60000;

const n = (v) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
const r = (v, d = 0) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

function sortPiecesDesc(a, b) {
  if (b.length !== a.length) return b.length - a.length;
  const ka = `${a.label || ""}|${a.order_name || ""}|${a.id}`;
  const kb = `${b.label || ""}|${b.order_name || ""}|${b.id}`;
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

function expandCuts(cuts) {
  const pieces = [];
  for (const cut of cuts) {
    const length = n(cut.length);
    if (length <= 0) continue;
    const qty = Math.max(1, Math.floor(n(cut.quantity) || 1));
    for (let i = 0; i < qty; i += 1) {
      pieces.push({
        id: `${cut.id || cut.length}#${i}`,
        cut_id: cut.id || null,
        order_id: cut.order_id || "",
        order_name: cut.order_name || "",
        material: cut.material || "",
        label: cut.label || "",
        length,
      });
    }
  }
  return pieces;
}

// --- bar helpers -----------------------------------------------------------
// A bar carries `used` = sum(cuts) + kerf between consecutive cuts.

function pushPiece(bar, piece, kerf) {
  const extra = bar.cuts.length ? kerf : 0;
  bar.cuts.push(piece);
  bar.used += extra + piece.length;
}

function popPiece(bar, kerf) {
  const piece = bar.cuts.pop();
  const extra = bar.cuts.length ? kerf : 0;
  bar.used -= extra + piece.length;
  return piece;
}

function fitsIn(bar, length, kerf) {
  const extra = bar.cuts.length ? kerf : 0;
  return bar.used + extra + length <= bar.stock_length + EPS;
}

// --- stock pool ------------------------------------------------------------

function makePool(stock, material) {
  return stock
    .filter((s) => s.material === material && n(s.length) > 0)
    .map((s) => ({
      stock_id: s.id,
      length: n(s.length),
      price: n(s.price_per_unit),
      qty: Math.max(0, Math.floor(n(s.quantity))),
    }))
    .sort(
      (a, b) =>
        a.length - b.length ||
        a.price - b.price ||
        String(a.stock_id).localeCompare(String(b.stock_id)),
    );
}

function takeFromPool(pool, needLength) {
  const ranked = pool
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.length + EPS >= needLength)
    .sort((a, b) => a.p.length - b.p.length || a.p.price - b.p.price || a.i - b.i);

  const inStock = ranked.find(({ p }) => p.qty > 0);
  if (inStock) {
    inStock.p.qty -= 1;
    return {
      stock_id: inStock.p.stock_id,
      stock_length: inStock.p.length,
      price: inStock.p.price,
      from_stock: true,
    };
  }
  // Every bar of that length is already used: buy another one.
  if (ranked.length) {
    const buy = ranked[0];
    return {
      stock_id: buy.p.stock_id,
      stock_length: buy.p.length,
      price: buy.p.price,
      from_stock: false,
    };
  }
  return null;
}

// --- constructions ---------------------------------------------------------

function pack(pieces, pool, kerf, mode) {
  const bars = [];
  const unplaced = [];
  const sorted = [...pieces].sort(sortPiecesDesc);

  for (const piece of sorted) {
    let target = null;
    let bestSlack = Infinity;
    for (const bar of bars) {
      if (!fitsIn(bar, piece.length, kerf)) continue;
      if (mode === "first") {
        target = bar;
        break;
      }
      const slack =
        bar.stock_length - (bar.used + (bar.cuts.length ? kerf : 0) + piece.length);
      if (slack < bestSlack - EPS) {
        bestSlack = slack;
        target = bar;
      }
    }
    if (target) {
      pushPiece(target, piece, kerf);
      continue;
    }
    const opened = takeFromPool(pool, piece.length);
    if (!opened) {
      unplaced.push(piece);
      continue;
    }
    const bar = { ...opened, source: "stock", cuts: [], used: 0 };
    bars.push(bar);
    pushPiece(bar, piece, kerf);
  }
  return { bars, unplaced };
}

function fillRemnants(pieces, remnants, kerf) {
  const bars = [];
  const left = [...pieces];
  const ordered = remnants
    .map((x) => ({ id: x.id, length: n(x.length), material: x.material }))
    .filter((x) => x.length > 0)
    .sort((a, b) => a.length - b.length || String(a.id).localeCompare(String(b.id)));

  for (const remnant of ordered) {
    const bar = {
      source: "remnant",
      remnant_id: remnant.id,
      stock_length: remnant.length,
      price: 0,
      from_stock: false,
      cuts: [],
      used: 0,
    };
    let placed = true;
    while (placed && left.length) {
      placed = false;
      left.sort(sortPiecesDesc);
      for (let i = 0; i < left.length; i += 1) {
        if (fitsIn(bar, left[i].length, kerf)) {
          pushPiece(bar, left[i], kerf);
          left.splice(i, 1);
          placed = true;
          break;
        }
      }
    }
    if (bar.cuts.length) bars.push(bar);
  }
  return { bars, rest: left };
}

// --- scoring ---------------------------------------------------------------

function scoreOf(bars) {
  let cost = 0;
  let purchased = 0;
  let offcut = 0;
  let cut = 0;
  for (const bar of bars) {
    if (bar.source !== "remnant") {
      cost += bar.price;
      purchased += bar.stock_length;
    }
    offcut += Math.max(0, bar.stock_length - bar.used);
    cut += bar.cuts.reduce((s, c) => s + c.length, 0);
  }
  return { cost: r(cost, 2), bars: bars.length, purchased: r(purchased), offcut: r(offcut), cut: r(cut) };
}

function isBetter(a, b) {
  if (!b) return true;
  if (Math.abs(a.cost - b.cost) > 0.005) return a.cost < b.cost;
  if (a.bars !== b.bars) return a.bars < b.bars;
  if (a.purchased !== b.purchased) return a.purchased < b.purchased;
  return a.offcut < b.offcut;
}

// --- local search ----------------------------------------------------------

// Try to empty one bar completely by redistributing its cuts (bounded DFS).
function tryEliminate(bars, targetIndex, kerf, budget) {
  const target = bars[targetIndex];
  if (!target || !target.cuts.length) return null;
  const others = bars
    .filter((_, i) => i !== targetIndex)
    .map((b) => ({ ...b, cuts: [...b.cuts] }));
  if (!others.length) return null;

  const pieces = [...target.cuts].sort(sortPiecesDesc);

  function dfs(index) {
    if (index === pieces.length) return true;
    if (budget.nodes >= budget.max) return false;
    budget.nodes += 1;
    const piece = pieces[index];
    const candidates = others
      .map((bar, i) => ({
        bar,
        i,
        slack: bar.stock_length - (bar.used + (bar.cuts.length ? kerf : 0) + piece.length),
      }))
      .filter((c) => c.slack >= -EPS)
      .sort((a, b) => a.slack - b.slack || a.i - b.i);

    for (const candidate of candidates) {
      pushPiece(candidate.bar, piece, kerf);
      if (dfs(index + 1)) return true;
      popPiece(candidate.bar, kerf);
    }
    return false;
  }

  return dfs(0) ? others : null;
}

function improve(bars, kerf, budget, deadline) {
  let current = bars;
  let best = scoreOf(bars);
  let changed = true;

  while (changed) {
    changed = false;
    if (budget.nodes >= budget.max || Date.now() > deadline) break;

    const order = current
      .map((bar, i) => ({ bar, i }))
      .sort((a, b) => a.bar.used - b.bar.used || a.i - b.i);

    for (const { i } of order) {
      if (budget.nodes >= budget.max || Date.now() > deadline) break;
      const attempt = tryEliminate(current, i, kerf, budget);
      if (!attempt) continue;
      const score = scoreOf(attempt);
      if (isBetter(score, best)) {
        current = attempt;
        best = score;
        changed = true;
        break;
      }
    }
  }
  return { bars: current, score: best };
}

// --- reporting -------------------------------------------------------------

function statsFor(bars, pieceCount, minOffcut, solverMs) {
  let purchased = 0;
  let remnantMm = 0;
  let totalBarMm = 0;
  let cost = 0;
  let offcut = 0;
  let cut = 0;
  let keepable = 0;
  let stockBars = 0;
  let remnantBars = 0;

  for (const bar of bars) {
    const used = bar.used_mm !== undefined ? bar.used_mm : bar.used;
    totalBarMm += bar.stock_length;
    if (bar.source === "remnant") {
      remnantMm += bar.stock_length;
      remnantBars += 1;
    } else {
      purchased += bar.stock_length;
      cost += bar.price;
      stockBars += 1;
    }
    offcut += Math.max(0, bar.stock_length - used);
    cut += bar.cuts.reduce((s, c) => s + c.length, 0);
    if (bar.stock_length - used >= minOffcut) keepable += 1;
  }

  return {
    bars: bars.length,
    stock_bars: stockBars,
    remnant_bars: remnantBars,
    purchased_mm: r(purchased),
    remnant_mm: r(remnantMm),
    total_bar_mm: r(totalBarMm),
    cut_mm: r(cut),
    offcut_mm: r(offcut),
    yield_pct: totalBarMm > 0 ? r((cut / totalBarMm) * 100, 1) : 0,
    keepable_offcuts: keepable,
    cost: r(cost, 2),
    pieces: pieceCount,
    solver_ms: Math.max(0, Math.round(solverMs)),
  };
}

function toBar(bar, material, code, minOffcut) {
  const sortedCuts = [...bar.cuts].sort(sortPiecesDesc);
  const offcut = Math.max(0, bar.stock_length - bar.used);
  return {
    code,
    material,
    source: bar.source,
    stock_id: bar.stock_id || null,
    remnant_id: bar.remnant_id || null,
    stock_length: r(bar.stock_length),
    price: r(bar.price, 2),
    from_stock: bar.from_stock !== false,
    used_mm: r(bar.used),
    offcut_mm: r(offcut),
    keepable: offcut >= minOffcut,
    cuts: sortedCuts.map((c) => ({
      id: c.id,
      cut_id: c.cut_id,
      label: c.label,
      length: c.length,
      order_id: c.order_id,
      order_name: c.order_name,
    })),
  };
}

// --- public API ------------------------------------------------------------

export function optimize({
  stock = [],
  cuts = [],
  remnants = [],
  kerf = 3,
  minOffcut = 300,
  timeLimitMs = 2000,
}) {
  const started = Date.now();
  const deadline = started + Math.max(100, timeLimitMs);
  const budget = { nodes: 0, max: NODE_BUDGET };

  const pieces = expandCuts(cuts);
  const materials = [...new Set(pieces.map((p) => p.material))].sort((a, b) =>
    a.localeCompare(b),
  );

  const groups = [];
  const unplaced = [];
  let stockCount = 0;
  let remnantCount = 0;

  for (const material of materials) {
    const matPieces = pieces.filter((p) => p.material === material);
    const matRemnants = remnants.filter((x) => x.material === material);

    const remnantPass = fillRemnants(matPieces, matRemnants, kerf);
    const rest = remnantPass.rest;

    const bestFit = pack(rest, makePool(stock, material), kerf, "best");
    const firstFit = pack(rest, makePool(stock, material), kerf, "first");
    const chosen =
      isBetter(scoreOf(firstFit.bars), scoreOf(bestFit.bars)) ? firstFit : bestFit;

    const improved = improve(
      [...remnantPass.bars, ...chosen.bars],
      kerf,
      budget,
      deadline,
    );

    const bars = improved.bars.map((bar) => {
      const code =
        bar.source === "remnant"
          ? `R${String((remnantCount += 1)).padStart(2, "0")}`
          : `B${String((stockCount += 1)).padStart(2, "0")}`;
      return toBar(bar, material, code, minOffcut);
    });

    for (const piece of chosen.unplaced) {
      unplaced.push({
        material,
        length: piece.length,
        label: piece.label,
        order_name: piece.order_name,
      });
    }

    if (bars.length) groups.push({ material, bars });
  }

  const flat = groups.flatMap((group) => group.bars);
  return {
    kerf,
    min_offcut: minOffcut,
    groups,
    unplaced,
    stats: statsFor(flat, pieces.length, minOffcut, Date.now() - started),
    nodes: budget.nodes,
  };
}

export function naivePlan({ stock = [], cuts = [], kerf = 3, minOffcut = 300 }) {
  const started = Date.now();
  const pieces = expandCuts(cuts);

  const orderKeys = [...new Set(pieces.map((p) => `${p.order_id}||${p.order_name}`))].sort();
  const barsByMaterial = new Map();

  for (const key of orderKeys) {
    const orderPieces = pieces.filter((p) => `${p.order_id}||${p.order_name}` === key);
    const materials = [...new Set(orderPieces.map((p) => p.material))].sort((a, b) =>
      a.localeCompare(b),
    );

    for (const material of materials) {
      const matPieces = orderPieces
        .filter((p) => p.material === material)
        .sort(sortPiecesDesc);

      const pool = makePool(stock, material);
      const longest = [...pool].sort(
        (a, b) => b.length - a.length || a.price - b.price,
      )[0];
      const capacity = longest ? longest.length : Math.max(...matPieces.map((p) => p.length));
      const price = longest ? longest.price : 0;

      const bins = [];
      for (const piece of matPieces) {
        let target = bins.find((bin) => fitsIn(bin, piece.length, kerf));
        if (!target) {
          target = { source: "stock", stock_length: capacity, price, cuts: [], used: 0 };
          bins.push(target);
        }
        pushPiece(target, piece, kerf);
      }

      if (!barsByMaterial.has(material)) barsByMaterial.set(material, []);
      barsByMaterial.get(material).push(...bins);
    }
  }

  const groups = [];
  let count = 0;
  for (const material of [...barsByMaterial.keys()].sort((a, b) => a.localeCompare(b))) {
    const bars = barsByMaterial
      .get(material)
      .map((bar) => toBar(bar, material, `B${String((count += 1)).padStart(2, "0")}`, minOffcut));
    groups.push({ material, bars });
  }

  const flat = groups.flatMap((group) => group.bars);
  return {
    kerf,
    min_offcut: minOffcut,
    groups,
    unplaced: [],
    stats: statsFor(flat, pieces.length, minOffcut, Date.now() - started),
  };
}