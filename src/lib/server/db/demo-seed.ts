import catalog from "@/lib/demo/catalog.json";
import { buildSearchText } from "@/lib/domain/text";
import { randomToken, sha256Hex } from "../crypto";
import type { Sql } from "./client";

/**
 * The bundled starter catalog: one creator, the videos with their quiz questions, and the learning paths.
 * The same catalog feeds two places:
 *  - demo mode (in-memory database): rows are flagged `is_demo`, so the UI labels them as sample content;
 *  - production (Postgres): the clips are approved content from the team, not flagged as demo. Their media
 *    is served from the deployment's static files (storage bucket "demo", see media-url.ts), so no storage
 *    upload is needed.
 * The first clip's id marks the catalog as loaded, so clips an admin later hid or deleted are never re-added.
 * Every insert uses ON CONFLICT, so two processes starting at the same time cannot duplicate rows.
 */

const MARKER_VIDEO_ID = catalog.videos[0]?.id ?? "";
/** Every bundled clip is rendered at this size by scripts/generate-starter-clips.mjs. */
const CLIP_WIDTH = 1080;
const CLIP_HEIGHT = 1920;

export async function seedCatalog(db: Sql, options: { demo: boolean }): Promise<void> {
  const marker = await db.query<{ id: string }>("SELECT id FROM videos WHERE id = $1::uuid", [MARKER_VIDEO_ID]);
  if (marker.length > 0) return;

  const now = Date.now();
  await db.transaction(async (tx) => {
    for (const creator of catalog.creators) {
      await tx.query(
        "INSERT INTO creators (id, display_name, avatar_key) VALUES ($1::uuid, $2, $3) ON CONFLICT (id) DO NOTHING",
        [creator.id, creator.name, creator.avatar],
      );
    }

    for (const video of catalog.videos) {
      const creatorName = catalog.creators.find((creator) => creator.id === video.creatorId)?.name ?? "";
      const publishedAt = new Date(now - video.publishedHoursAgo * 3_600_000).toISOString();
      const inserted = await tx.query<{ id: string }>(
        `INSERT INTO videos (
           id, creator_id, category_id, title, description, key_fact, hashtags, search_text,
           status, is_demo, storage_bucket, storage_key, poster_key, mime_type,
           duration_ms, width, height, owner_token_hash, published_at, created_at, updated_at,
           is_featured, featured_rank
         ) VALUES (
           $1::uuid, $2::uuid, $3, $4, $5, $6, $7::text[], $8,
           'approved', $9, 'demo', $10, $11, 'video/mp4',
           $12, $13, $14, $15, $16::timestamptz, $16::timestamptz, $16::timestamptz,
           $17, $18
         ) ON CONFLICT (id) DO NOTHING
         RETURNING id`,
        [
          video.id,
          video.creatorId,
          video.categoryId,
          video.title,
          video.description,
          video.keyFact,
          video.hashtags,
          buildSearchText([video.title, video.description, video.keyFact, creatorName], video.hashtags),
          options.demo,
          `${video.slug}.mp4`,
          `${video.slug}.jpg`,
          video.durationMs,
          CLIP_WIDTH,
          CLIP_HEIGHT,
          sha256Hex(randomToken(32)),
          publishedAt,
          video.featuredRank !== null,
          video.featuredRank,
        ],
      );
      if (inserted.length === 0) continue;

      await tx.query(
        `INSERT INTO quizzes (id, video_id, question, options, correct_index, explanation)
         VALUES ($1::uuid, $2::uuid, $3, $4::text::jsonb, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [video.quiz.id, video.id, video.quiz.question, JSON.stringify(video.quiz.options), video.quiz.correctIndex, video.quiz.explanation],
      );
    }

    for (const [index, playlist] of catalog.playlists.entries()) {
      const rows = await tx.query<{ id: string }>(
        `INSERT INTO playlists (slug, title_ar, description_ar, sort_order)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
        [playlist.slug, playlist.titleAr, playlist.descriptionAr, index + 1],
      );
      const playlistId = rows[0]?.id;
      if (!playlistId) continue;
      const videoIds = playlist.videos
        .map((slug) => catalog.videos.find((video) => video.slug === slug)?.id)
        .filter((id): id is string => Boolean(id));
      for (const [position, videoId] of videoIds.entries()) {
        await tx.query(
          "INSERT INTO playlist_items (playlist_id, video_id, position) VALUES ($1::uuid, $2::uuid, $3) ON CONFLICT DO NOTHING",
          [playlistId, videoId, position],
        );
      }
    }
  });
}

/** Demo mode: the in-memory database starts with sample content, labelled as demo. */
export function seedDemoData(db: Sql): Promise<void> {
  return seedCatalog(db, { demo: true });
}

/** Production: the team's starter clips, approved and unlabelled. Runs once; admins can hide or delete them. */
export function seedStarterContent(db: Sql): Promise<void> {
  return seedCatalog(db, { demo: false });
}
