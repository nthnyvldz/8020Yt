import React, { useState } from "react";
import formatDuration from "../utils/formatDuration";
import formatTextToParagraphs from "../utils/formatTextToParagraphs";
import { supabase } from "../supabaseClient";

export default function VideoModal({
  video,
  onClose = () => {},
  fetchVideos = () => {},
  page = 1,
  pageSize = 10,
  onDeleted = () => {},
}) {
  if (!video) return null;
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  async function handleDelete() {
    const ok = confirm("Delete this video? This cannot be undone.");
    if (!ok) return;
    setDeleting(true);
    setError(null);
    try {
      const { error } = await supabase
        .from("videos")
        .delete()
        .eq("id", video.id);
      if (error) throw error;
      // refresh list
      try {
        await fetchVideos({ page, pageSize });
      } catch (e) {
        /* ignore */
      }
      onDeleted();
      onClose();
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{video.title}</h2>
          <button className="close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="meta-row">
            <strong>Channel:</strong> {video.youtube_channel}
          </div>
          <div className="meta-row">
            <strong>Published:</strong>{" "}
            {video.publication_date
              ? new Date(video.publication_date).toLocaleString()
              : ""}
          </div>
          <div className="meta-row">
            <strong>Duration:</strong>{" "}
            {video.duration ? formatDuration(video.duration) : ""}
          </div>
          <div className="meta-row">
            <strong>URL:</strong>{" "}
            <a href={video.url} target="_blank" rel="noreferrer">
              Open on YouTube
            </a>
          </div>
          <hr />
          <div>
            <strong>Summary</strong>
            {formatTextToParagraphs(video.summary, { autoBreakAt: 450 }).map(
              (p, i) => (
                <p key={i}>{p}</p>
              )
            )}
          </div>

          <div>
            <strong>Description</strong>
            {formatTextToParagraphs(video.description, {
              autoBreakAt: 450,
            }).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div>
            <strong>Topic</strong>
            <p>{video.topic}</p>
          </div>

          <div>
            <strong>Transcript</strong>
            <div className="transcript-text">
              {formatTextToParagraphs(video.transcript, {
                autoBreakAt: 180,
              }).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>

          <div className="meta-row">
            <strong>Keywords:</strong> {video.keywords}
          </div>
          <div className="meta-row">
            <strong>Goes out of date?</strong>{" "}
            {video.will_content_go_out_of_date ? "Yes" : "No"}
          </div>
          <div className="meta-row">
            <strong>Reason:</strong> {video.reason}
          </div>
        </div>

        {error && (
          <div className="error" style={{ margin: "0 24px" }}>
            {error}
          </div>
        )}

        <div className="modal-actions">
          <button className="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
