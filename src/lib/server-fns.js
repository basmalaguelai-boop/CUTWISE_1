import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { naivePlan, optimize } from "@/lib/optimizer.server";
import { DEMO_ORDERS, DEMO_REMNANTS, DEMO_STOCK } from "@/lib/demoData";

const planLabel = (orderCount, pieceCount) =>
  `${orderCount} order${orderCount === 1 ? "" : "s"} · ${pieceCount} cuts`;

export const runOptimization = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_ids: z.array(z.string()).min(1).max(300),
      kerf: z.number().min(0).max(20),
      min_offcut: z.number().min(0).max(5000),
      use_remnants: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();

    const orders = await db.entities.Order.filter({ id: { $in: data.order_ids } });
    if (!orders.length) throw new Error("No orders selected");

    const cutsPage = await db.entities.Cut.filter(
      { order_id: { $in: data.order_ids } },
      { limit: 2000 },
    );
    const orderCuts = cutsPage?.items || [];
    const stock = await db.entities.Stock.list();
    const remnants = data.use_remnants
      ? await db.entities.Remnant.filter({ status: "available" })
      : [];

    const orderNames = new Map(orders.map((order) => [order.id, order.name]));
    const cuts = orderCuts.map((cut) => ({
      id: cut.id,
      order_id: cut.order_id,
      order_name: orderNames.get(cut.order_id) || cut.order_name || "Order",
      material: cut.material,
      length: cut.length,
      quantity: cut.quantity,
      label: cut.label,
    }));

    const optimized = optimize({
      stock,
      cuts,
      remnants,
      kerf: data.kerf,
      minOffcut: data.min_offcut,
      timeLimitMs: 2000,
    });
    const baseline = naivePlan({
      stock,
      cuts,
      kerf: data.kerf,
      minOffcut: data.min_offcut,
    });

    const plan = await db.entities.Plan.create({
      name: planLabel(orders.length, optimized.stats.pieces),
      status: "draft",
      order_ids: data.order_ids,
      kerf: data.kerf,
      min_offcut: data.min_offcut,
      use_remnants: data.use_remnants,
      plan_data: JSON.stringify(optimized),
      baseline_data: JSON.stringify(baseline),
      bars_used: optimized.stats.bars,
      baseline_bars: baseline.stats.bars,
      cost: optimized.stats.cost,
      baseline_cost: baseline.stats.cost,
      yield_pct: optimized.stats.yield_pct,
      baseline_yield_pct: baseline.stats.yield_pct,
      offcut_mm: optimized.stats.offcut_mm,
      baseline_offcut_mm: baseline.stats.offcut_mm,
      purchased_mm: optimized.stats.purchased_mm,
      baseline_purchased_mm: baseline.stats.purchased_mm,
      keepable_offcuts: optimized.stats.keepable_offcuts,
      solver_ms: optimized.stats.solver_ms,
      piece_count: optimized.stats.pieces,
    });

    return { plan_id: plan.id };
  });

export const commitPlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ plan_id: z.string(), location: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const plan = await db.entities.Plan.get(data.plan_id);
    if (plan.status === "committed") return { ok: true, already: true };

    const payload = JSON.parse(plan.plan_data || "{}");
    const bars = (payload.groups || []).flatMap((group) => group.bars);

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
          location: data.location || "Rack",
          status: "available",
          plan_id: plan.id,
          note: `Cut from ${bar.code} (${bar.source === "remnant" ? "remnant" : "new bar"})`,
        });
      }
    }

    if (decrements.size) {
      const stock = await db.entities.Stock.list();
      const patches = [];
      for (const item of stock) {
        const used = decrements.get(item.id);
        if (!used) continue;
        patches.push({
          id: item.id,
          quantity: Math.max(0, Number(item.quantity || 0) - used),
        });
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
  });

export const loadDemoData = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const everything = { id: { $exists: true } };

    await db.entities.Cut.deleteMany(everything);
    await db.entities.Order.deleteMany(everything);
    await db.entities.Plan.deleteMany(everything);
    await db.entities.Remnant.deleteMany(everything);
    await db.entities.Stock.deleteMany(everything);

    await db.entities.Stock.bulkCreate(DEMO_STOCK);
    await db.entities.Remnant.bulkCreate(
      DEMO_REMNANTS.map((remnant) => ({ ...remnant, status: "available" })),
    );

    let created = await db.entities.Order.bulkCreate(
      DEMO_ORDERS.map((order) => ({
        name: order.name,
        reference: order.reference,
        status: "open",
        source: "demo",
      })),
    );
    if (!Array.isArray(created) || !created[0]?.id) {
      created = await db.entities.Order.filter({ source: "demo" });
    }

    const byName = new Map((created || []).map((order) => [order.name, order.id]));
    const cuts = [];
    for (const order of DEMO_ORDERS) {
      const orderId = byName.get(order.name);
      if (!orderId) continue;
      for (const cut of order.cuts) {
        cuts.push({
          order_id: orderId,
          order_name: order.name,
          material: order.material,
          length: cut.length,
          quantity: cut.quantity,
          label: cut.label || "",
        });
      }
    }
    if (cuts.length) await db.entities.Cut.bulkCreate(cuts);

    return { orders: byName.size, cuts: cuts.length };
  });

export const importCuts = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      rows: z
        .array(
          z.object({
            order: z.string().min(1).max(120),
            material: z.string().min(1).max(80),
            length: z.number().positive().max(100000),
            quantity: z.number().int().min(1).max(500),
            label: z.string().max(120).optional(),
          }),
        )
        .min(1)
        .max(500),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();

    const grouped = new Map();
    for (const row of data.rows) {
      const name = row.order.trim();
      if (!grouped.has(name)) grouped.set(name, []);
      grouped.get(name).push(row);
    }

    const names = [...grouped.keys()];
    let created = await db.entities.Order.bulkCreate(
      names.map((name) => ({ name, status: "open", source: "csv" })),
    );
    if (!Array.isArray(created) || !created[0]?.id) {
      created = await db.entities.Order.filter({ source: "csv" });
    }
    const byName = new Map((created || []).map((order) => [order.name, order.id]));

    const cuts = [];
    for (const [name, rows] of grouped) {
      const orderId = byName.get(name);
      if (!orderId) continue;
      for (const row of rows) {
        cuts.push({
          order_id: orderId,
          order_name: name,
          material: row.material.trim(),
          length: row.length,
          quantity: row.quantity,
          label: row.label || "",
        });
      }
    }
    if (cuts.length) await db.entities.Cut.bulkCreate(cuts);

    return { orders: byName.size, cuts: cuts.length };
  });