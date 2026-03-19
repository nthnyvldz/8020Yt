import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import TopicModal from "../components/TopicModal";

function extractYouTubeId(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const v = u.searchParams.get("v");
    if (v) return v;
    const parts = u.pathname.split("/");
    return parts[parts.length - 1];
  } catch (err) {
    return null;
  }
}

export default function SubmitForm() {
  const [youtubeLink, setYoutubeLink] = useState("");
  const [topic, setTopic] = useState("");
  const [topicsList, setTopicsList] = useState([]);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | sending | processing | success | error
  const [responseBody, setResponseBody] = useState(null);
  const [addedItem, setAddedItem] = useState(null);
  const allowDirect = import.meta.env.VITE_DEV_ALLOW_DIRECT_N8N === "true";
  const devWebhook = import.meta.env.VITE_DEV_N8N_WEBHOOK || null;

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    setResponseBody(null);
    setAddedItem(null);
    try {
      const payload = { YoutubeLink: youtubeLink };
      if (topic) payload.Topic = topic;
      // First try the serverless proxy (works when deployed on Vercel/Netlify with `N8N_WEBHOOK_URL` set).
      let res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // If the proxy isn't available (local dev) and the developer has opted in, fall back to direct webhook.
      if (!res.ok) {
        // If the server says webhook not configured or the route is not found, and local direct webhook is allowed, try it.
        if (
          (res.status === 404 || res.status === 500) &&
          allowDirect &&
          devWebhook
        ) {
          try {
            const direct = await fetch(devWebhook, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            if (!direct.ok) {
              const txt = await direct.text();
              setStatus("error");
              setResponseBody(
                txt || `Direct webhook POST failed (status ${direct.status})`
              );
              return;
            }
          } catch (derr) {
            setStatus("error");
            setResponseBody(derr.message || String(derr));
            return;
          }
        } else {
          // Generic error: parse body if possible, but avoid exposing upstream response bodies.
          let msg = `Submit failed (status ${res.status}).`;
          try {
            const txt = await res.text();
            if (txt) msg += ` ${txt}`;
          } catch (e) {}
          setStatus("error");
          setResponseBody(msg);
          return;
        }
      }

      // We don't reveal the n8n response. Start polling Supabase for the created row.
      setStatus("processing");

      const vid = extractYouTubeId(youtubeLink);
      const maxAttempts = 20;
      const delayMs = 3000;
      let found = false;
      for (let i = 0; i < maxAttempts; i++) {
        if (vid) {
          const { data } = await supabase
            .from("videos")
            .select("id,title,url,youtube_channel,publication_date")
            .ilike("url", `%${vid}%`)
            .limit(1);
          if (data && data.length > 0) {
            found = true;
            setAddedItem(data[0]);
            break;
          }
        } else {
          const { data } = await supabase
            .from("videos")
            .select("id,title,url,youtube_channel,publication_date")
            .eq("url", youtubeLink)
            .limit(1);
          if (data && data.length > 0) {
            found = true;
            setAddedItem(data[0]);
            break;
          }
        }
        await new Promise((r) => setTimeout(r, delayMs));
      }

      if (found) {
        setStatus("success");
        setYoutubeLink("");
      } else {
        setStatus("processing");
        setResponseBody(
          "Submitted — still processing. Please check back later."
        );
      }
    } catch (err) {
      setStatus("error");
      setResponseBody(err.message || String(err));
    }
  }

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

  return (
    <div className="submit-page">
      <div className="submit-card">
        <h3>Submit a YouTube link to n8n</h3>
        <p className="muted">
          Paste a YouTube URL and send it to your webhook. The form will show
          completion when the automation inserts the video.
        </p>

        <form onSubmit={handleSubmit} className="submit-form">
          <label>YouTube Link</label>
          <input
            value={youtubeLink}
            onChange={(e) => setYoutubeLink(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
          <label style={{ marginTop: 8 }}>Topic</label>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">(none)</option>
              {topicsList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              className="nav-link"
              type="button"
              onClick={() => setShowTopicModal(true)}
            >
              Add topic
            </button>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              disabled={status === "sending" || !youtubeLink}
              className="primary"
            >
              {status === "sending" ? "Sending..." : "Send"}
            </button>
            <button
              type="button"
              onClick={() => {
                setYoutubeLink("");
                setStatus("idle");
                setResponseBody(null);
              }}
            >
              Reset
            </button>
          </div>
        </form>

        <div className="submit-status">
          {status === "sending" && (
            <div className="muted">
              Submitting — forwarding to automation...
            </div>
          )}
          {status === "processing" && (
            <div className="muted">
              Processing — waiting for automation to insert the result...
            </div>
          )}
          {status === "success" &&
            ((addedItem && (
              <div style={{ marginTop: 12 }}>
                <div className="video-card" style={{ padding: 12 }}>
                  <div className="title-row">
                    <a
                      href={addedItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {addedItem.title || "(no title)"}
                    </a>
                  </div>
                  <div className="summary">
                    <div
                      style={{
                        display: "flex",
                        gap: 12,
                        flexWrap: "wrap",
                        marginTop: 8,
                      }}
                    >
                      <div className="muted">
                        {addedItem.youtube_channel || "(no channel)"}
                      </div>
                      <div className="muted">
                        {addedItem.publication_date
                          ? new Date(
                              addedItem.publication_date
                            ).toLocaleString()
                          : "(no date)"}
                      </div>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <a
                        href={addedItem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {addedItem.url}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )) || (
              <div className="success">Completed — item added to the list.</div>
            ))}
          {status === "error" && (
            <div className="error">Error — see details below.</div>
          )}
          {responseBody !== null && (
            <pre className="response">
              {typeof responseBody === "string"
                ? responseBody
                : JSON.stringify(responseBody, null, 2)}
            </pre>
          )}
        </div>
        {showTopicModal && (
          <TopicModal
            topic={null}
            mode={"create"}
            onClose={() => setShowTopicModal(false)}
            onSaved={(newTopic) => {
              if (newTopic && newTopic.name) setTopic(newTopic.name);
              setShowTopicModal(false);
              loadTopics();
            }}
          />
        )}
      </div>
    </div>
  );
}
