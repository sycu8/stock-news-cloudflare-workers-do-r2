-- Additive only. Existing published_at remains the URL/sort anchor.
-- Existing timestamps are not asserted to be source-provided; no fabricated backfill.
ALTER TABLE articles ADD COLUMN publisher_id TEXT;
ALTER TABLE articles ADD COLUMN source_published_at TEXT;
ALTER TABLE articles ADD COLUMN observed_at TEXT;
ALTER TABLE articles ADD COLUMN timestamp_status TEXT NOT NULL DEFAULT 'legacy'
  CHECK(timestamp_status IN ('source','missing','invalid','ambiguous','future','legacy'));
ALTER TABLE articles ADD COLUMN raw_published_at TEXT;

ALTER TABLE media_items ADD COLUMN publisher_id TEXT;
ALTER TABLE media_items ADD COLUMN source_published_at TEXT;
ALTER TABLE media_items ADD COLUMN observed_at TEXT;
ALTER TABLE media_items ADD COLUMN timestamp_status TEXT NOT NULL DEFAULT 'legacy'
  CHECK(timestamp_status IN ('source','missing','invalid','ambiguous','future','legacy'));
ALTER TABLE media_items ADD COLUMN raw_published_at TEXT;
