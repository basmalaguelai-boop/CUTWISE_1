// Server-side plan operations shared by the server functions and the test route.
//
// The Plan record only carries a light summary. The full cutting layout (bars,
// cuts, offcuts for both the optimized and the naive plan) is written to a JSON
// file and only its URL is kept, so a record never grows past the field limit.

import { naivePlan, optimize } from "@/lib/optimizer.server";
import { loadAllCuts } from "@/lib/loadCuts";

const LAYOUT_VERSION = 1;

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export async function readLayout(url) {
  if (!url) throw new Error("This plan has no stored layout.");
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`The stored plan layout could not be read (${response.status}).`);
  }
  return response.json();
}

async function storeLayout(db, payload) {
  const file = new File([JSON.stringify(payload)], `cutwise-plan-${Date.now()}.json`, {
    type: "application/json",
  });
  const service = db.asServiceRole || db;
  const uploaded = await service.integrations.Core.UploadPublicFile({ file });
  const url = uploaded?.file_url;
  if (!url) throw new Error("The plan layout could not be stored.");
  return url;
}

export async function runPlan(db, { orderIds, kerf, minOffcut, useRemnants }) {
  const ordersPage = await db.entities.Order.list({ limit: 500 });
  const byId = new Map((ordersPage?.items || []).map((order) => [order.id, order]));
  const wanted = new Set(orderIds.filter((id) => byId.has(id)));
  const orders = orderIds.map((id) => byId.get(id)).filter(Boolean);

  if (!orders.length) {
    throw new Error("Those orders no longer exist. Reload the page and try again.");
  }

  const allCuts = await loadAllCuts(db.entities.Cut);
  const cuts = allCuts
    .filter((cut) => wanted.has(cut.order_id))
    .map((cut) => ({
      id: cut.id,
      order_id: cut.order_id,
      order_name: byId.get(cut.order_id)?.name || cut.order_name || "Order",
      material: cut.material,
      length: cut.length,
      quantity: cut.quantity,
      label: cut.label,
    }));

  if (!cuts.length) {
    throw new Error("The selected orders have no cut rows yet. Add cuts to them first.");
  }

  const stock = await db.entities.Stock.list();
  const remnants = useRemnants
    ? await db.entities.Remnant.filter({ status: "available" })
    : [];

  // Optimized: every selected order pooled together, offcuts consumed first.
  const optimized = optimize({ stock, cuts, remnants, kerf, minOffcut, timeLimitMs: 2000 });
  // Naive: each order cut on its own bars, never mixed, new stock only.
  const baseline = naivePlan({ stock, cuts, kerf, minOffcut });

  const fileUrl = await storeLayout(db, {
    version: LAYOUT_VERSION,
    generated_at: new Date().toISOString(),
    orders: orders.map((order) => ({ id: order.id, name: order.name })),
    optimized,
    baseline,
  });

  const opt = optimized.stats;
  const base = baseline.stats;

  const plan = await db.entities.Plan.create({
    name: `${orders.length} order${orders.length === 1 ? "" : "s"} · ${cuts.length} cuts`,
    status: "draft",
    order_ids: [...wanted],
    orders_count: orders.length,
    cuts_count: cuts.length,
    pieces_count: opt.pieces,
    kerf,
    min_offcut: minOffcut,
    use_remnants: useRemnants,
    plan_file_url: fileUrl,
    bars_used: opt.bars,
    baseline_bars: base.bars,
    saved_bars: base.bars - opt.bars,
    cost: opt.cost,
    baseline_cost: base.cost,
    saved_cost: round2(base.cost - opt.cost),
    yield_pct: opt.yield_pct,
    baseline_yield_pct: base.yield_pct,
    offcut_mm: opt.offcut_mm,
    baseline_offcut_mm: base.offcut_mm,
    purchased_mm: opt.purchased_mm,
    baseline_purchased_mm: base.purchased_mm,
    keepable_offcuts: opt.keepable_offcuts,
    new_bars: opt.stock_bars,
    remnant_bars: opt.remnant_bars,
    baseline_new_bars: base.stock_bars,
    solver_ms: opt.solver_ms,
  });

  return { plan_id: plan.id, bars_used: opt.bars, baseline_bars: base.bars };
}

export async function commitPlanRecord(db, planId, location) {
  const plan = await db.entities.Plan.get(planId);
  if (plan.status === "committed") {
    return { ok: true, already: true, remnants_saved: 0, remnants_consumed: 0, bars_taken: 0 };
  }
  if (!plan.plan_file_url) {
    throw new Error("This plan has no stored layout, so it cannot be confirmed. Run the optimizer again.");
  }

  const layout = await readLayout(plan.plan_file_url);
  const bars = (layout.optimized?.groups || []).flatMap((group) => group.bars || []);

  const decrements = new Map();
  const consumedRemnants = [];
  const newRemnants = [];

  for (const bar of bars) {
    if (bar.source === "remnant") {
      if (bar.remnant_id) consumedRemnants.push(bar.remnant_id);
    } else if (bar.stock_id && bar.from_stock) {
      decrements.set(bar.stock_id, (decrements.get(bar.stock_id) || 0) + 1);
    }
    if (bar.offcut_mm >= plan.min_offcut) {
      newRemnants.push({
        material: bar.material,
        length: bar.offcut_mm,
        location: location || "Rack",
        status: "available",
        plan_id: plan.id,
        note: `Cut from ${bar.code} (${bar.source === "remnant" ? "offcut" : "new bar"})`,
      });
    }
  }

  if (decrements.size) {
    const stock = await db.entities.Stock.list();
    const patches = [];
    for (const item of stock) {
      const used = decrements.get(item.id);
      if (!used) continue;
      patches.push({ id: item.id, quantity: Math.max(0, Number(item.quantity || 0) - used) });
    }
    if (patches.length) await db.entities.Stock.bulkUpdate(patches);
  }

  if (consumedRemnants.length) {
    await db.entities.Remnant.updateMany(
      { id: { $in: consumedRemnants } },
      { $set: { status: "consumed" } },
    );
  }

  if (newRemnants.length) await db.entities.Remnant.bulkCreate(newRemnants);

  if (plan.order_ids?.length) {
    await db.entities.Order.updateMany(
      { id: { $in: plan.order_ids } },
      { $set: { status: "done" } },
    );
  }

  await db.entities.Plan.update(plan.id, { status: "committed" });

  return {
    ok: true,
    remnants_saved: newRemnants.length,
    remnants_consumed: consumedRemnants.length,
    bars_taken: [...decrements.values()].reduce((a, b) => a + b, 0),
  };
}

export async function loadPlanLayout(db, planId) {
  const plan = await db.entities.Plan.get(planId);
  if (!plan.plan_file_url) {
    throw new Error("This plan has no stored layout. Run the optimizer again to rebuild it.");
  }
  return readLayout(plan.plan_file_url);
}