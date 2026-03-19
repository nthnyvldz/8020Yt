import React, { useEffect, useState, useRef } from "react";
import SmallScrollSelect from "../components/SmallScrollSelect";
import { supabase } from "../supabaseClient";
import ChannelModal from "../components/ChannelModal";

export default function Channels() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [channelToEdit, setChannelToEdit] = useState(null);
  const [modalMode, setModalMode] = useState("edit");
  const [topicFilter, setTopicFilter] = useState("");
  const [topicsList, setTopicsList] = useState([]);

  // pagination & filtering
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState([]);
  const scrollRef = useRef(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      return [...prev, id];
    });
  }

  function selectAllOnPage() {
    const ids = channels.map((c) => c.id);
    const allSelected =
      ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  }

  async function handleDeleteSelected() {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected channel(s)?`)) return;
    try {
      const { error } = await supabase
        .from("channels")
        .delete()
        .in("id", selectedIds);
      if (error) throw error;
      setSelectedIds([]);
      const newTotal = Math.max(0, total - selectedIds.length);
      const maxPage = Math.max(1, Math.ceil(newTotal / pageSize));
      const newPage = Math.min(page, maxPage);
      setPage(newPage);
      load({ page: newPage, pageSize, search, topic: topicFilter });
    } catch (err) {
      alert("Bulk delete failed: " + (err.message || err));
    }
  }

  async function load({ page = 1, pageSize = 10, search = "", topic } = {}) {
    setLoading(true);
    try {
      const start = (page - 1) * pageSize;
      const end = start + pageSize - 1;
      const topicToUse = typeof topic !== "undefined" ? topic : topicFilter;

      let query = supabase
        .from("channels")
        .select("id,name,channel_id,inserted_at,topic", { count: "exact" });
      if (search && search.trim()) {
        const q = search.trim();
        query = query.or(`name.ilike.%${q}%,channel_id.ilike.%${q}%`);
      }
      if (topicToUse && topicToUse.trim()) {
        query = query.eq("topic", topicToUse.trim());
      }
      query = query.order("inserted_at", { ascending: false });

      const { data, error, count } = await query.range(start, end);
      if (error) throw error;
      setChannels(data || []);
      setTotal(count || 0);
      setHasMore((count || 0) > (data ? data.length : 0));
    } catch (err) {
      console.error("Error loading channels", err.message || err);
      setChannels([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const start = channels.length;
      const end = start + pageSize - 1;
      let query = supabase
        .from("channels")
        .select("id,name,channel_id,inserted_at,topic");
      if (search && search.trim()) {
        const q = search.trim();
        query = query.or(`name.ilike.%${q}%,channel_id.ilike.%${q}%`);
      }
      if (topicFilter && topicFilter.trim()) {
        query = query.eq("topic", topicFilter.trim());
      }
      query = query.order("inserted_at", { ascending: false });

      const { data, error } = await query.range(start, end);
      if (error) throw error;
      setChannels((prev) => [...prev, ...(data || [])]);
      if (!data || data.length < pageSize) setHasMore(false);
    } catch (err) {
      console.error("Error loading more channels", err.message || err);
    } finally {
      setLoadingMore(false);
    }
  }

  function handleScroll(e) {
    const el = e.target;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      loadMore();
    }
  }

  useEffect(() => {
    const delay = setTimeout(() => {
      setPage(1); // reset page when search changes
      load({ page: 1, pageSize, search, topic: topicFilter });
    }, 200);
    return () => clearTimeout(delay);
  }, [search]);

  async function loadTopics() {
    try {
      const { data, error } = await supabase
        .from("topics")
        .select("name")
        .order("name", { ascending: true });
      if (error) throw error;
      setTopicsList((data || []).map((d) => d.name));
    } catch (err) {
      console.error("Error loading topics", err.message || err);
      setTopicsList([]);
    }
  }

  useEffect(() => {
    loadTopics();
  }, []);

  useEffect(() => {
    load({ page, pageSize, search, topic: topicFilter });
  }, [page, pageSize, topicFilter]);

  function startEdit(c) {
    // open modal for editing
    setChannelToEdit(c);
    setModalMode("edit");
    setShowModal(true);
  }

  async function handleDelete(id) {
    if (!confirm("Delete this channel?")) return;
    try {
      const { error } = await supabase.from("channels").delete().eq("id", id);
      if (error) throw error;
      // If deleting the last item on the last page, go back one page
      const newTotal = Math.max(0, total - 1);
      const maxPage = Math.max(1, Math.ceil(newTotal / pageSize));
      if (page > maxPage) setPage(maxPage);
      load({
        page: Math.min(page, maxPage),
        pageSize,
        search,
        topic: topicFilter,
      });
    } catch (err) {
      alert("Delete failed: " + (err.message || err));
    }
  }

  return (
    <div className="channels-page">
      <h3>Manage Channels</h3>
      <p className="muted">
        Add channel name and channel id (YouTube channel id).
      </p>
      <div className="controls-wrapper">
        <div className="controls">
          <input
            placeholder="Search name or channel id..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div style={{ marginLeft: 8 }}>
            <SmallScrollSelect
              value={topicFilter}
              onChange={(val) => {
                setTopicFilter(val);
                setPage(1);
                load({ page: 1, pageSize, search, topic: val });
              }}
              options={topicsList}
              placeholder="(all topics)"
            />
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="primary nav-link"
              onClick={() => {
                setChannelToEdit(null);
                setModalMode("create");
                setShowModal(true);
              }}
              style={{ marginLeft: "auto", border: "1px solid var(--border)" }}
            >
              Add Channel
            </button>
          </div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <div>
          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="checkbox"
              onChange={selectAllOnPage}
              checked={
                channels.length > 0 &&
                channels.every((c) => selectedIds.includes(c.id))
              }
            />
            <span className="muted">Select all Channel</span>
          </label>
        </div>

        <div>
          {selectedIds.length > 0 && (
            <button
              className="nav-link delete-btn"
              onClick={handleDeleteSelected}
              style={{ marginLeft: 8, border: "1px solid var(--border)" }}
            >
              Delete Selected ({selectedIds.length})
            </button>
          )}
        </div>
      </div>
      <div className="channels-card" style={{ marginTop: 12 }}>
        <div className="results" style={{ marginTop: 18 }}>
          {loading && <div className="muted">Loading...</div>}
          {!loading && channels.length === 0 && (
            <div className="muted">No channels yet.</div>
          )}

          {!loading && (
            <div
              className="list-scrollbox"
              ref={scrollRef}
              onScroll={handleScroll}
            >
              <table
                className="channels-table"
                style={{ width: "100%", borderCollapse: "collapse" }}
              >
                <thead>
                  <tr>
                    <th style={{ width: 40 }}></th>
                    <th>Name</th>
                    <th>Channel ID</th>
                    <th>Topic</th>
                    <th style={{ width: 200 }}>Created</th>
                    <th style={{ width: 160 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {channels.map((c) => (
                    <tr
                      key={c.id}
                      style={{ borderTop: "1px solid var(--border)" }}
                    >
                      <td style={{ padding: 8 }}>
                        <input
                          className="select-checkbox"
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleSelect(c.id)}
                        />
                      </td>
                      <td style={{ padding: 8 }}>
                        <a
                          href={`https://www.youtube.com/channel/${c.channel_id}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {c.name}
                        </a>
                      </td>
                      <td style={{ padding: 8 }}>{c.channel_id}</td>
                      <td style={{ padding: 8 }}>{c.topic || ""}</td>
                      <td style={{ padding: 8 }}>
                        {new Date(c.inserted_at).toLocaleString()}
                      </td>
                      <td style={{ padding: 8 }}>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => startEdit(c)}>Edit</button>
                          <button onClick={() => handleDelete(c.id)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loadingMore && <div className="loading-more">Loading more…</div>}
            </div>
          )}
        </div>

        {showModal && (
          <ChannelModal
            channel={channelToEdit}
            mode={modalMode}
            onClose={() => {
              setShowModal(false);
              setChannelToEdit(null);
              setModalMode("edit");
            }}
            onSaved={() => load({ page, pageSize, search, topic: topicFilter })}
          />
        )}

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
    </div>
  );
}
