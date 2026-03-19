import React from "react";

export default function Navbar({
  view,
  setView,
  theme = "light",
  toggleTheme = () => {},
}) {
  return (
    <nav className="topnav">
      <div className="nav-left">
        <button className={`nav-logo`} onClick={() => setView("home")}>
          YT Summaries
        </button>
      </div>
      <div className="nav-right">
        <button
          className={`nav-link ${view === "home" ? "active" : ""}`}
          onClick={() => setView("home")}
        >
          Home
        </button>
        <button
          className={`nav-link ${view === "channels" ? "active" : ""}`}
          onClick={() => setView("channels")}
        >
          Channels
        </button>
        <button
          className={`nav-link ${view === "topics" ? "active" : ""}`}
          onClick={() => setView("topics")}
        >
          Topics
        </button>
        <button
          className={`nav-link ${view === "submit" ? "active" : ""}`}
          onClick={() => setView("submit")}
        >
          Submit
        </button>

        <button
          className="nav-link theme-toggle"
          onClick={toggleTheme}
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </div>
    </nav>
  );
}
