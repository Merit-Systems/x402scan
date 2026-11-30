// Pure SQL-fragment builder, deliberately dependency-free: importing anything
// from ./list (even a pure export) transitively constructs the app's live
// Prisma/neon/redis clients at module-load time, which makes it untestable in
// isolation. Keep this file free of those imports so it stays unit-testable.
//
// The facilitator_id tiebreaker keeps LIMIT/OFFSET pagination stable: rows
// are grouped by facilitator_id, so ties on the primary sort column would
// otherwise let rows drift across page boundaries. Mirrors the buyers/sellers
// order-by helpers added in #1079.
export const buildFacilitatorsOrderByColumn = (sorting: {
  id: string;
  desc: boolean;
}): string =>
  `"${sorting.id}" ${sorting.desc ? 'DESC' : 'ASC'}, facilitator_id ASC`;
