import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

export default function SmallScrollSelect({
  value,
  onChange,
  options = [],
  placeholder = "",
  id,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const [menuStyle, setMenuStyle] = useState(null);
  const [hoveringMenu, setHoveringMenu] = useState(false);

  useEffect(() => {
    function onDoc(e) {
      if (!ref.current) return;
      // if clicking inside the portaled menu, don't close
      const inMenu =
        e.target &&
        e.target.closest &&
        e.target.closest(".small-scroll-select-menu");
      if (inMenu) return;
      if (!ref.current.contains(e.target)) setOpen(false);
    }
    function onResize() {
      setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (open && ref.current) {
      const btn = ref.current.querySelector(".small-scroll-select-button");
      if (btn) {
        const rect = btn.getBoundingClientRect();
        setMenuStyle({
          top: rect.bottom,
          left: rect.left,
          width: rect.width,
        });
      }
    } else {
      setMenuStyle(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // close the menu when the user scrolls anywhere unless the scroll originated inside the menu
    function onScrollClose(e) {
      try {
        const tgt = e.target;
        if (tgt && tgt.closest && tgt.closest(".small-scroll-select-menu")) {
          // scrolling inside the menu -> ignore
          return;
        }
      } catch (err) {
        // ignore
      }
      setOpen(false);
    }
    window.addEventListener("scroll", onScrollClose, true);
    return () => window.removeEventListener("scroll", onScrollClose, true);
  }, [open]);

  const menu = (
    <div
      role="listbox"
      className="small-scroll-select-menu"
      style={{
        position: "fixed",
        zIndex: 99999,
        left: menuStyle ? `${menuStyle.left}px` : undefined,
        top: menuStyle ? `${menuStyle.top}px` : undefined,
        width: menuStyle ? `${menuStyle.width}px` : undefined,
      }}
      onMouseEnter={() => setHoveringMenu(true)}
      onMouseLeave={() => {
        setHoveringMenu(false);
        // hide the menu when the cursor leaves the box
        setOpen(false);
      }}
    >
      {placeholder !== undefined && (
        <div
          role="option"
          className="small-scroll-select-item"
          onClick={() => {
            onChange("");
            setOpen(false);
          }}
        >
          {placeholder}
        </div>
      )}
      {options.map((opt) => (
        <div
          role="option"
          key={opt}
          className={`small-scroll-select-item ${
            opt === value ? "selected" : ""
          }`}
          onClick={() => {
            onChange(opt);
            setOpen(false);
          }}
        >
          {opt}
        </div>
      ))}
    </div>
  );

  return (
    <div
      className="small-scroll-select"
      ref={ref}
      style={{ display: "inline-block" }}
    >
      <button
        type="button"
        className="small-scroll-select-button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        id={id}
      >
        <span
          style={{
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            color: "var(--text)",
          }}
        >
          {value || placeholder || "Select..."}
        </span>
        <span style={{ marginLeft: 8, opacity: 0.7 }}>▾</span>
      </button>

      {open && createPortal(menu, document.body)}
    </div>
  );
}
