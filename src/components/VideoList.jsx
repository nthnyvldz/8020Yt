import React, { useMemo, useState, useEffect } from "react";
import SmallScrollSelect from "./SmallScrollSelect";
import { supabase } from "../supabaseClient";
import VideoCard from "./VideoCard";
import VideoModal from "./VideoModal";

export default function VideoList({
  videos,
  loading,
  fetchVideos,
  page = 1,
  setPage = () => {},
  pageSize = 10,
  setPageSize = () => {},
  total = 0,
  allChannels = [],
  allTopics = [],
  fetchTopicsForChannel = async () => [],
  fetchDistinctChannels = null,
  fetchDistinctTopics = null,
}) {
  const [selected, setSelected] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  function selectAllOnPage() {
    const ids = (videos || []).map((v) => v.id);
    const allSelected =
      ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    if (allSelected)
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    else
      setSelectedIds((prev) => Array.from(new Set([...(prev || []), ...ids])));
  }

  async function handleDeleteSelected() {
    if (!selectedIds || selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected video(s)?`)) return;
    try {
      const { error } = await supabase
        .from("videos")
        .delete()
        .in("id", selectedIds);
      if (error) throw error;
      setSelectedIds([]);
      // refresh with current filters
      await fetchVideos({
        search: search.trim(),
        channel: channelFilter,
        topic: topicFilter,
        sort,
        page,
        pageSize,
      });
      // refresh filter lists (channels/topics)
      if (typeof fetchDistinctChannels === "function")
        await fetchDistinctChannels();
      if (typeof fetchDistinctTopics === "function")
        await fetchDistinctTopics();
    } catch (err) {
      alert("Bulk delete failed: " + (err.message || err));
    }
  }

  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [sort, setSort] = useState("newest");

  // use lists provided by parent (fetched globally) and optionally topics limited by channel
  const [channelsList, setChannelsList] = useState(allChannels || []);
  const [topicsList, setTopicsList] = useState(allTopics || []);

  useEffect(() => {
    setChannelsList(allChannels || []);
  }, [allChannels]);
  useEffect(() => {
    if (!channelFilter) setTopicsList(allTopics || []);
  }, [allTopics]);

  // when channel changes, fetch topics for that channel (keeps filters synchronized)
  useEffect(() => {
    let mounted = true;
    async function updateTopics() {
      if (!channelFilter) {
        if (mounted) setTopicsList(allTopics || []);
        return;
      }
      const t = await fetchTopicsForChannel(channelFilter);
      if (mounted) setTopicsList(t || []);
    }
    updateTopics();
    return () => {
      mounted = false;
    };
  }, [channelFilter, allTopics]);

  // if selected topic is no longer available, clear it
  useEffect(() => {
    if (topicFilter && !topicsList.includes(topicFilter)) {
      setTopicFilter("");
    }
  }, [topicsList]);

  // call the provided fetch method when filters change (server-side where possible)
  useEffect(() => {
    const delay = setTimeout(() => {
      fetchVideos({
        search: search.trim(),
        channel: channelFilter,
        topic: topicFilter,
        sort,
        page,
        pageSize,
      });
    }, 250);
    return () => clearTimeout(delay);
  }, [search, channelFilter, topicFilter, sort, page, pageSize]);

  return (
    <div className="video-list">
      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          onChange={selectAllOnPage}
          checked={
            (videos || []).length > 0 &&
            (videos || []).every((v) => selectedIds.includes(v.id))
          }
        />
        <span className="muted">Select videos on page</span>
      </label>
      <div className="controls">
        <input
          placeholder="Search title or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <SmallScrollSelect
          value={channelFilter}
          onChange={(v) => setChannelFilter(v)}
          options={channelsList}
          placeholder="All channels"
        />

        <SmallScrollSelect
          value={topicFilter}
          onChange={(v) => setTopicFilter(v)}
          options={topicsList}
          placeholder="All topics"
        />

        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
        {selectedIds && selectedIds.length > 0 && (
          <button
            className="nav-link delete-btn"
            onClick={handleDeleteSelected}
            style={{ marginLeft: "auto", border: "1px solid var(--border)" }}
          >
            Delete Selected ({selectedIds.length})
          </button>
        )}
      </div>

      <div className="results">
        {loading && <div className="muted">Loading…</div>}
        {!loading && videos.length === 0 && (
          <div className="muted">No results</div>
        )}
        {!loading &&
          videos.map((v) => (
            <div
              key={v.id}
              style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
            >
              <div style={{ flex: "0 0 auto", marginTop: 6 }}>
                <input
                  className="select-checkbox"
                  type="checkbox"
                  checked={selectedIds.includes(v.id)}
                  onChange={() => toggleSelect(v.id)}
                />
              </div>
              <div style={{ flex: 1 }}>
                <VideoCard key={v.id} video={v} onOpen={() => setSelected(v)} />
              </div>
            </div>
          ))}
        {selected && (
          <VideoModal
            video={selected}
            onClose={() => setSelected(null)}
            fetchVideos={fetchVideos}
            page={page}
            pageSize={pageSize}
            onDeleted={async () => {
              setSelected(null);
              if (typeof fetchDistinctChannels === "function")
                await fetchDistinctChannels();
              if (typeof fetchDistinctTopics === "function")
                await fetchDistinctTopics();
            }}
          />
        )}
      </div>

      <div className="pagination">
        <div className="page-controls">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
          >
            Prev
          </button>
          <span>
            Page {page} of {Math.max(1, Math.ceil((total || 0) / pageSize))}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page * pageSize >= (total || 0)}
          >
            Next
          </button>
        </div>
        <div className="page-size">
          <label>Page size:</label>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
    </div>
  );
}
