import React from "react";
import formatDuration from "../utils/formatDuration";
import formatTextToParagraphs from "../utils/formatTextToParagraphs";

export default function VideoCard({ video, onOpen = () => {} }) {
  return (
    <article className="video-card">
      <div className="meta">
        <div className="title-row">
          <a href={video.url} target="_blank" rel="noreferrer">
            {video.title}
          </a>
          <span className="duration">{formatDuration(video.duration)}</span>
        </div>
        <div className="channel">
          {video.youtube_channel} •{" "}
          {video.publication_date
            ? new Date(video.publication_date).toLocaleDateString()
            : ""}
        </div>
      </div>

      <div className="summary">
        <div className="topic">
          <strong>Topic:</strong> {video.topic}
        </div>
        <div className="summary-preview">
          {formatTextToParagraphs(video.summary, { autoBreakAt: 0 })[0] || ""}
        </div>
        <div className="desc clamp">
          {formatTextToParagraphs(video.description, { autoBreakAt: 0 })[0] ||
            ""}
        </div>
      </div>

      <div className="actions">
        <button onClick={() => onOpen(video)}>View details</button>
      </div>
    </article>
  );
}
