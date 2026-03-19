-- Migration: if you already created the table with `summary_topic`, run this migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='videos' AND column_name='summary_topic') THEN
    ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS summary text;
    ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS topic text;
    -- copy data from old column
    UPDATE public.videos SET summary = summary_topic WHERE summary IS NULL;
    UPDATE public.videos SET topic = summary_topic WHERE topic IS NULL;
    ALTER TABLE public.videos DROP COLUMN IF EXISTS summary_topic;
  ELSE
    -- ensure the two new columns exist
    ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS summary text;
    ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS topic text;
  END IF;
END$$;
