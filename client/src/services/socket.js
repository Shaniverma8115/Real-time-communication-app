// services/socket.js
// -----------------------------------------------------------------------
// Purpose: Creates a single Socket.io client connection, authenticated
// with the same JWT used for REST API calls. Exported as a factory
// function (not a pre-created singleton) because the socket should
// only exist while a user is actually inside a meeting room — see
// hooks/useSocket.js, which calls this on mount and disconnects on
// unmount, rather than keeping one global socket alive for the whole
// app lifetime.
// -----------------------------------------------------------------------

import { io } from "socket.io-client";

export const createSocketConnection = () => {
  const token = localStorage.getItem("token");

  // In dev, Vite's proxy (vite.config.js) forwards "/socket.io" to the
  // backend, so passing no URL lets socket.io-client default to same-
  // origin — matching how services/api.js handles the REST base URL.
  const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;

  return io(socketUrl, {
    auth: { token },
    // Prevents Socket.io from auto-connecting the instant it's
    // created — hooks/useSocket.js calls .connect() explicitly once
    // it has attached all its event listeners, avoiding a race where
    // early events could be missed.
    autoConnect: false,
  });
};
