import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import TopicModal from "./TopicModal";

export default function ChannelModal({
  channel = null,
  mode = "edit",
  onClose = () => {},
  onSaved = () => {},
}) {
  const [name, setName] = useState(channel?.name || "");
  const [channelId, setChannelId] = useState(channel?.channel_id || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [topic, setTopic] = useState(channel?.topic || "");
  const [topicsList, setTopicsList] = useState([]);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const isCreate = mode === "create";

  useEffect(() => {
    setName(channel?.name || "");
    setChannelId(channel?.channel_id || "");
    setTopic(channel?.topic || "");
    setError(null);
  }, [channel, mode]);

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

  async function handleSave(e) {
    e && e.preventDefault();
    setError(null);
    const n = name.trim();
    const cid = channelId.trim();
    const t = topic ? topic.trim() : null;
    if (!n || !cid) {
      setError("Both Channel Name and Channel ID are required.");
      return;
    }

    setSaving(true);
    try {
      if (isCreate) {
        const insertObj = { name: n, channel_id: cid };
        if (t) insertObj.topic = t;
        const { error } = await supabase.from("channels").insert([insertObj]);
        if (error) throw error;
      } else {
        if (!channel) return;
        const updateObj = { name: n, channel_id: cid };
        if (t) updateObj.topic = t;
        else updateObj.topic = null;
        const { error } = await supabase
          .from("channels")
          .update(updateObj)
          .eq("id", channel.id);
        if (error) throw error;
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isCreate ? "Add Channel" : "Edit Channel"}</h2>
          <button className="close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="modal-body">
          <form
            className="submit-form"
            onSubmit={handleSave}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <label>Channel Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
            <label>Channel ID</label>
            <input
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
              placeholder="UC_xxx..."
            />
            <label>Topic</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <select
                value={topic || ""}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="">(none)</option>
                {topicsList.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => setShowTopicModal(true)}>
                Add topic
              </button>
            </div>
            {error && <div className="error">{error}</div>}
            <div
              style={{
                display: "flex",
                gap: 8,
                justifyContent: "flex-end",
                marginTop: 8,
              }}
            >
              <button type="button" onClick={onClose}>
                Cancel
              </button>
              <button className="primary" type="submit" disabled={saving}>
                {saving
                  ? isCreate
                    ? "Creating..."
                    : "Saving..."
                  : isCreate
                  ? "Create"
                  : "Save"}
              </button>
            </div>
          </form>
          {showTopicModal && (
            <TopicModal
              topic={null}
              mode={"create"}
              onClose={() => setShowTopicModal(false)}
              onSaved={(newTopic) => {
                // set topic to newly created name and reload list
                if (newTopic && newTopic.name) setTopic(newTopic.name);
                setShowTopicModal(false);
                loadTopics();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
