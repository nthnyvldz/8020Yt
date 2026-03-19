import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";

export default function TopicModal({
  topic = null,
  mode = "edit",
  onClose = () => {},
  onSaved = () => {},
}) {
  const [name, setName] = useState(topic?.name || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const isCreate = mode === "create";

  useEffect(() => {
    setName(topic?.name || "");
    setError(null);
  }, [topic, mode]);

  async function handleSave(e) {
    e && e.preventDefault();
    setError(null);
    const n = name.trim();
    if (!n) {
      setError("Topic name is required.");
      return;
    }
    setSaving(true);
    try {
      if (isCreate) {
        const { data, error } = await supabase
          .from("topics")
          .insert([{ name: n }])
          .select()
          .single();
        if (error) throw error;
        onSaved(data);
      } else {
        if (!topic) return;
        const { data, error } = await supabase
          .from("topics")
          .update({ name: n })
          .eq("id", topic.id)
          .select()
          .single();
        if (error) throw error;
        onSaved(data);
      }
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
          <h2>{isCreate ? "Add Topic" : "Edit Topic"}</h2>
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
            <label>Topic Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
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
        </div>
      </div>
    </div>
  );
}
