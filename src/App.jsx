import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import VideoList from "./components/VideoList";
import Navbar from "./components/Navbar";
import SubmitForm from "./pages/SubmitForm";
import Channels from "./pages/Channels";
import Topics from "./pages/Topics";

export default function App() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [allChannels, setAllChannels] = useState([]);
  const [allTopics, setAllTopics] = useState([]);
  const [view, setView] = useState("home");
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      const prefersDark =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      const initial = saved || (prefersDark ? "dark" : "light");
      setTheme(initial);
      document.documentElement.setAttribute("data-theme", initial);
    } catch (e) {
      // ignore
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
  }

  async function fetchVideos({
    search,
    channel,
    topic,
    sort,
    page = 1,
    pageSize = 10,
  } = {}) {
    setLoading(true);
    try {
      let query = supabase.from("videos").select("*", { count: "exact" });

      const start = (page - 1) * pageSize;
      const end = start + pageSize - 1;

      if (channel) {
        query = query.eq("youtube_channel", channel);
      }

      if (topic) {
        query = query.eq("topic", topic);
      }

      if (search) {
        // use ilike for basic case-insensitive search across title and description
        query = query.or(
          `title.ilike.%${search}%,description.ilike.%${search}%`,
        );
      }

      if (sort === "newest")
        query = query.order("publication_date", { ascending: false });
      else if (sort === "oldest")
        query = query.order("publication_date", { ascending: true });

      const { data, error, count } = await query.range(start, end);
      if (error) throw error;
      setVideos(data || []);
      setTotal(count || 0);
    } catch (err) {
      console.error("Error fetching videos", err.message || err);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }

  // fetch distinct channels and topics for filters
  async function fetchDistinctChannels() {
    try {
      const { data, error } = await supabase
        .from("channels")
        .select("name")
        .order("name", { ascending: true });
      if (error) throw error;
      const uniq = Array.from(new Set((data || []).map((d) => d.name))).sort();
      setAllChannels(uniq);
    } catch (err) {
      console.error("Error fetching channels", err);
    }
  }

  async function fetchDistinctTopics() {
    try {
      const { data, error } = await supabase
        .from("videos")
        .select("topic")
        .neq("topic", null);
      if (error) throw error;
      const uniq = Array.from(new Set((data || []).map((d) => d.topic))).sort();
      setAllTopics(uniq);
    } catch (err) {
      console.error("Error fetching topics", err);
    }
  }

  async function fetchTopicsForChannel(channel) {
    try {
      if (!channel) return allTopics;
      const { data, error } = await supabase
        .from("videos")
        .select("topic")
        .eq("youtube_channel", channel)
        .neq("topic", null);
      if (error) throw error;
      const uniq = Array.from(new Set((data || []).map((d) => d.topic))).sort();
      return uniq;
    } catch (err) {
      console.error("Error fetching topics for channel", err);
      return [];
    }
  }

  useEffect(() => {
    fetchVideos({ page, pageSize });
    fetchDistinctChannels();
    fetchDistinctTopics();
  }, [page, pageSize]);

  return (
    <div className="app-container">
      <Navbar
        view={view}
        setView={setView}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <header style={{ marginTop: 18 }}>
        <h1>📺 YT Summaries</h1>
        <p className="subtitle">
          Browse channels, search, filter and sort video summaries
        </p>
      </header>

      <main>
        {view === "home" && (
          <VideoList
            videos={videos}
            loading={loading}
            fetchVideos={fetchVideos}
            page={page}
            setPage={setPage}
            pageSize={pageSize}
            setPageSize={setPageSize}
            total={total}
            allChannels={allChannels}
            allTopics={allTopics}
            fetchTopicsForChannel={fetchTopicsForChannel}
            fetchDistinctChannels={fetchDistinctChannels}
            fetchDistinctTopics={fetchDistinctTopics}
          />
        )}

        {view === "submit" && <SubmitForm />}
        {view === "channels" && <Channels />}
        {view === "topics" && <Topics />}
      </main>
    </div>
  );
}
