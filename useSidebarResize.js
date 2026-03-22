import { useState, useRef, useCallback } from "react";
import { SIDEBAR_DEFAULT_W, SIDEBAR_MIN_W, SIDEBAR_MAX_W } from "../constants";

/**
 * Manages the draggable sidebar resize handle.
 * Returns the current width and the mousedown handler for the handle element.
 */
export function useSidebarResize() {
  const [width,   setWidth]   = useState(SIDEBAR_DEFAULT_W);
  const resizing  = useRef(false);

  const onHandleMouseDown = useCallback((e) => {
    e.preventDefault();
    resizing.current           = true;
    document.body.style.cursor     = "ew-resize";
    document.body.style.userSelect = "none";

    const onMove = (ev) => {
      if (!resizing.current) return;
      setWidth(Math.min(SIDEBAR_MAX_W, Math.max(SIDEBAR_MIN_W, ev.clientX)));
    };

    const onUp = () => {
      resizing.current               = false;
      document.body.style.cursor     = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup",   onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup",   onUp);
  }, []);

  return { width, onHandleMouseDown };
}
