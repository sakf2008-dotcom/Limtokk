import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import catalog from "@/lib/demo/catalog.json";
import { migrate, openMemory } from "@/lib/server/db/client";
import { seedCatalog } from "@/lib/server/db/demo-seed";
import { fetchFeed } from "@/lib/server/repo/videos";

const CATEGORY_IDS = new Set(["science", "history", "geography", "space", "technology", "ai", "math", "health", "nature", "general"]);
const TEMPLATES = new Set(["orbit", "thermo", "ecg", "pi", "timeline", "elevation", "typewriter", "sieve", "tile", "flow", "globe", "fiber"]);
const MEDIA_DIR = join(process.cwd(), "public/demo-media");

async function count(db: Awaited<ReturnType<typeof openMemory>>, sql: string): Promise<number> {
  const rows = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${sql}`);
  return Number(rows[0]?.n ?? 0);
}

describe("the starter catalog", () => {
  it("has 12 clips, each with its own visual template, and every text limit the database enforces", () => {
    expect(catalog.videos).toHaveLength(12);
    expect(new Set(catalog.videos.map((video) => video.visual.template))).toEqual(TEMPLATES);

    for (const video of catalog.videos) {
      expect(CATEGORY_IDS.has(video.categoryId), video.slug).toBe(true);
      expect([...video.title].length, `${video.slug} title`).toBeGreaterThanOrEqual(4);
      expect([...video.title].length, `${video.slug} title`).toBeLessThanOrEqual(80);
      expect([...video.description].length, `${video.slug} description`).toBeLessThanOrEqual(500);
      expect([...video.keyFact].length, `${video.slug} key fact`).toBeLessThanOrEqual(160);
      expect(video.hashtags.length, `${video.slug} hashtags`).toBeGreaterThan(0);
      expect(video.hashtags.length, `${video.slug} hashtags`).toBeLessThanOrEqual(5);
      expect(video.durationMs).toBe(10_000);

      const quiz = video.quiz;
      expect([...quiz.question].length, `${video.slug} question`).toBeGreaterThanOrEqual(5);
      expect([...quiz.question].length, `${video.slug} question`).toBeLessThanOrEqual(200);
      expect(quiz.options.length, `${video.slug} options`).toBeGreaterThanOrEqual(2);
      expect(quiz.options.length, `${video.slug} options`).toBeLessThanOrEqual(4);
      expect(quiz.correctIndex, `${video.slug} correct answer`).toBeLessThan(quiz.options.length);
      for (const option of quiz.options) expect([...option].length, `${video.slug} option`).toBeLessThanOrEqual(120);
      expect([...quiz.explanation].length, `${video.slug} explanation`).toBeGreaterThanOrEqual(5);
      expect([...quiz.explanation].length, `${video.slug} explanation`).toBeLessThanOrEqual(300);
    }

    expect(new Set(catalog.videos.map((video) => video.slug)).size).toBe(12);
    expect(new Set(catalog.videos.map((video) => video.id)).size).toBe(12);
    expect(new Set(catalog.videos.map((video) => video.quiz.id)).size).toBe(12);
  });

  it("has a rendered video and poster for every clip, and every learning path only lists catalog clips", () => {
    for (const video of catalog.videos) {
      const mp4 = join(MEDIA_DIR, `${video.slug}.mp4`);
      const jpg = join(MEDIA_DIR, `${video.slug}.jpg`);
      expect(existsSync(mp4), mp4).toBe(true);
      expect(existsSync(jpg), jpg).toBe(true);
      expect(statSync(mp4).size).toBeGreaterThan(50_000);
    }

    const slugs = new Set(catalog.videos.map((video) => video.slug));
    for (const playlist of catalog.playlists) {
      expect(playlist.slug).toMatch(/^[a-z0-9-]{3,60}$/);
      for (const slug of playlist.videos) expect(slugs.has(slug), `${playlist.slug} -> ${slug}`).toBe(true);
    }
  });
});

describe("seeding the starter content", () => {
  it("loads approved, unflagged clips with their quizzes and paths, and never loads them twice", async () => {
    const db = await openMemory();
    try {
      await migrate(db);
      await seedCatalog(db, { demo: false });
      await seedCatalog(db, { demo: false });

      expect(await count(db, "videos")).toBe(12);
      expect(await count(db, "videos WHERE status = 'approved' AND NOT is_demo AND storage_bucket = 'demo'")).toBe(12);
      expect(await count(db, "quizzes")).toBe(12);
      expect(await count(db, "playlists")).toBe(catalog.playlists.length);
      expect(await count(db, "playlist_items")).toBe(catalog.playlists.reduce((sum, playlist) => sum + playlist.videos.length, 0));
      expect(await count(db, "creators")).toBe(1);
    } finally {
      await db.close();
    }
  });

  it("does not bring back a clip that an admin deleted", async () => {
    const db = await openMemory();
    try {
      await migrate(db);
      await seedCatalog(db, { demo: false });
      await db.query("UPDATE videos SET status = 'deleted' WHERE id = $1::uuid", [catalog.videos[0]?.id]);
      await seedCatalog(db, { demo: false });

      expect(await count(db, "videos WHERE status = 'deleted'")).toBe(1);
      expect(await count(db, "videos WHERE status = 'approved'")).toBe(11);
      expect(await count(db, "videos")).toBe(12);
    } finally {
      await db.close();
    }
  });

  it("serves a poster and the media for every clip, although production clips are not flagged as demo", async () => {
    const db = await openMemory();
    try {
      await migrate(db);
      await seedCatalog(db, { demo: false });
      const feed = await fetchFeed(db, { tab: "latest", categoryId: null, preferCategories: [], offset: 0, limit: 20, deviceHash: null, now: new Date() });
      expect(feed).toHaveLength(12);
      expect(feed.every((card) => !card.isDemo)).toBe(true);
      expect(feed.every((card) => card.mediaUrl.startsWith("/demo-media/"))).toBe(true);
      expect(feed.every((card) => card.posterUrl?.startsWith("/demo-media/") === true)).toBe(true);
    } finally {
      await db.close();
    }
  });

  it("flags the same clips as sample content in demo mode", async () => {
    const db = await openMemory();
    try {
      await migrate(db);
      await seedCatalog(db, { demo: true });
      expect(await count(db, "videos WHERE is_demo")).toBe(12);
    } finally {
      await db.close();
    }
  });
});
