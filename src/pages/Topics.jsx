import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../supabaseClient";
import TopicModal from "../components/TopicModal";

export default function Topics() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [topicToEdit, setTopicToEdit] = useState(null);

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
    const ids = topics.map((t) => t.id);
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
    if (!confirm(`Delete ${selectedIds.length} selected topic(s)?`)) return;
    try {
      const { error } = await supabase
        .from("topics")
        .delete()
        .in("id", selectedIds);
      if (error) throw error;
      setSelectedIds([]);
      const newTotal = Math.max(0, total - selectedIds.length);
      const maxPage = Math.max(1, Math.ceil(newTotal / pageSize));
      const newPage = Math.min(page, maxPage);
      setPage(newPage);
      load({ page: newPage, pageSize, search });
    } catch (err) {
      alert("Bulk delete failed: " + (err.message || err));
    }
  }

  async function load({ page = 1, pageSize = 10, search = "" } = {}) {
    setLoading(true);
    try {
      const start = (page - 1) * pageSize;
      const end = start + pageSize - 1;
      let query = supabase
        .from("topics")
        .select("id,name,inserted_at", { count: "exact" });
      if (search && search.trim()) {
        const q = search.trim();
        query = query.ilike("name", `%${q}%`);
      }
      query = query.order("inserted_at", { ascending: false });
      const { data, error, count } = await query.range(start, end);
      if (error) throw error;
      setTopics(data || []);
      setTotal(count || 0);
      setHasMore((count || 0) > (data ? data.length : 0));
    } catch (err) {
      console.error("Error loading topics", err.message || err);
      setTopics([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const start = topics.length;
      const end = start + pageSize - 1;
      let query = supabase.from("topics").select("id,name,inserted_at");
      if (search && search.trim()) {
        const q = search.trim();
        query = query.ilike("name", `%${q}%`);
      }
      query = query.order("inserted_at", { ascending: false });
      const { data, error } = await query.range(start, end);
      if (error) throw error;
      setTopics((prev) => [...prev, ...(data || [])]);
      if (!data || data.length < pageSize) setHasMore(false);
    } catch (err) {
      console.error("Error loading more topics", err.message || err);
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
      setPage(1);
      load({ page: 1, pageSize, search });
    }, 200);
    return () => clearTimeout(delay);
  }, [search]);

  useEffect(() => {
    load({ page, pageSize, search });
  }, [page, pageSize]);

  function startEdit(t) {
    setTopicToEdit(t);
    setShowModal(true);
  }

  async function handleDelete(id) {
    if (!confirm("Delete this topic?")) return;
    try {
      const { error } = await supabase.from("topics").delete().eq("id", id);
      if (error) throw error;
      const newTotal = Math.max(0, total - 1);
      const maxPage = Math.max(1, Math.ceil(newTotal / pageSize));
      if (page > maxPage) setPage(maxPage);
      load({ page: Math.min(page, maxPage), pageSize, search });
    } catch (err) {
      alert("Delete failed: " + (err.message || err));
    }
  }

  return (
    <div className="topics-page">
      <h3>Manage Topics</h3>
      <p className="muted">
        Create, edit, and delete topics used across channels and submissions.
      </p>
      <div className="controls-wrapper">
        <div className="controls">
          <input
            placeholder="Search topics..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="primary"
              onClick={() => {
                setTopicToEdit(null);
                setShowModal(true);
              }}
              style={{ border: "1px solid var(--border)" }}
            >
              Add Topic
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
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            onChange={selectAllOnPage}
            checked={
              topics.length > 0 &&
              topics.every((t) => selectedIds.includes(t.id))
            }
          />
          <span className="muted">Select all topics on page</span>
        </label>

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
        <div style={{ marginTop: 12 }}>
          {loading && <div className="muted">Loading...</div>}
          {!loading && topics.length === 0 && (
            <div className="muted">No topics yet.</div>
          )}

          {!loading && (
            <div
              className="list-scrollbox"
              ref={scrollRef}
              onScroll={handleScroll}
            >
              <table
                className="topics-table"
                style={{ width: "100%", borderCollapse: "collapse" }}
              >
                <thead>
                  <tr>
                    <th style={{ width: 40 }}></th>
                    <th>Name</th>
                    <th style={{ width: 220 }}>Created</th>
                    <th style={{ width: 160 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {topics.map((t) => (
                    <tr
                      key={t.id}
                      style={{ borderTop: "1px solid var(--border)" }}
                    >
                      <td style={{ padding: 8 }}>
                        <input
                          className="select-checkbox"
                          type="checkbox"
                          checked={selectedIds.includes(t.id)}
                          onChange={() => toggleSelect(t.id)}
                        />
                      </td>
                      <td style={{ padding: 8 }}>{t.name}</td>
                      <td style={{ padding: 8 }}>
                        {new Date(t.inserted_at).toLocaleString()}
                      </td>
                      <td style={{ padding: 8 }}>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => startEdit(t)}>Edit</button>
                          <button onClick={() => handleDelete(t.id)}>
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

          <div className="pagination" style={{ marginTop: 12 }}>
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

        {showModal && (
          <TopicModal
            topic={topicToEdit}
            mode={topicToEdit ? "edit" : "create"}
            onClose={() => {
              setShowModal(false);
              setTopicToEdit(null);
            }}
            onSaved={() => {
              load({ page, pageSize, search });
            }}
          />
        )}
      </div>
    </div>
  );
}
