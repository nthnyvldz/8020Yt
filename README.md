# YT Summaries — Vite + React + Supabase

This project is a simple frontend to browse YouTube channel videos and summaries stored in Supabase.

Quick setup

1. Create a Supabase project at https://app.supabase.com/ and open the SQL editor.
2. Run the SQL in `sql/create_videos_table.sql` to create the `videos` table.
3. In the Supabase project settings -> API, copy the `Project URL` and `anon` key.
4. Create a local `.env` file (do not commit) with the values shown in `.env.example`.
5. Install and run locally:

```cmd
cd "e:\PRACTICE SELF\8020YT"
npm install
npm run dev
```

6. Open `http://localhost:5173` and you should see the app. By default it fetches from the `videos` table.

Notes and next steps

- Import your sheet/n8n output into the `videos` table (CSV or direct n8n -> Supabase).
- For large datasets enable pagination on queries or add server-side filters.
- Consider enabling Row Level Security and Supabase Auth if you want protected views.
