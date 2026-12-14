/**
 * Reads every cut row in pages.
 *
 * A single `{ order_id: { $in: [ ...hundreds of ids ] } }` query is rejected by
 * the API, which is what made the planner see one order out of thirty and left
 * the Orders page stuck on its loader. Callers filter/group in memory instead.
 */
export async function loadAllCuts(entity, { pageSize = 500, maxPages = 20 } = {}) {
  const rows = [];
  let cursor = null;

  for (let page = 0; page < maxPages; page += 1) {
    const result = await entity.list({
      limit: pageSize,
      ...(cursor ? { cursor } : {}),
    });
    const items = result?.items || [];
    rows.push(...items);
    if (!result?.has_more || !result?.next_cursor) break;
    cursor = result.next_cursor;
  }

  return rows;
}

export function groupByOrder(cuts) {
  const grouped = {};
  for (const cut of cuts) {
    if (!cut.order_id) continue;
    if (!grouped[cut.order_id]) grouped[cut.order_id] = [];
    grouped[cut.order_id].push(cut);
  }
  return grouped;
}