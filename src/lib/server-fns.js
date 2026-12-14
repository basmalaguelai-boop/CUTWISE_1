import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { commitPlanRecord, loadPlanLayout, runPlan } from "@/lib/plan-run.server";
import { DEMO_ORDERS, DEMO_REMNANTS, DEMO_STOCK } from "@/lib/demoData";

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
  .handler(({ data, context }) =>
    runPlan(context.getBase44(), {
      orderIds: data.order_ids,
      kerf: data.kerf,
      minOffcut: data.min_offcut,
      useRemnants: data.use_remnants,
    }),
  );

export const commitPlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ plan_id: z.string(), location: z.string().max(80).optional() }))
  .handler(({ data, context }) =>
    commitPlanRecord(context.getBase44(), data.plan_id, data.location || "Rack"),
  );

export const getPlanLayout = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ plan_id: z.string() }))
  .handler(({ data, context }) => loadPlanLayout(context.getBase44(), data.plan_id));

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

    return { orders: byName.size, cuts: cuts.length, stock: DEMO_STOCK.length };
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