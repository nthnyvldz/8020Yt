
-- Setup: creates `videos` table (safe to run multiple times) and inserts a sample row.
-- Run this file in Supabase SQL Editor to create the table and seed one sample row for testing.

-- Enable gen_random_uuid if not present (used for UUID primary keys)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create videos table
CREATE TABLE IF NOT EXISTS public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_channel text,
  publication_date timestamptz,
  title text,
  description text,
  transcript text,
  summary text,
  topic text,
  url text,
  keywords text,
  will_content_go_out_of_date boolean,
  reason text,
  duration text,
  inserted_at timestamptz DEFAULT now()
);

-- Indexes to speed up common queries
CREATE INDEX IF NOT EXISTS videos_publication_date_idx ON public.videos(publication_date DESC);
CREATE INDEX IF NOT EXISTS videos_channel_title_idx ON public.videos(youtube_channel, title);

-- Sample data: run this once to verify the frontend
INSERT INTO public.videos (
  youtube_channel,
  publication_date,
  title,
  description,
  transcript,
  summary,
  topic,
  url,
  keywords,
  will_content_go_out_of_date,
  reason,
  duration_seconds
) VALUES (
  'Example Channel',
  '2025-12-01T12:00:00Z',
  'How to Make a Great Summary',
  'A short description for the example video used to test the app.',
  'This is a short example transcript. Lorem ipsum dolor sit amet...',
  'Practical tips and example summary of the video',
  'Summarization Techniques',
  'https://www.youtube.com/watch?v=EXAMPLE',
  'summary,example,test',
  FALSE,
  'Example content stays evergreen',
  'PT26M36S'
)
ON CONFLICT DO NOTHING;

-- End of setup file
