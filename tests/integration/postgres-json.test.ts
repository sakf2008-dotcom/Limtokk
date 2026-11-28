import { describe, expect, it } from "vitest";
import catalog from "@/lib/demo/catalog.json";
import { migrate, openPostgres } from "@/lib/server/db/client";
import { seedCatalog } from "@/lib/server/db/demo-seed";
import { appendAudit } from "@/lib/server/repo/ops";

/**
 * Runs against a real PostgreSQL with the production driver (postgres.js), which the in-memory tests cannot
 * stand in for. It is skipped unless ILMTOK_TEST_POSTGRES_URL is set. Use a scratch database: it is migrated
 * and seeded by the test.
 */
const url = process.env.ILMTOK_TEST_POSTGRES_URL?.trim();

describe.skipIf(!url)("postgres driver: JSON columns", () => {
  it("stores quiz options as JSON arrays and loads the starter catalog", async () => {
    const db = openPostgres(url ?? "");
    try {
      await migrate(db);
      await seedCatalog(db, { demo: false });

      const kinds = await db.query<{ kinds: string }>("SELECT string_agg(DISTINCT jsonb_typeof(options), ',') AS kinds FROM quizzes");
      expect(kinds[0]?.kinds).toBe("array");

      const videos = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM videos WHERE status = 'approved' AND NOT is_demo");
      expect(Number(videos[0]?.n)).toBe(catalog.videos.length);

      await appendAudit(db, { actor: "test", action: "test.json", targetType: "test", targetId: null, details: { count: 2, tags: ["a", "b"] } });
      const audit = await db.query<{ kinds: string }>("SELECT jsonb_typeof(details) AS kinds FROM admin_audit_logs WHERE action = 'test.json'");
      expect(audit.map((row) => row.kinds)).toEqual(["object"]);
    } finally {
      await db.close();
    }
  });
});
