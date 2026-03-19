-- Sample insert for verifying the frontend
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
)
VALUES (
  'Example Channel',
  '2025-12-01T12:00:00Z',
  'How to Make a Great Summary',
  'A short description for the example video used to test the app.',
  'This is a short example transcript. Lorem ipsum dolor sit amet...',
  'This is a short example transcript. Lorem ipsum dolor sit amet...',
  'Practical tips and example summary of the video',
  'Summarization Techniques',
  'https://www.youtube.com/watch?v=EXAMPLE',
  'summary,example,test',
  FALSE,
  'Example content stays evergreen',
  360
);

-- Run this SQL in Supabase SQL editor or paste into the Table Editor -> Insert Row.
