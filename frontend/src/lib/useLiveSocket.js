import { useEffect, useRef, useState } from "react";

const WS_URL = `${process.env.REACT_APP_BACKEND_URL.replace(/^http/, "ws")}/api/ws/live`;

// Keeps a WebSocket open to the backend live hub and auto-reconnects.
export const useLiveSocket = (onEvent) => {
  const cb = useRef(onEvent);
  cb.current = onEvent;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let ws, timer;
    let active = true;
    const open = () => {
      ws = new WebSocket(WS_URL);
      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        if (active) timer = setTimeout(open, 3000);
      };
      ws.onmessage = (m) => cb.current(JSON.parse(m.data));
    };
    open();
    return () => {
      active = false;
      clearTimeout(timer);
      ws.close();
    };
  }, []);

  return connected;
};
