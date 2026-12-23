import { and, eq, sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { follows, tierRankings } from "../../../db/schema";
import { catalog } from "../../../lib/catalog";
import { isTier } from "../../../lib/tiers";
import { jsonError, requireAuthenticatedUser } from "../../../lib/runtime-auth";

export const dynamic = "force-dynamic";

// Idempotent additive migration: supports existing deployments with different
// migration histories. Never alters, resets or replaces any existing table.
async function ensureTierTable(db: ReturnType<typeof getDb>) {
  await db.run(sql`CREATE TABLE IF NOT EXISTS tier_rankings (
    user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
    content_id TEXT NOT NULL,
    tier TEXT NOT NULL CHECK (tier IN ('S', 'A', 'B', 'C', 'D')),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, content_id)
  )`);
}

export async function GET(request: Request) {
  try {
    const user = await requireAuthenticatedUser(request);
    const target = new URL(request.url).searchParams.get("userId") || user.id;
    const db = getDb();
    if (target !== user.id) {
      // Rankings are visible to mutual follows only.
      const [outgoing, incoming] = await Promise.all([
        db.select().from(follows).where(and(eq(follows.followerId, user.id), eq(follows.followingId, target))).limit(1),
        db.select().from(follows).where(and(eq(follows.followerId, target), eq(follows.followingId, user.id))).limit(1),
      ]);
      if (!outgoing.length || !incoming.length) {
        return Response.json({ error: "Tier list görüntülemek için birbirinizi takip etmelisiniz." }, { status: 403 });
      }
    }
    await ensureTierTable(db);
    const rows = await db.select({ contentId: tierRankings.contentId, tier: tierRankings.tier })
      .from(tierRankings).where(eq(tierRankings.userId, target));
    return Response.json({ rankings: Object.fromEntries(rows.map(row => [row.contentId, row.tier])) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireAuthenticatedUser(request);
    const payload = await request.json() as { contentId?: unknown; tier?: unknown };
    const item = catalog.find(entry => entry.id === payload.contentId && entry.availableUnits > 0 && (entry.type === "film" || entry.type === "season" || entry.type === "special"));
    if (!item || (payload.tier !== null && !isTier(payload.tier))) {
      return Response.json({ error: "Geçerli bir yapım ve kategori seçmelisin." }, { status: 400 });
    }
    const db = getDb();
    await ensureTierTable(db);
    if (payload.tier === null) {
      await db.delete(tierRankings).where(and(eq(tierRankings.userId, user.id), eq(tierRankings.contentId, item.id)));
    } else {
      if (!isTier(payload.tier)) return Response.json({ error: "Geçersiz kategori." }, { status: 400 });
      const tier = payload.tier;
      const updatedAt = new Date().toISOString();
      await db.insert(tierRankings).values({ userId: user.id, contentId: item.id, tier, updatedAt })
        .onConflictDoUpdate({ target: [tierRankings.userId, tierRankings.contentId], set: { tier, updatedAt } });
    }
    return Response.json({ contentId: item.id, tier: payload.tier });
  } catch (error) {
    return jsonError(error);
  }
}
